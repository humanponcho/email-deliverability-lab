import { useState } from 'react'
import { resolve, countSpfLookups } from '../lib/dns.js'
import { checkSpf, checkDkim, checkDmarc, checkMx } from '../lib/analyse.js'

/**
 * A live DNS instrument.
 *
 * The student types a domain and presses Look up. The component queries public
 * DNS over HTTPS and prints the real answer, then — when the topic calls for it
 * — runs the matching checker over that answer and prints a verdict per rule.
 *
 * This is the counterpart of the code playground in the sibling labs: the point
 * is not to read what an SPF record should look like, it is to fetch one and be
 * told what is wrong with it.
 *
 * Props
 *   domain   starting value for the name field
 *   type     A | MX | TXT | CNAME | NS  — the record type to ask for
 *   prefix   prepended to the domain before lookup, e.g. `_dmarc`
 *   analyse  spf | dkim | dmarc | mx | spf-count | none
 *   name     the label in the title bar
 */
export default function DnsPlayground({
  domain = 'averyhillpublishing.com',
  type = 'TXT',
  prefix = '',
  analyse = 'none',
  name,
}) {
  const [host, setHost] = useState(domain)
  const [rtype, setRtype] = useState(type)
  const [state, setState] = useState({ status: 'idle' })

  const queried = prefix ? `${prefix}.${host.trim()}` : host.trim()
  const label = name || (analyse === 'spf-count' ? 'spf-lookup-budget' : `dig ${rtype}`)

  async function run() {
    setState({ status: 'running' })

    if (analyse === 'spf-count') {
      const r = await countSpfLookups(host.trim())
      setState({ status: 'done', budget: r })
      return
    }

    const res = await resolve(queried, rtype)
    let findings = []
    if (res.ok) {
      if (analyse === 'spf') findings = checkSpf(res.answers)
      else if (analyse === 'dmarc') findings = checkDmarc(res.answers)
      else if (analyse === 'dkim') findings = checkDkim(res.answers, prefix.replace(/\._domainkey$/, ''))
      else if (analyse === 'mx') findings = checkMx(res.answers)
    }
    setState({ status: 'done', res, findings })
  }

  return (
    <div className="pg">
      <div className="pg-bar">
        <div className="pg-dots"><span className="pg-dot r" /><span className="pg-dot y" /><span className="pg-dot g" /></div>
        <span className="pg-name">{label}</span>
        <div className="pg-actions">
          <button className="btn" onClick={() => { setHost(domain); setRtype(type); setState({ status: 'idle' }) }}>Reset</button>
          <button className="btn run" onClick={run} disabled={state.status === 'running'}>
            {state.status === 'running' ? '… Querying' : '▶ Look up'}
          </button>
        </div>
      </div>

      <div className="dns-query">
        {prefix && <span className="dns-prefix">{prefix}.</span>}
        <input
          className="dns-input"
          value={host}
          spellCheck={false}
          onChange={(e) => setHost(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') run() }}
          aria-label="domain to look up"
        />
        {analyse === 'spf-count'
          ? <span className="dns-fixed">TXT · recursive</span>
          : (
            <select className="dns-type" value={rtype} onChange={(e) => setRtype(e.target.value)} aria-label="record type">
              {['TXT', 'MX', 'CNAME', 'A', 'AAAA', 'NS', 'CAA'].map((t) => <option key={t}>{t}</option>)}
            </select>
          )}
      </div>

      {state.status === 'done' && state.budget && <Budget budget={state.budget} domain={host.trim()} />}
      {state.status === 'done' && state.res && <Answer res={state.res} findings={state.findings} />}
      {state.status === 'running' && <div className="pg-out"><span className="log-muted">querying public DNS…</span></div>}
    </div>
  )
}

function Answer({ res, findings }) {
  if (!res.ok) {
    return (
      <>
        <div className="pg-out-label">Result</div>
        <div className="pg-out"><span className="log-err">✕ {res.error}</span></div>
      </>
    )
  }
  return (
    <>
      <div className="pg-out-label">Answer · {res.resolver} · {res.statusText}</div>
      <div className="pg-out">
        {res.answers.length === 0
          ? <span className="log-muted">
              (no records of this type)
              {res.authority.length > 0 && `\nauthority: ${res.authority[0]}`}
            </span>
          : res.answers.map((a, i) => (
              <div key={i} className="rec">
                <span className="rec-meta">{String(a.ttl).padStart(6)}s  {a.type.padEnd(5)}</span>
                <span className="rec-data">{a.data}</span>
              </div>
            ))}
      </div>
      {findings && findings.length > 0 && (
        <>
          <div className="pg-out-label">Analysis</div>
          <div className="pg-out">
            {findings.map((f, i) => <Finding key={i} f={f} />)}
          </div>
        </>
      )}
    </>
  )
}

export function Finding({ f }) {
  const mark = { ok: '✓', err: '✕', warn: '⚠', note: '·' }[f.level] || '·'
  const cls = { ok: 'log-ok', err: 'log-err', warn: 'log-warn', note: 'log-info' }[f.level] || ''
  return <div className={cls}>{mark} {f.text}</div>
}

/**
 * The recursive SPF lookup budget, drawn as a tree. The number in the corner is
 * the one that matters: over 10 and the record is a permerror.
 */
function Budget({ budget, domain }) {
  const over = budget.total > 10
  return (
    <>
      <div className="pg-out-label">DNS lookup budget · {domain}</div>
      <div className="pg-out">
        {budget.errors.map((e, i) => <div key={`e${i}`} className="log-err">✕ {e}</div>)}
        {budget.tree.map((n, i) => <Node key={i} n={n} depth={0} />)}
        <div className={over ? 'log-err' : 'log-ok'} style={{ marginTop: 8 }}>
          {over ? '✕' : '✓'} {budget.total} of 10 lookups used
          {over && ' — receivers return permerror and treat the record as absent.'}
        </div>
      </div>
    </>
  )
}

function Node({ n, depth }) {
  return (
    <>
      <div className="log-info">
        {'  '.repeat(depth)}{depth > 0 ? '└ ' : ''}{n.term}
        {n.subtotal !== undefined && <span className="log-muted">   (+{n.subtotal} inside)</span>}
      </div>
      {n.children && n.children.map((c, i) => <Node key={i} n={c} depth={depth + 1} />)}
    </>
  )
}
