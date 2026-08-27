/**
 * Raw message header parsing.
 *
 * Every mailbox provider will show you the headers of a message you received.
 * In Gmail it is "Show original"; in Outlook it is "View message source"; in
 * Apple Mail it is View → Message → Raw Source. Those headers are the only
 * first-hand record of what the receiving server decided about your mail.
 *
 * This module turns that text into structured facts, then judges them.
 */

import { alignment, orgDomain } from './analyse.js'

/**
 * Headers are line-based, but a long value is allowed to continue on the next
 * line as long as that line begins with a space or a tab. That is called
 * folding. Unfold first or every regular expression below will miss values
 * that happened to wrap.
 */
export function unfold(raw) {
  return String(raw || '').replace(/\r\n/g, '\n').replace(/\n[ \t]+/g, ' ')
}

/** All headers, in order, as `{ name, value }`. Names keep their original case. */
export function parseHeaders(raw) {
  const out = []
  for (const line of unfold(raw).split('\n')) {
    const m = line.match(/^([!-9;-~]+):[ \t]*(.*)$/)
    if (m) out.push({ name: m[1], value: m[2].trim() })
    else if (line.trim() === '') break // blank line ends the header block
  }
  return out
}

const get = (hs, name) => hs.filter((h) => h.name.toLowerCase() === name.toLowerCase())
const first = (hs, name) => (get(hs, name)[0] || {}).value || ''

/** Pull the domain out of an address, with or without a display name. */
export function addressDomain(value) {
  const m = String(value).match(/<([^>]*)>/) || [null, value]
  const addr = (m[1] || '').trim()
  const at = addr.lastIndexOf('@')
  return at === -1 ? '' : addr.slice(at + 1).replace(/[>\s]+$/, '').toLowerCase()
}

/**
 * `Authentication-Results` is written by the *receiving* server. It is the
 * verdict that matters, because it is the one the mailbox actually acted on.
 * A message can carry several — one per hop that checked. The last one added
 * sits at the top, so the first in the file is normally the mailbox's own.
 */
export function parseAuthResults(value) {
  const grab = (re) => (value.match(re) || [])[1]
  return {
    raw: value,
    authserv: (value.split(';')[0] || '').trim(),
    spf: grab(/\bspf=(\w+)/i),
    spfDomain: grab(/smtp\.mailfrom=([^\s;]+)/i) || grab(/envelope-from=<?([^\s;>]+)/i),
    dkim: grab(/\bdkim=(\w+)/i),
    dkimDomain: grab(/header\.i=@?([^\s;]+)/i) || grab(/header\.d=([^\s;]+)/i),
    dmarc: grab(/\bdmarc=(\w+)/i),
    dmarcFrom: grab(/header\.from=([^\s;]+)/i),
    compauth: grab(/compauth=(\w+)/i),
  }
}

/** Every `d=` domain and `s=` selector that signed this message. */
export function parseDkimSignatures(hs) {
  return get(hs, 'DKIM-Signature').map((h) => ({
    d: (h.value.match(/\bd=([^;\s]+)/) || [])[1],
    s: (h.value.match(/\bs=([^;\s]+)/) || [])[1],
    a: (h.value.match(/\ba=([^;\s]+)/) || [])[1],
    // `bh=` is the body hash. If the body is altered in transit — by a mailing
    // list footer, for example — the body hash stops matching and DKIM fails
    // even though the key is perfectly good.
    bh: (h.value.match(/\bbh=([^;\s]+)/) || [])[1],
    canon: (h.value.match(/\bc=([^;\s]+)/) || [])[1],
    headers: (h.value.match(/\bh=([^;]+)/) || [])[1],
  }))
}

const ok = (text) => ({ level: 'ok', text })
const note = (text) => ({ level: 'note', text })
const warn = (text) => ({ level: 'warn', text })
const err = (text) => ({ level: 'err', text })

/**
 * The whole analysis. Returns findings plus the extracted identities, so the
 * caller can show the three domains side by side — that comparison *is* DMARC.
 */
export function analyseMessage(raw) {
  const hs = parseHeaders(raw)
  if (hs.length === 0) return { findings: [err('No headers found. Paste the raw source, starting at the first header line.')], ids: {} }

  const fromDomain = addressDomain(first(hs, 'From'))
  const returnPath = addressDomain(first(hs, 'Return-Path'))
  const sigs = parseDkimSignatures(hs)
  const ar = get(hs, 'Authentication-Results').map((h) => parseAuthResults(h.value))
  const verdict = ar[0] || {}
  const findings = []

  /* Identities */
  if (!fromDomain) findings.push(err('No usable `From:` domain. Everything DMARC does is anchored to that one header.'))
  else findings.push(note(`Visible From domain: ${fromDomain} (organisational domain ${orgDomain(fromDomain)})`))

  if (returnPath) {
    findings.push(note(`Return-Path (the envelope sender SPF checks): ${returnPath}`))
    if (orgDomain(returnPath) !== orgDomain(fromDomain)) {
      findings.push(note('Return-Path is on a different organisational domain from `From:`. That is normal for an email service provider, and it means SPF alone cannot satisfy DMARC — DKIM has to carry the alignment.'))
    }
  } else {
    findings.push(warn('No `Return-Path`. Some clients strip it; if the original really had none, bounces have nowhere to go.'))
  }

  /* DKIM signatures present in the message */
  if (sigs.length === 0) findings.push(warn('No `DKIM-Signature` header. The message was never signed.'))
  sigs.forEach((s) => {
    findings.push(note(`Signed by d=${s.d}, selector s=${s.s}${s.a ? `, algorithm ${s.a}` : ''}`))
    if (s.a && /rsa-sha1/i.test(s.a)) findings.push(warn('`rsa-sha1` is obsolete and treated as a failure by several receivers.'))
  })

  /* The receiver's own verdict */
  if (ar.length === 0) {
    findings.push(warn('No `Authentication-Results` header. Either the receiver does not add one, or you pasted the message as sent rather than as received. Check a copy that arrived in a real mailbox.'))
  } else {
    const line = (label, val, good = ['pass']) => {
      if (!val) return note(`${label}: not reported`)
      return good.includes(val.toLowerCase())
        ? ok(`${label}=${val}`)
        : val.toLowerCase() === 'none'
          ? warn(`${label}=none — nothing was published to check`)
          : err(`${label}=${val}`)
    }
    findings.push(note(`Verdict written by: ${verdict.authserv}`))
    findings.push(line('spf', verdict.spf))
    findings.push(line('dkim', verdict.dkim))
    findings.push(line('dmarc', verdict.dmarc))
    if (verdict.compauth) findings.push(note(`Microsoft composite authentication: compauth=${verdict.compauth}`))

    const al = alignment({
      fromDomain,
      spfDomain: verdict.spfDomain,
      dkimDomain: verdict.dkimDomain || (sigs[0] || {}).d,
    })
    findings.push(
      al.spf ? ok('SPF is aligned with the From domain (relaxed).')
             : note('SPF is not aligned with the From domain — expected when an ESP owns the envelope sender.')
    )
    findings.push(
      al.dkim ? ok('DKIM is aligned with the From domain (relaxed).')
              : warn('DKIM is not aligned with the From domain. If SPF is not aligned either, DMARC fails no matter how many checks passed individually.')
    )
    if (verdict.dmarc && verdict.dmarc.toLowerCase() === 'pass' && !al.spf && !al.dkim) {
      findings.push(note('The receiver reported dmarc=pass, so it saw alignment this parser could not reconstruct from the headers alone. Trust the receiver.'))
    }
  }

  /* Bulk sender obligations */
  const lu = first(hs, 'List-Unsubscribe')
  const lup = first(hs, 'List-Unsubscribe-Post')
  if (lu) {
    findings.push(ok('`List-Unsubscribe` present.'))
    if (/https?:/i.test(lu) && /One-Click/i.test(lup)) findings.push(ok('One-click unsubscribe (RFC 8058) present — required by Gmail and Yahoo for bulk senders.'))
    else if (/https?:/i.test(lu)) findings.push(warn('`List-Unsubscribe` has an HTTPS link but no `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Gmail and Yahoo require the pair for bulk mail.'))
    else findings.push(warn('`List-Unsubscribe` is mailto-only. Bulk senders need the HTTPS one-click form as well.'))
  } else {
    findings.push(note('No `List-Unsubscribe`. Required for bulk mail to Gmail and Yahoo; unnecessary for a one-to-one message.'))
  }

  /* Content and routing hints */
  const received = get(hs, 'Received')
  if (received.length) {
    findings.push(note(`${received.length} Received hop${received.length > 1 ? 's' : ''}. The bottom one is the first server that touched the message.`))
    const ips = [...unfold(raw).matchAll(/\[(\d+\.\d+\.\d+\.\d+)\]/g)].map((m) => m[1])
    if (ips.length) findings.push(note(`IP addresses seen in the chain: ${[...new Set(ips)].join(', ')}`))
  }
  const spamStatus = first(hs, 'X-Spam-Status') || first(hs, 'X-Spam-Score')
  if (spamStatus) findings.push(note(`Filter score header: ${spamStatus.slice(0, 200)}`))

  if (!first(hs, 'Message-ID')) findings.push(warn('No `Message-ID`. Filters treat a missing Message-ID as a strong spam signal.'))
  if (!first(hs, 'Date')) findings.push(warn('No `Date` header.'))

  return {
    findings,
    ids: {
      from: fromDomain,
      returnPath,
      dkim: (sigs[0] || {}).d,
      selector: (sigs[0] || {}).s,
      verdict,
    },
    headers: hs,
  }
}
