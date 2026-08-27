/**
 * Live DNS lookups from the browser, over DNS-over-HTTPS (DoH).
 *
 * A browser cannot open a UDP socket, so it cannot speak the ordinary DNS
 * protocol. DoH wraps the same query in an HTTPS request, which a browser can
 * make. Two public resolvers answer in a JSON format, and both send the CORS
 * headers that let a page on another origin read the reply. That is what makes
 * every lookup in this lab a real one against real public DNS.
 *
 * Nothing here is a simulation. If you type a domain you own and the record is
 * wrong, this will show you the wrong record.
 */

// Tried in order. Cloudflare needs an explicit Accept header to return JSON;
// Google returns JSON by default. Two resolvers rather than one because a
// corporate network or an ad blocker will sometimes block exactly one of them.
const RESOLVERS = [
  {
    name: 'cloudflare-dns.com',
    url: (n, t) => `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(n)}&type=${t}`,
    headers: { accept: 'application/dns-json' },
  },
  {
    name: 'dns.google',
    url: (n, t) => `https://dns.google/resolve?name=${encodeURIComponent(n)}&type=${t}`,
    headers: {},
  },
]

// Numeric record types, so an answer can be labelled by name. DoH returns the
// number, not the string.
export const TYPE_NAMES = {
  1: 'A', 2: 'NS', 5: 'CNAME', 15: 'MX', 16: 'TXT', 28: 'AAAA',
  33: 'SRV', 43: 'DS', 46: 'RRSIG', 48: 'DNSKEY', 52: 'TLSA', 257: 'CAA',
}

// RCODE is the status field of a DNS reply. Only two of these come up often:
// 0 means "here is the answer", 3 means "that name does not exist".
export const RCODES = {
  0: 'NOERROR', 1: 'FORMERR', 2: 'SERVFAIL', 3: 'NXDOMAIN',
  4: 'NOTIMP', 5: 'REFUSED',
}

/**
 * A TXT record on the wire is a sequence of strings, each at most 255 bytes.
 * A resolver hands them back quoted and space-separated, so a long DKIM key
 * arrives as `"p=MIIBI..." "...AB"`. The two halves are one value: joined with
 * nothing between them, not with a space.
 */
export function unquoteTxt(data) {
  const parts = data.match(/"(?:[^"\\]|\\.)*"/g)
  if (!parts) return data
  return parts.map((p) => p.slice(1, -1).replace(/\\"/g, '"')).join('')
}

/**
 * Resolve a name. Returns a normalised shape whatever the resolver was.
 *
 *   { ok, resolver, name, type, status, statusText, answers, error }
 *
 * `answers` entries are `{ name, type, ttl, data }` with TXT data already
 * unquoted and rejoined.
 */
export async function resolve(name, type = 'TXT') {
  const clean = String(name || '').trim().replace(/\.$/, '')
  if (!clean) return { ok: false, error: 'Give a domain name to look up.', answers: [] }

  let lastErr = null
  for (const r of RESOLVERS) {
    try {
      const res = await fetch(r.url(clean, type), { headers: r.headers })
      if (!res.ok) { lastErr = `${r.name} replied HTTP ${res.status}`; continue }
      const json = await res.json()
      const answers = (json.Answer || []).map((a) => ({
        name: (a.name || '').replace(/\.$/, ''),
        type: TYPE_NAMES[a.type] || String(a.type),
        ttl: a.TTL,
        data: a.type === 16 ? unquoteTxt(a.data) : (a.data || '').replace(/\.$/, ''),
      }))
      return {
        ok: true,
        resolver: r.name,
        name: clean,
        type,
        status: json.Status,
        statusText: RCODES[json.Status] || `RCODE ${json.Status}`,
        // A resolver reports the authority section when there is no answer.
        // Surfacing it explains an empty result instead of leaving it blank.
        authority: (json.Authority || []).map((a) => a.data),
        answers,
      }
    } catch (e) {
      lastErr = `${r.name}: ${e.message}`
    }
  }
  return { ok: false, error: lastErr || 'No resolver answered.', answers: [] }
}

/**
 * How many DNS lookups an SPF record costs.
 *
 * SPF is evaluated by the receiving mail server, and RFC 7208 caps that
 * evaluation at 10 DNS-querying mechanisms. Go over and the result is
 * `permerror`, which most receivers treat as no SPF at all. The count is
 * recursive: every `include:` spends one lookup, then everything inside that
 * included record spends more.
 *
 * This walks the tree for real, so the number it returns is the number a
 * receiver would spend today.
 */
export async function countSpfLookups(domain, seen = new Set(), depth = 0) {
  const out = { total: 0, tree: [], errors: [] }
  if (depth > 10) { out.errors.push(`Recursion too deep at ${domain}`); return out }
  if (seen.has(domain)) { out.errors.push(`Loop: ${domain} already visited`); return out }
  seen.add(domain)

  const res = await resolve(domain, 'TXT')
  const spf = (res.answers || []).map((a) => a.data).find((d) => /^v=spf1(\s|$)/i.test(d))
  if (!spf) { out.errors.push(`No SPF record at ${domain}`); return out }

  for (const term of spf.split(/\s+/).slice(1)) {
    const m = term.replace(/^[+\-~?]/, '')
    const [mech, value] = m.split(/[:=]/, 2)
    const kind = mech.toLowerCase()
    // These are the mechanisms that cost a lookup. ip4, ip6 and all cost none.
    if (['include', 'a', 'mx', 'ptr', 'exists', 'redirect'].includes(kind)) {
      out.total += 1
      const child = { term, kind, domain: value || domain, cost: 1, children: null }
      if (kind === 'include' || kind === 'redirect') {
        const sub = await countSpfLookups(value || domain, seen, depth + 1)
        out.total += sub.total
        out.errors.push(...sub.errors)
        child.children = sub.tree
        child.subtotal = sub.total
      }
      out.tree.push(child)
    }
  }
  return out
}
