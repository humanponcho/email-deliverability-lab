// Section 2: SPF — which servers may use your domain in the envelope.

export const section2 = [
  {
    id: 'spf-what',
    group: 'SPF',
    title: 'What SPF is, and what it is not',
    blocks: [
      { type: 'p', text: '**SPF** stands for **Sender Policy Framework**. It is a single line of text you publish in DNS that lists the servers allowed to send mail using your domain as the **envelope sender**. A receiving server reads the list and checks whether the connecting IP address is on it.' },
      { type: 'record', label: 'the shape of an SPF record', text: `# Published as a TXT record at the domain itself, not at a subdomain.
v=spf1  a  mx  include:websitewelcome.com  include:sendersrv.com  ~all
#  |     |   |            |                          |             |
#  |     |   |            |                          |             +- what to do with everyone else
#  |     |   |            |                          +--------------- Sender.net's servers
#  |     |   |            +-------------------------------------------- Bluehost's servers
#  |     |   +--------------------------------------------------------- the hosts in my MX records
#  |     +------------------------------------------------------------- the host in my A record
#  +------------------------------------------------------------------- version, always first` },
      { type: 'h2', text: 'What SPF does not do' },
      { type: 'ul', items: [
        'It does **not** check the `From:` address the reader sees. It only checks the envelope. A forger can put anything in `From:` and still pass SPF using their own domain in the envelope.',
        'It does **not** sign or protect the message. The content can be altered in transit and SPF will not notice.',
        'It does **not** survive forwarding. See the last topic in this section.',
        'It does **not** encrypt anything. Nothing about SPF is secret — it is a public list.',
      ]},
      { type: 'callout', text: 'On its own, SPF stops almost nothing. Its value is as one of the two inputs to DMARC. Publish it because DMARC needs it, not because it protects your brand by itself.' },
      { type: 'h2', text: 'Fetch and check a real record', tag: 'live' },
      { type: 'p', text: 'This looks up the TXT records at a domain, finds the SPF record among them, and applies the rules from RFC 7208 one by one.' },
      { type: 'dns', domain: 'averyhillpublishing.com', rtype: 'TXT', analyse: 'spf', name: 'spf check' },
      { type: 'p', text: 'Try a few large senders. `paypal.com` and `github.com` both publish long records with a strict ending. Compare them with a small business domain.' },
      { type: 'quiz', questions: [
        { q: 'SPF authorises servers to use your domain in which position?', options: ['The `From:` header', 'The SMTP envelope sender', 'The `Reply-To:` header', 'The DKIM signature'], answer: 1,
          explain: 'SPF is an envelope mechanism. The visible `From:` header is outside its scope entirely; connecting the two is DMARC\'s job.' },
        { q: 'Where must an SPF record be published?', options: ['At `_spf.yourdomain.com`', 'As a TXT record at the domain itself', 'As an SPF-type record', 'In the MX record'], answer: 1,
          explain: 'It is a TXT record at the bare domain. The dedicated SPF record type was retired in 2014 and receivers no longer read it.' },
      ]},
    ],
  },

  {
    id: 'spf-mechanisms',
    group: 'SPF',
    title: 'Reading a record term by term',
    blocks: [
      { type: 'p', text: 'An SPF record is a list of **mechanisms**, evaluated left to right. The first one that matches the connecting IP address decides the result. Each mechanism can carry a **qualifier** that sets what a match means.' },
      { type: 'table', head: ['Mechanism', 'Matches when', 'Costs a DNS lookup?'],
        rows: [
          ['`ip4:198.51.100.0/24`', 'The sending IP is inside that IPv4 range.', 'No'],
          ['`ip6:2001:db8::/32`', 'The sending IP is inside that IPv6 range.', 'No'],
          ['`a`', 'The sending IP matches an `A` record of this domain.', '**Yes**'],
          ['`mx`', 'The sending IP matches a host in this domain\'s MX records.', '**Yes** — plus one per MX host'],
          ['`include:other.com`', 'The SPF record at `other.com` produces a pass.', '**Yes**, plus everything inside it'],
          ['`exists:%{i}.bl.example`', 'A lookup of the constructed name returns any A record.', '**Yes**'],
          ['`ptr`', 'Reverse DNS of the sending IP ends in this domain.', '**Yes** — and deprecated'],
          ['`all`', 'Always. It is the catch-all and must be last.', 'No'],
        ]},
      { type: 'h2', text: 'Qualifiers' },
      { type: 'table', head: ['Prefix', 'Name', 'Result on a match'],
        rows: [
          ['`+` (the default)', 'Pass', 'Authorised. You almost never write the `+` — it is assumed.'],
          ['`-`', 'Fail', 'Not authorised. Reject or bin it.'],
          ['`~`', 'SoftFail', 'Probably not authorised. Accept but mark.'],
          ['`?`', 'Neutral', 'No opinion. Equivalent to publishing nothing.'],
        ]},
      { type: 'h2', text: 'Two modifiers, not mechanisms' },
      { type: 'ul', items: [
        '`redirect=other.com` — **replace** this record with the one at `other.com`. Only used when there is no `all`. Not the same as `include:`, which merely consults the other record.',
        '`exp=explain.example.com` — the text to return with a rejection. Rarely used and rarely read.',
      ]},
      { type: 'callout', kind: 'warn', text: '`include:` is **not** an "add these IPs" instruction. It runs a full nested SPF evaluation against the other domain, and only a **pass** from that evaluation counts as a match. A `-all` inside an included record does not cause your record to fail; it just means that branch did not match.' },
      { type: 'h2', text: 'Parse a record yourself', tag: 'live' },
      { type: 'p', text: 'This scratchpad has the lab helpers in scope, including `dns()`, which performs a real lookup. Edit it and run it.' },
      { type: 'js', name: 'parse-spf.js', height: 220, code: `// Fetch a real record and take it apart, term by term.
const res = await dns('averyhillpublishing.com', 'TXT');
const record = res.answers.map(a => a.data).find(d => d.startsWith('v=spf1'));

if (!record) { console.error('No SPF record found'); }
else {
  console.log('record:', record, '\\n');
  const parsed = parseSpf(record);
  for (const t of parsed.terms) {
    const cost = ['include','a','mx','ptr','exists'].includes(t.name) ? 'costs 1 lookup' : 'free';
    console.log(t.qualifier || '', t.name.padEnd(10), (t.value || '').padEnd(24), cost);
  }
}` },
      { type: 'quiz', questions: [
        { q: 'Which of these costs no DNS lookup?', options: ['`include:spf.example.com`', '`mx`', '`ip4:198.51.100.0/24`', '`a`'], answer: 2,
          explain: 'An `ip4` or `ip6` range is already an address. The receiver compares it directly, with no query.' },
        { q: 'An included record ends in `-all`. What does that mean for your record?', options: ['Your record fails', 'Your record hard-fails everyone', 'Nothing — that branch simply did not match', 'The include is ignored'], answer: 2,
          explain: 'Only a pass from the nested evaluation counts as a match. A fail inside an include means "not this branch", and evaluation continues with your next term.' },
      ]},
    ],
  },

  {
    id: 'spf-one-record',
    group: 'SPF',
    title: 'One record per domain — the merge rule',
    blocks: [
      { type: 'p', text: 'A domain may publish **exactly one** SPF record. Two is not "belt and braces". RFC 7208 says a receiver that finds more than one must return **permerror**, and a permerror is treated as no SPF at all. Both records are discarded.' },
      { type: 'callout', kind: 'warn', text: 'Every provider\'s setup page tells you to "add this TXT record". If you already have an SPF record, adding a second one **breaks the first**. You must merge instead.' },
      { type: 'h2', text: 'How to merge' },
      { type: 'steps', items: [
        'Find the SPF record you already have. It is the TXT record starting `v=spf1`.',
        'Take only the **new mechanism** from the provider — usually a single `include:` — and ignore the rest of their example.',
        'Insert it **before** the `all` term. Order among includes does not matter; position relative to `all` does.',
        'Keep one `v=spf1` at the start and one `all` at the end.',
        'Save, then look the record up again and confirm there is exactly one.',
      ]},
      { type: 'record', label: 'wrong — two records, both ignored', text: `averyhillpublishing.com  TXT  "v=spf1 a mx include:websitewelcome.com ~all"
averyhillpublishing.com  TXT  "v=spf1 include:sendersrv.com ~all"
# permerror. The receiver behaves as if neither existed.` },
      { type: 'record', label: 'right — one record, merged', text: `averyhillpublishing.com  TXT  "v=spf1 a mx include:websitewelcome.com include:sendersrv.com ~all"` },
      { type: 'callout', kind: 'case', text: 'This is exactly what happened on `averyhillpublishing.com`. Bluehost mail already needed `include:websitewelcome.com`. Sender.net\'s onboarding asked for its own record containing `include:sendersrv.com`. The two were merged into the single line above, and the record then passed every deliverability test.' },
      { type: 'h2', text: 'Count the SPF records on any domain', tag: 'live' },
      { type: 'p', text: 'The checker reports the count first, because that is the failure that hides. A domain with two records looks fine in a DNS panel — you only see the problem when you list all the TXT records at once.' },
      { type: 'dns', domain: 'averyhillpublishing.com', rtype: 'TXT', analyse: 'spf', name: 'how many spf records?' },
      { type: 'h2', text: 'What is not a duplicate' },
      { type: 'ul', items: [
        'Other TXT records at the same name are fine. Domain verification strings, BIMI, and Google site verification all live alongside SPF without conflict.',
        'A subdomain may have its own SPF record. `mail.example.com` and `example.com` are different names, and each gets one record.',
        'DKIM records are at `<selector>._domainkey`, a different name again. They never clash with SPF.',
      ]},
      { type: 'quiz', questions: [
        { q: 'A domain publishes two `v=spf1` TXT records. What does a receiver do?', options: ['Uses the first', 'Uses the longest', 'Returns permerror and ignores both', 'Merges them automatically'], answer: 2,
          explain: 'RFC 7208 requires a permerror when more than one SPF record is found. Nothing is merged for you.' },
        { q: 'You add a second mailing list provider. What is the correct change?', options: ['Publish a second SPF record', 'Add their `include:` to the existing record, before `all`', 'Replace your record with theirs', 'Add an MX record for them'], answer: 1,
          explain: 'One record, one `v=spf1`, one `all`. New senders are added as extra mechanisms inside the record you already have.' },
      ]},
    ],
  },

  {
    id: 'spf-lookup-limit',
    group: 'SPF',
    title: 'The ten-lookup limit',
    blocks: [
      { type: 'p', text: 'Evaluating SPF costs the **receiver** DNS queries, and RFC 7208 caps that cost at **ten**. Exceed it and the result is **permerror** — which, again, is treated as having no SPF record. The limit exists so an SPF record cannot be used to make thousands of receivers hammer a third party.' },
      { type: 'p', text: 'The count is recursive and it is easy to blow. Each of `include`, `a`, `mx`, `ptr` and `exists` costs one, **and** everything inside an included record counts against the same budget of ten.' },
      { type: 'callout', kind: 'warn', text: 'A record with four includes can easily cost twelve lookups. Providers change what is inside their own records without telling you, so a record that passed last year can fail this year with no change at your end.' },
      { type: 'h2', text: 'Walk the tree for real', tag: 'live' },
      { type: 'p', text: 'This follows every `include:` and `redirect=` recursively, performing genuine lookups at each level, and reports the total. It is the same arithmetic a receiving server does.' },
      { type: 'dns', domain: 'averyhillpublishing.com', analyse: 'spf-count', name: 'recursive lookup budget' },
      { type: 'callout', kind: 'case', text: 'Run it on the default domain. At the time of writing that record spends **12 of the 10** permitted lookups, so it is a **permerror** — the very failure this topic describes, on a record that reads perfectly and passed every check when it was merged. The budget was blown by growth inside `include:websitewelcome.com`, which is Bluehost\'s record, not yours: it now nests four more includes and costs **8** on its own. **Nothing at your end changed.** This is the failure mode described above, caught live.' },
      { type: 'record', label: 'where the 12 goes', text: `a                                    1
mx                                   1
include:websitewelcome.com           1  + 7 nested  = 8   # Bluehost's record
  include:eig.spf.a.cloudfilter.net  1
  include:spf.websitewelcome.com     1  + 3 nested
    include:_spf.nfco-mailout.com    1  + 2 nested
  include:_spf.google.com            1
  include:spf.protection.outlook.com 1
include:sendersrv.com                1  + 1 nested  = 2
                                     ----
                                      12   over the limit of 10` },
      { type: 'p', text: 'Three ways out, cheapest first. **Remove `a` and `mx`** if the website itself never sends mail directly — confirm with a test message before deleting them, but the Bluehost ranges are already covered by the include. That alone brings it to 10. **Ask Sender.net to enable a custom Return-Path**, which removes `include:sendersrv.com` and its nested include, giving 8. **Move Sender.net to a sending subdomain**, which gives it a fresh budget of ten and leaves the root record small.' },
      { type: 'p', text: 'Try a domain that uses several services at once. Anything combining Google Workspace, a CRM, a helpdesk and a newsletter tool is usually close to the ceiling.' },
      { type: 'h2', text: 'Staying under ten' },
      { type: 'table', head: ['Fix', 'What it does', 'Cost'],
        rows: [
          ['Remove senders you no longer use', 'The cheapest and most common win. Old CRM and helpdesk includes linger for years.', 'None.'],
          ['Replace `a` and `mx` with `ip4:`', 'Turns two lookups into zero.', 'You must update it by hand when the IP changes.'],
          ['**SPF flattening**', 'Resolve every include to IP ranges and publish those instead.', 'Brittle. Providers change IPs without notice, and a stale flattened record silently fails mail.'],
          ['**Send from a subdomain**', 'Give each service its own subdomain with its own SPF record and its own budget of ten.', 'The right answer. See section 7.'],
        ]},
      { type: 'callout', kind: 'tip', text: 'Flattening is usually a symptom. If you need it, you have too many services on one domain. Split them across subdomains instead and each gets a clean budget.' },
      { type: 'h2', text: 'Count it in code', tag: 'live' },
      { type: 'js', name: 'lookup-budget.js', height: 200, code: `// Count the lookups your top-level record spends before any recursion.
const domain = 'averyhillpublishing.com';
const res = await dns(domain, 'TXT');
const rec = res.answers.map(a => a.data).find(d => d.startsWith('v=spf1'));
const terms = parseSpf(rec).terms;

const costly = terms.filter(t => ['include','a','mx','ptr','exists'].includes(t.name));
console.log('top-level cost:', costly.length);
costly.forEach(t => console.log('  ', t.raw));

// Now spend one more on each include, and see what is inside.
for (const t of costly.filter(t => t.name === 'include')) {
  const sub = await dns(t.value, 'TXT');
  const s = sub.answers.map(a => a.data).find(d => d.startsWith('v=spf1'));
  const inner = s ? parseSpf(s).terms.filter(x => ['include','a','mx','ptr','exists'].includes(x.name)) : [];
  console.log(t.value, '-> adds', inner.length, 'more');
}` },
      { type: 'quiz', questions: [
        { q: 'Your record has 4 includes and `mx`. Two of those includes each contain 3 includes of their own. What is the total?', options: ['5', '9', '11', '13'], answer: 2,
          explain: '4 includes + 1 mx = 5 at the top level, plus 3 + 3 = 6 nested, giving 11. That is over the limit of 10 and returns permerror.' },
        { q: 'What is the safest long-term fix for a record near the limit?', options: ['Flatten it to IP ranges', 'Remove the `all` term', 'Move services onto their own subdomains', 'Publish a second record'], answer: 2,
          explain: 'Each subdomain is a separate name with its own SPF record and its own budget of ten. Flattening trades one failure mode for a quieter one.' },
      ]},
    ],
  },

  {
    id: 'spf-all',
    group: 'SPF',
    title: 'Choosing between ~all and -all',
    blocks: [
      { type: 'p', text: 'The `all` mechanism at the end of the record catches every sender you did not list. Its qualifier tells the receiver how confident you are that the list is complete.' },
      { type: 'table', head: ['Ending', 'You are saying', 'Typical receiver behaviour'],
        rows: [
          ['`-all`', '"My list is complete. Anything else is forged."', 'Reject, or file as spam.'],
          ['`~all`', '"My list is probably complete."', 'Accept, note the softfail, let DMARC and reputation decide.'],
          ['`?all`', '"I have no opinion."', 'Nothing. Same as no record.'],
          ['`+all`', '"Anyone may send as me."', 'Treated as an abuse signal. Never publish this.'],
        ]},
      { type: 'h2', text: 'Which one to publish' },
      { type: 'p', text: 'The honest answer is that with DMARC in place it matters much less than people think. **DMARC policy** decides what happens to unauthenticated mail, and a DMARC `p=reject` with `~all` is stricter in practice than `-all` with no DMARC at all.' },
      { type: 'ul', items: [
        'Use `~all` while you are still discovering which systems send as your domain. It is the safe default and it is what most providers recommend during setup.',
        'Move to `-all` once DMARC aggregate reports have shown you a full month with no unexpected sources.',
        'Never use `?all` or `+all`. Neither has a legitimate use.',
      ]},
      { type: 'callout', kind: 'warn', text: 'One real difference: with `-all`, some receivers reject at SMTP time, **before** DMARC is evaluated. If you have a forgotten sender — an old invoicing system, a website contact form — `-all` breaks it immediately and loudly. `~all` lets DMARC reports tell you about it first.' },
      { type: 'callout', kind: 'case', text: 'The Avery Hill record uses `~all`. With two mailing list providers, a website form and a cPanel mail server all sending, softfail was the correct choice while the picture was still being assembled.' },
      { type: 'h2', text: 'Compare the endings in the wild', tag: 'live' },
      { type: 'p', text: 'Look up `paypal.com`, `google.com` and a small business domain. Banks and large platforms almost always end in `-all`, because forgery of their name is expensive and they have inventoried their senders.' },
      { type: 'dns', domain: 'paypal.com', rtype: 'TXT', analyse: 'spf', name: 'compare endings' },
      { type: 'quiz', questions: [
        { q: 'When is `-all` the right choice?', options: ['Immediately, always', 'After DMARC reports confirm every legitimate source is listed', 'Only with a dedicated IP', 'Never'], answer: 1,
          explain: 'A hard fail is only safe once you know the list is complete, and aggregate reports are how you learn that.' },
        { q: 'What does `+all` do?', options: ['Requires all mechanisms to match', 'Authorises the whole internet to send as your domain', 'Enables strict alignment', 'Nothing'], answer: 1,
          explain: 'It authorises every IP address in existence. It is a configuration error or a deliberate abuse signal; receivers treat it accordingly.' },
      ]},
    ],
  },

  {
    id: 'spf-forwarding',
    group: 'SPF',
    title: 'Why SPF breaks on forwarding',
    blocks: [
      { type: 'p', text: 'This is SPF\'s structural flaw, and it is the reason DKIM exists.' },
      { type: 'steps', items: [
        'You send a message from an authorised server. SPF passes at the first receiver.',
        'That recipient has a forwarding rule — an old university address pointing at Gmail, or a `hello@` alias that fans out to three people.',
        'The forwarding server sends the message onward. It keeps your `From:` header, and in the simplest setup it keeps your envelope sender too.',
        'Gmail receives the message from the **forwarder\'s** IP address, and checks your SPF record.',
        'The forwarder is not in your SPF record. **SPF fails**, through nobody\'s fault.',
      ]},
      { type: 'callout', text: 'SPF authorises **IP addresses**. Forwarding changes the IP address. Therefore forwarding breaks SPF. There is no configuration that fixes this on your side.' },
      { type: 'h2', text: 'What the ecosystem does about it' },
      { type: 'ul', items: [
        '**DKIM survives forwarding.** The signature travels inside the message and does not care which server relays it. This is why DMARC accepts either mechanism — DKIM covers the case SPF cannot.',
        '**SRS** (Sender Rewriting Scheme) — the forwarder rewrites the envelope sender to its own domain, so SPF is checked against the forwarder instead. It fixes SPF but breaks SPF **alignment** with your `From:`, so DMARC still depends on DKIM.',
        '**ARC** (Authenticated Received Chain) — the forwarder records the result it saw and signs that record, so the final receiver can see that authentication passed before forwarding. Covered in section 5.',
      ]},
      { type: 'callout', kind: 'tip', text: 'Practical consequence: **DKIM is the mechanism that must work.** If you are choosing where to spend your attention, get DKIM signing and aligned before you polish SPF.' },
      { type: 'h2', text: 'Model the failure', tag: 'live' },
      { type: 'js', name: 'forwarding.js', height: 230, code: `// A tiny model of what each hop sees.
const authorised = ['185.201.16.44', '162.241.0.0/16'];

function spfCheck(ip, envelopeDomain) {
  const listed = authorised.includes(ip);
  return { ip, envelopeDomain, result: listed ? 'pass' : 'fail' };
}

console.log('Hop 1 — you to the university mail server');
console.log(spfCheck('185.201.16.44', 'averyhillpublishing.com'));

console.log('\\nHop 2 — the university forwards to Gmail');
console.log(spfCheck('128.232.10.7', 'averyhillpublishing.com'));
console.warn('The forwarder is not in your SPF record, so SPF fails.');

console.log('\\nBut the DKIM signature is inside the message body and header,');
console.ok('so it still verifies, and DMARC passes on DKIM alone.');` },
      { type: 'quiz', questions: [
        { q: 'Why does forwarding break SPF but not DKIM?', options: ['DKIM is encrypted', 'SPF authorises IP addresses and forwarding changes the IP', 'DKIM records have longer TTLs', 'Forwarders strip SPF records'], answer: 1,
          explain: 'The signature travels with the message; the IP-based authorisation does not survive a new connection from a different server.' },
        { q: 'What does SRS fix, and what does it not fix?', options: ['Fixes DKIM, breaks SPF', 'Fixes the SPF pass, but the envelope now belongs to the forwarder so SPF alignment still fails', 'Fixes both', 'Fixes neither'], answer: 1,
          explain: 'Rewriting the envelope makes SPF pass for the forwarder\'s domain. That domain does not match your `From:`, so DMARC still has to rely on DKIM.' },
      ]},
    ],
  },
]
