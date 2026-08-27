import { useState } from 'react'
import { analyseMessage } from '../lib/headers.js'
import { Finding } from './DnsPlayground.jsx'

/**
 * Paste raw message headers, get the receiver's verdict explained.
 *
 * Everything here runs in the page — no network, nothing leaves the browser.
 * That matters, because the headers of a real message are personal data: they
 * carry addresses, server names and often the sender's IP.
 */
export default function HeaderLab({ initial = '', name = 'Show original → paste here', height = 220 }) {
  const [text, setText] = useState(initial)
  const [out, setOut] = useState(null)

  function run() { setOut(analyseMessage(text)) }

  return (
    <div className="pg">
      <div className="pg-bar">
        <div className="pg-dots"><span className="pg-dot r" /><span className="pg-dot y" /><span className="pg-dot g" /></div>
        <span className="pg-name">{name}</span>
        <div className="pg-actions">
          <button className="btn" onClick={() => { setText(initial); setOut(null) }}>Reset</button>
          <button className="btn run" onClick={run}>▶ Analyse</button>
        </div>
      </div>

      <textarea
        className="pg-editor"
        style={{ minHeight: height }}
        spellCheck={false}
        value={text}
        placeholder="Paste raw headers here — everything from the first header line down to the blank line before the body."
        onChange={(e) => setText(e.target.value)}
      />

      {out && (
        <>
          {out.ids.from && (
            <>
              <div className="pg-out-label">The three identities DMARC compares</div>
              <div className="ids">
                <div className="id-cell">
                  <div className="id-label">From: (what the reader sees)</div>
                  <div className="id-value">{out.ids.from || '—'}</div>
                </div>
                <div className="id-cell">
                  <div className="id-label">Return-Path (SPF checks this)</div>
                  <div className="id-value">{out.ids.returnPath || '—'}</div>
                </div>
                <div className="id-cell">
                  <div className="id-label">DKIM d= (signature checks this)</div>
                  <div className="id-value">{out.ids.dkim || '—'}</div>
                </div>
              </div>
            </>
          )}
          <div className="pg-out-label">Analysis</div>
          <div className="pg-out">
            {out.findings.map((f, i) => <Finding key={i} f={f} />)}
          </div>
        </>
      )}
    </div>
  )
}
