import JsPlayground from '../playgrounds/JsPlayground.jsx'
import DnsPlayground from '../playgrounds/DnsPlayground.jsx'
import HeaderLab from '../playgrounds/HeaderLab.jsx'
import Quiz from './Quiz.jsx'

/**
 * Renders an array of content blocks. Each topic is authored as data (see
 * src/data/topics.js) and this component maps block types to UI. Keeping
 * content as data means the whole syllabus is editable in one place.
 */
export default function Blocks({ blocks }) {
  return <>{blocks.map((b, i) => <Block key={i} b={b} />)}</>
}

function Block({ b }) {
  switch (b.type) {
    case 'h2':
      return <h2 className="block-title">{b.text}{b.tag && <span className="tag">{b.tag}</span>}</h2>

    case 'p':
      return <div className="prose"><p dangerouslySetInnerHTML={{ __html: md(b.text) }} /></div>

    case 'ul':
      return (
        <div className="prose">
          <ul>{b.items.map((it, i) => <li key={i} dangerouslySetInnerHTML={{ __html: md(it) }} />)}</ul>
        </div>
      )

    case 'steps':
      return (
        <ol className="steps">
          {b.items.map((it, i) => <li key={i} dangerouslySetInnerHTML={{ __html: md(it) }} />)}
        </ol>
      )

    case 'callout':
      return (
        <div className={`callout ${b.kind || ''}`}>
          <div className="callout-label">
            {b.label || (b.kind === 'warn' ? 'Watch out' : b.kind === 'tip' ? 'Tip' : b.kind === 'case' ? 'Avery Hill case file' : 'Note')}
          </div>
          <div dangerouslySetInnerHTML={{ __html: md(b.text) }} />
        </div>
      )

    /* A DNS record, a header block, or a command — shown, not run. */
    case 'record':
      return (
        <div className="code-static">
          <div className="pg-bar">
            <div className="pg-dots"><span className="pg-dot r" /><span className="pg-dot y" /><span className="pg-dot g" /></div>
            <span className="pg-name">{b.label || 'record'}</span>
          </div>
          <pre dangerouslySetInnerHTML={{ __html: highlight(b.text) }} />
        </div>
      )

    case 'table':
      return (
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>{b.head.map((h, i) => <th key={i} dangerouslySetInnerHTML={{ __html: md(h) }} />)}</tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j} dangerouslySetInnerHTML={{ __html: md(c) }} />)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )

    case 'js':
      return <JsPlayground name={b.name} initial={b.code} height={b.height} />

    case 'dns':
      return <DnsPlayground {...b} type={b.rtype || 'TXT'} />

    case 'headers':
      return <HeaderLab name={b.name} initial={b.sample} height={b.height} />

    case 'quiz':
      return <Quiz questions={b.questions} />

    default:
      return null
  }
}

/* Tiny inline markdown: `code`, **bold**. Enough for our authored content. */
function md(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

/**
 * Static-block highlighting. Two classes only: a comment, and the tag names
 * that carry meaning in a mail record (`v=`, `p=`, `include:` and friends).
 * Anything richer would need a real tokeniser for four different grammars.
 */
function highlight(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/(^|\n)(\s*(?:#|;)[^\n]*)/g, '$1<span class="cmt">$2</span>')
    .replace(
      /\b(v=spf1|v=DKIM1|v=DMARC1|include:|redirect=|exists:|ip4:|ip6:|[~\-?+]all|p=|sp=|rua=|ruf=|adkim=|aspf=|pct=|fo=|k=|t=|s=|d=|bh=|a=|c=|h=)/g,
      '<span class="kw">$1</span>'
    )
}
