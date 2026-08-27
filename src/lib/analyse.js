/**
 * Record parsers and checkers.
 *
 * Each `check*` function takes the answers a DNS lookup returned and gives back
 * a flat list of findings:
 *
 *     { level: 'ok' | 'note' | 'warn' | 'err', text }
 *
 * The levels map onto the four signal colours in the stylesheet, so a reader
 * can see at a glance whether a record is fine, questionable, or broken.
 *
 * The rules encoded here are the ones receivers actually apply — RFC 7208 for
 * SPF, RFC 6376 for DKIM, RFC 7489 for DMARC — plus the operational rules the
 * large mailbox providers publish.
 */

const ok = (text) => ({ level: 'ok', text })
const note = (text) => ({ level: 'note', text })
const warn = (text) => ({ level: 'warn', text })
const err = (text) => ({ level: 'err', text })

/* ── SPF ──────────────────────────────────────────────────────────── */

/** Split an SPF record into its terms. Returns null if it is not SPF. */
export function parseSpf(txt) {
  if (!/^v=spf1(\s|$)/i.test(txt.trim())) return null
  const terms = txt.trim().split(/\s+/).slice(1).filter(Boolean)
  const parsed = terms.map((raw) => {
    // A modifier is `name=value`. A mechanism may carry a qualifier prefix.
    if (/^(redirect|exp)=/i.test(raw)) {
      const [name, value] = raw.split('=')
      return { raw, kind: 'modifier', name: name.toLowerCase(), value }
    }
    const q = '+-~?'.includes(raw[0]) ? raw[0] : '+'
    const body = '+-~?'.includes(raw[0]) ? raw.slice(1) : raw
    const [name, ...rest] = body.split(':')
    return { raw, kind: 'mechanism', qualifier: q, name: name.toLowerCase(), value: rest.join(':') }
  })
  return { record: txt.trim(), terms: parsed }
}

/** Mechanisms that make the receiver perform a DNS query. */
export const SPF_LOOKUP_MECHANISMS = ['include', 'a', 'mx', 'ptr', 'exists']

export function checkSpf(answers) {
  const txts = answers.map((a) => a.data)
  const spfs = txts.filter((t) => /^v=spf1(\s|$)/i.test(t.trim()))
  const out = []

  if (spfs.length === 0) {
    out.push(err('No SPF record. A receiver has nothing to check the envelope sender against.'))
    return out
  }
  if (spfs.length > 1) {
    out.push(err(`${spfs.length} SPF records found. RFC 7208 allows exactly one — two is a permerror, and the receiver ignores both.`))
    spfs.forEach((s) => out.push(note(s)))
    return out
  }

  const p = parseSpf(spfs[0])
  out.push(ok('Exactly one SPF record.'))

  // Static lookup count — the recursive, live count is countSpfLookups().
  const direct = p.terms.filter(
    (t) => t.kind === 'mechanism' && SPF_LOOKUP_MECHANISMS.includes(t.name)
  ).length
  const redirect = p.terms.some((t) => t.name === 'redirect')
  const cost = direct + (redirect ? 1 : 0)
  out.push(
    cost > 10
      ? err(`${cost} DNS-querying terms at the top level alone. The limit is 10 across the whole tree.`)
      : note(`${cost} DNS-querying terms at this level. Every include: adds its own, so run the recursive count.`)
  )

  if (p.terms.some((t) => t.name === 'ptr')) {
    out.push(warn('`ptr` is deprecated by RFC 7208. It is slow, unreliable, and some receivers ignore it.'))
  }

  const all = p.terms.find((t) => t.name === 'all')
  if (!all) {
    out.push(warn('No `all` mechanism. Evaluation ends in neutral, which gives the receiver no instruction.'))
  } else if (all.qualifier === '-') {
    out.push(ok('`-all` (hard fail): anything not listed is unauthorised. The strongest setting.'))
  } else if (all.qualifier === '~') {
    out.push(note('`~all` (soft fail): unlisted senders are suspicious, not rejected. Safe while you are still finding all your senders.'))
  } else if (all.qualifier === '?') {
    out.push(warn('`?all` (neutral) tells a receiver nothing. It is the same as having no policy.'))
  } else {
    out.push(err('`+all` authorises the entire internet to send as this domain. Remove it.'))
  }

  if (spfs[0].length > 255) {
    out.push(note(`${spfs[0].length} characters — longer than 255, so it is published as multiple strings. That is fine; receivers rejoin them.`))
  }
  return out
}

/* ── DKIM ─────────────────────────────────────────────────────────── */

/** Parse a DKIM public-key record: `v=DKIM1; k=rsa; p=<base64>`. */
export function parseDkim(txt) {
  const tags = {}
  txt.split(';').forEach((part) => {
    const i = part.indexOf('=')
    if (i === -1) return
    tags[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim()
  })
  return tags
}

export function checkDkim(answers, selector) {
  const out = []
  const cname = answers.find((a) => a.type === 'CNAME')
  const txts = answers.filter((a) => a.type === 'TXT').map((a) => a.data)

  if (cname) {
    out.push(ok(`Delegated by CNAME to ${cname.data} — the provider owns and rotates the key.`))
  }
  const keys = txts.filter((t) => /(^|;)\s*(v=DKIM1|k=|p=)/i.test(t))
  if (keys.length === 0) {
    out.push(err(`No DKIM key published at ${selector ? `${selector}._domainkey` : 'this name'}.`))
    return out
  }
  if (keys.length > 1) {
    out.push(err(`${keys.length} keys at one selector. A receiver cannot tell which signed the message.`))
  }

  const tags = parseDkim(keys[0])
  if (tags.v && tags.v.toUpperCase() !== 'DKIM1') out.push(warn(`Unexpected version tag v=${tags.v}.`))
  if (tags.p === '' || tags.p === undefined) {
    out.push(err('`p=` is empty. An empty public key means the key is revoked — every signature made with it fails.'))
  } else {
    // A base64 RSA public key of ~216 chars is 1024-bit; ~392 chars is 2048-bit.
    const bits = tags.p.length < 260 ? 1024 : 2048
    out.push(
      bits === 1024
        ? warn('Key looks like 1024-bit. 2048-bit is the current norm; some receivers now discount 1024.')
        : ok('Key length looks like 2048-bit.')
    )
  }
  if (tags.t && tags.t.split(':').includes('y')) {
    out.push(warn('`t=y` is testing mode. Receivers are told to treat a failure as if the message were unsigned. Remove it once you are live.'))
  }
  if (tags.k && tags.k.toLowerCase() !== 'rsa' && tags.k.toLowerCase() !== 'ed25519') {
    out.push(warn(`Unusual key type k=${tags.k}.`))
  }
  return out
}

/* ── DMARC ────────────────────────────────────────────────────────── */

export function parseDmarc(txt) {
  const tags = {}
  txt.split(';').forEach((part) => {
    const i = part.indexOf('=')
    if (i === -1) return
    tags[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim()
  })
  return tags
}

export function checkDmarc(answers) {
  const txts = answers.map((a) => a.data)
  const recs = txts.filter((t) => /^v=DMARC1\s*;/i.test(t.trim()))
  const out = []

  if (recs.length === 0) {
    out.push(err('No DMARC record at `_dmarc`. Without one, SPF and DKIM results are advisory only and you receive no reports.'))
    return out
  }
  if (recs.length > 1) {
    out.push(err(`${recs.length} DMARC records. The specification requires exactly one; more than one is treated as none.`))
    return out
  }

  const t = parseDmarc(recs[0])
  out.push(ok('Exactly one DMARC record.'))

  const p = (t.p || '').toLowerCase()
  if (!p) out.push(err('No `p=` tag. The policy tag is mandatory — the record is invalid without it.'))
  else if (p === 'none') out.push(note('`p=none` — monitoring only. Nothing is quarantined or rejected. Correct while you read reports, not a finished state.'))
  else if (p === 'quarantine') out.push(ok('`p=quarantine` — failing mail goes to spam. A real policy.'))
  else if (p === 'reject') out.push(ok('`p=reject` — failing mail is refused at the door. The end state.'))
  else out.push(err(`Unknown policy p=${t.p}.`))

  if (t.sp !== undefined) {
    out.push(note(`\`sp=${t.sp}\` sets the subdomain policy separately. Without \`sp\`, subdomains inherit \`p\`.`))
    if ((t.sp || '').toLowerCase() === 'none' && p !== 'none') {
      out.push(warn('`sp=none` under a stricter `p` leaves every subdomain unprotected — a favourite of forgers.'))
    }
  }

  if (!t.rua) out.push(warn('No `rua=` address, so no aggregate reports. You are enforcing a policy blind.'))
  else out.push(ok(`Aggregate reports go to ${t.rua}.`))

  if (t.ruf) out.push(note(`Forensic reports to ${t.ruf}. Most large receivers do not send these at all, for privacy reasons.`))

  const adkim = (t.adkim || 'r').toLowerCase()
  const aspf = (t.aspf || 'r').toLowerCase()
  out.push(note(`Alignment: DKIM ${adkim === 's' ? 'strict' : 'relaxed'}, SPF ${aspf === 's' ? 'strict' : 'relaxed'} (relaxed is the default and allows subdomains to match).`))

  if (t.pct !== undefined && t.pct !== '100') {
    out.push(note(`\`pct=${t.pct}\` applies the policy to only ${t.pct}% of failing mail. A ramp, not a destination.`))
  }
  return out
}

/* ── MX ───────────────────────────────────────────────────────────── */

export function checkMx(answers) {
  const out = []
  if (answers.length === 0) {
    out.push(err('No MX records. Mail addressed to this domain has nowhere to go.'))
    return out
  }
  const rows = answers
    .map((a) => {
      const [pref, host] = a.data.split(/\s+/)
      return { pref: Number(pref), host }
    })
    .sort((x, y) => x.pref - y.pref)

  out.push(ok(`${rows.length} MX host${rows.length > 1 ? 's' : ''}. Lowest preference number is tried first.`))
  rows.forEach((r) => out.push(note(`${String(r.pref).padStart(3)}  ${r.host}`)))
  if (rows.length === 1) {
    out.push(warn('Only one MX host. If it is unreachable, sending servers queue your mail and eventually bounce it.'))
  }
  return out
}

/* ── Alignment ────────────────────────────────────────────────────── */

/** The organisational domain: the registrable part, roughly. */
export function orgDomain(host) {
  const parts = String(host || '').toLowerCase().replace(/\.$/, '').split('.')
  if (parts.length <= 2) return parts.join('.')
  // Handles the common two-label public suffixes without shipping the full list.
  const twoLevel = ['co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'co.nz', 'co.jp', 'com.br']
  const last2 = parts.slice(-2).join('.')
  const last3 = parts.slice(-3).join('.')
  return twoLevel.includes(last2) ? last3 : last2
}

/**
 * DMARC alignment. This is the rule people miss: a passing SPF or DKIM result
 * only counts if the domain it passed *for* matches the domain in the visible
 * `From:` header.
 */
export function alignment({ fromDomain, spfDomain, dkimDomain, adkim = 'r', aspf = 'r' }) {
  const same = (a, b, mode) =>
    !a || !b ? false : mode === 's'
      ? a.toLowerCase() === b.toLowerCase()
      : orgDomain(a) === orgDomain(b)

  return {
    spf: same(fromDomain, spfDomain, aspf),
    dkim: same(fromDomain, dkimDomain, adkim),
    fromOrg: orgDomain(fromDomain),
  }
}
