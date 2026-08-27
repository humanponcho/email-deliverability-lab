import { useState, useRef } from 'react'
import { resolve } from '../lib/dns.js'
import { parseSpf, parseDmarc, parseDkim, orgDomain, alignment } from '../lib/analyse.js'
import { analyseMessage, addressDomain, parseHeaders } from '../lib/headers.js'

/**
 * A live scratchpad for the arithmetic of deliverability.
 *
 * The student edits the code and hits Run. It executes in a Function sandbox
 * with console.* patched into the output panel, and with this lab's own helpers
 * in scope — including `dns()`, which performs a real DNS-over-HTTPS query. So
 * an exercise can walk an SPF include tree, score a SpamAssassin report, or
 * work out an alignment result against records that exist right now.
 *
 * Helpers in scope:
 *   await dns(name, type)   real DNS lookup -> { answers: [{ type, ttl, data }] }
 *   parseSpf(txt)           SPF record -> terms
 *   parseDmarc(txt)         DMARC record -> tags
 *   parseDkim(txt)          DKIM key record -> tags
 *   orgDomain(host)         organisational (registrable) domain
 *   alignment({...})        DMARC alignment check
 *   parseHeaders(raw)       raw headers -> [{ name, value }]
 *   analyseHeaders(raw)     the full header verdict
 *   addressDomain(value)    domain out of a From:/Return-Path: value
 */
export default function JsPlayground({ name = 'scratch.js', initial = '', height = 150 }) {
  const [code, setCode] = useState(initial)
  const [lines, setLines] = useState([])
  const [ran, setRan] = useState(false)
  const [busy, setBusy] = useState(false)
  const idRef = useRef(0)

  async function run() {
    setLines([])
    setRan(true)
    setBusy(true)
    idRef.current = 0
    const buffer = []
    const collect = (type) => (...args) => buffer.push({
      id: idRef.current++, type,
      text: args.map((a) => (typeof a === 'string' ? a : safeStringify(a))).join(' '),
    })

    const fakeConsole = {
      log: collect('log'),
      info: collect('info'),
      warn: collect('warn'),
      error: collect('error'),
      ok: collect('ok'),
    }

    const api = {
      dns: resolve, parseSpf, parseDmarc, parseDkim, orgDomain, alignment,
      parseHeaders, analyseHeaders: analyseMessage, addressDomain,
    }

    try {
      // Async wrapper so top-level await works — every DNS helper is async.
      const fn = new Function(
        'console', ...Object.keys(api),
        `return (async () => {\n${code}\n})()`
      )
      await fn(fakeConsole, ...Object.values(api))
    } catch (err) {
      buffer.push({ id: idRef.current++, type: 'error', text: `${err.name}: ${err.message}` })
    }
    // Small delay so setTimeout(...,0) callbacks flush into the same run.
    await new Promise((r) => setTimeout(r, 40))
    setLines(buffer.slice())
    setBusy(false)
  }

  return (
    <div className="pg">
      <div className="pg-bar">
        <div className="pg-dots"><span className="pg-dot r" /><span className="pg-dot y" /><span className="pg-dot g" /></div>
        <span className="pg-name">{name}</span>
        <div className="pg-actions">
          <button className="btn" onClick={() => { setCode(initial); setLines([]); setRan(false) }}>Reset</button>
          <button className="btn run" onClick={run} disabled={busy}>{busy ? '… Running' : '▶ Run'}</button>
        </div>
      </div>
      <textarea
        className="pg-editor"
        style={{ minHeight: height }}
        spellCheck={false}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={handleTab}
      />
      {ran && (
        <>
          <div className="pg-out-label">Console</div>
          <div className="pg-out">
            {busy
              ? <span className="log-muted">running…</span>
              : lines.length === 0
                ? <span className="log-muted">(no output)</span>
                : lines.map((l) => (
                    <div key={l.id} className={cls(l.type)}>{prefix(l.type)}{l.text}</div>
                  ))}
          </div>
        </>
      )}
    </div>
  )
}

function handleTab(e) {
  if (e.key === 'Tab') {
    e.preventDefault()
    const el = e.target
    const s = el.selectionStart, en = el.selectionEnd
    el.value = el.value.slice(0, s) + '  ' + el.value.slice(en)
    el.selectionStart = el.selectionEnd = s + 2
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
function cls(t) {
  return t === 'error' ? 'log-err'
    : t === 'warn' ? 'log-warn'
    : t === 'ok' ? 'log-ok'
    : t === 'info' ? 'log-info' : ''
}
function prefix(t) {
  return t === 'error' ? '✕ ' : t === 'warn' ? '⚠ ' : t === 'ok' ? '✓ ' : ''
}
function safeStringify(a) { try { return JSON.stringify(a, null, 2) } catch { return String(a) } }
