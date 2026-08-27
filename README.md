# Email Deliverability Lab

A hands-on study app for everything that decides whether your mail reaches an
inbox: DNS, SPF, DKIM, DMARC, BIMI, ARC, MTA-STS, reputation, blocklists, list
practice and provider setup.

It is not a set of screenshots. The app queries **real DNS over HTTPS** from the
page, checks the answers against the specifications, walks an SPF include tree
recursively, and analyses raw message headers you paste in. Type your own domain
into any lookup box and it tells you what is actually published, right now.

It is built around a real handover — one domain, two mailing list providers, a
shared host, a duplicated DKIM selector, and a blocklisted IP nobody owned.

## Run it

```bash
npm install
npm run dev
```

Then open the URL Vite prints (default http://localhost:5174). It opens
automatically.

To make a production build:

```bash
npm run build && npm run preview
```

## What's inside

**50 topics across 9 sections**, in the order you would actually deploy them:

- **Foundations** — what deliverability means, the SMTP envelope vs the header,
  DNS, TTL and propagation, MX records, the three identities a receiver compares
- **SPF** — what it is and is not, reading a record term by term, the one-record
  merge rule, the ten-lookup limit, `~all` vs `-all`, why forwarding breaks it
- **DKIM** — signing vs encrypting, selectors and `_domainkey`, TXT vs CNAME
  delegation, the two-selector failure, key length and rotation
- **DMARC** — what alignment is, relaxed vs strict, the policy ladder, reading an
  aggregate report, a week-by-week rollout, the subdomain traps
- **Beyond the big three** — BIMI, ARC, MTA-STS and TLS-RPT, reverse DNS and
  HELO, `List-Unsubscribe` and one-click, the Gmail/Yahoo bulk sender rules
- **Reputation & filtering** — domain vs IP reputation, shared vs dedicated IPs,
  how blocklists work, a listing you do not control, reading a SpamAssassin
  score, spam traps and feedback loops
- **Sending practice** — warm-up, subdomain strategy, consent and list hygiene,
  content signals, keeping transactional and marketing apart
- **Provider setup** — cPanel/Bluehost mail, Kit (ConvertKit) CNAME delegation,
  Sender.net, running two providers on one domain, moving DNS to Cloudflare
- **Testing & operating** — what each tool can prove, reading a full header set,
  a pre-send checklist, the case file end to end, an incident runbook

Each topic follows the same shape: **read the concept → query it live → test
yourself.**

## How the instruments work

**DNS playground** (`src/playgrounds/DnsPlayground.jsx`) resolves any name and
type over **DNS-over-HTTPS**. A browser cannot open a UDP socket, so it cannot
speak ordinary DNS; DoH wraps the same query in an HTTPS request. Cloudflare is
tried first and Google is the fallback, both of which send the CORS headers that
let the page read the reply. Nothing is proxied through a server of ours and
nothing is simulated.

Depending on the topic, the answer is then run through a checker in
`src/lib/analyse.js` — SPF against RFC 7208, DKIM against RFC 6376, DMARC against
RFC 7489 — which prints one line per rule, colour-coded by severity.

One mode is different: `analyse: 'spf-count'` walks every `include:` and
`redirect=` **recursively**, performing real lookups at each level, and reports
the total against the limit of ten. That is the same arithmetic a receiving
server performs, and it is the fastest way to catch a record that has drifted
over the limit because a provider grew their own record.

**Header lab** (`src/playgrounds/HeaderLab.jsx`) parses raw message headers,
extracts the three identities DMARC compares, reconstructs the alignment, and
explains the receiver's verdict. It runs entirely in the page and sends nothing
anywhere — headers carry addresses, server names and IPs, so that matters.

**JS playground** (`src/playgrounds/JsPlayground.jsx`) runs your code in a
sandboxed async function with `console.*` captured. The lab's own helpers are in
scope, including `dns()`, so an exercise can probe DKIM selectors, query a
blocklist, or work an alignment result out against records that exist today:

```js
await dns(name, type)   // real DNS lookup
parseSpf(txt)           // SPF record -> terms
parseDmarc(txt)         // DMARC record -> tags
parseDkim(txt)          // DKIM key record -> tags
orgDomain(host)         // organisational (registrable) domain
alignment({...})        // DMARC alignment check
parseHeaders(raw)       // raw headers -> [{ name, value }]
analyseHeaders(raw)     // the full header verdict
addressDomain(value)    // domain out of a From:/Return-Path: value
```

Edit any playground, break it on purpose, re-run it — that is the fastest way to
make the rules stick.

## Editing content

All topic content is authored as data in `src/data/topics-1.js` …
`topics-9.js`. Each block is one of:

| `type` | Renders |
| --- | --- |
| `p`, `ul`, `h2` | Prose, bullets, section headings |
| `steps` | A numbered procedure |
| `table` | A reference table, scrollable on narrow screens |
| `callout` | A note. `kind` is `warn`, `tip`, `case`, or omitted |
| `record` | A static DNS record, header block or command |
| `dns` | A live lookup instrument |
| `headers` | The header analyser, optionally pre-filled with `sample` |
| `js` | An editable, runnable scratchpad |
| `quiz` | A self-check with instant feedback |

Add or edit a topic there and it appears in the sidebar automatically.

## Progress

Topics you mark "understood" are saved in `localStorage`, and the sidebar tracks
your completion percentage.

## Project structure

```
src/
  App.jsx                  sidebar, progress, home, topic view, nav
  components/
    Blocks.jsx             maps content-block data → UI
    Quiz.jsx               self-check quiz with feedback
  playgrounds/
    DnsPlayground.jsx      live DNS-over-HTTPS lookups + record checkers
    HeaderLab.jsx          raw header parsing and the DMARC verdict
    JsPlayground.jsx       editable JS runner with the lab helpers in scope
  lib/
    dns.js                 DoH resolution, TXT rejoining, recursive SPF budget
    analyse.js             SPF / DKIM / DMARC / MX checkers, alignment
    headers.js             header unfolding, parsing and analysis
  data/
    topics.js              combines sections, builds sidebar groups
    topics-1..9.js         the syllabus content
  styles.css               visual system
```

## Styling

The colour tokens, the accent rules and the contrast floor are documented in
[STYLE.md](STYLE.md). Read it before you change [src/styles.css](src/styles.css).

This app uses the shared paper/phosphor token system: one `light-dark()` value
per colour, e-ink paper in the light scheme and CRT phosphor in the dark one. It
follows the reader's operating system appearance — there is no in-app switch.

[tools/contrast-audit.py](tools/contrast-audit.py) checks every colour against
the surface it lands on. It must exit 0 before you commit a stylesheet change:

```bash
python3 tools/contrast-audit.py src/styles.css
```

## Deploy to GitHub Pages

A workflow at `.github/workflows/deploy.yml` builds and publishes on every push
to `master`. In the repo, go to **Settings → Pages → Build and deployment →
Source** and choose **GitHub Actions**. The site is then served at
`https://<user>.github.io/email-deliverability-lab/`.

GitHub Pages serves a project site from `https://<user>.github.io/<repo>/`, so
the build sets Vite's `base` to that subpath. The repo name comes from
`GITHUB_REPOSITORY` in Actions. Set `BASE_PATH` to override it — use
`BASE_PATH=/` for a custom domain.

## A note on the live lookups

The lookup boxes are pre-filled with `averyhillpublishing.com` because the
syllabus is built around that handover. They are ordinary public DNS queries —
the same ones any mail server makes billions of times a day — and everything
they return is already public. Replace the domain with your own; nothing is
stored and no lookup is logged by this app.

Two consequences worth knowing:

- **The examples age.** They query live DNS, so a record shown in a topic may
  have changed since it was written. That is a feature: the SPF lookup-budget
  topic already catches a real record drifting over the limit because a
  third-party include grew.
- **A resolver can be blocked.** If both Cloudflare and Google DoH are
  unreachable — a corporate network, an aggressive blocker — lookups fail and
  say so. The rest of the app, including the header analyser and every quiz,
  works offline.
