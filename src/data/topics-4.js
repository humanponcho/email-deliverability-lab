// Section 4: DMARC — the rule that ties SPF and DKIM to the visible sender.

export const section4 = [
  {
    id: 'dmarc-what',
    group: 'DMARC',
    title: 'What DMARC adds',
    blocks: [
      { type: 'p', text: '**DMARC** stands for **Domain-based Message Authentication, Reporting and Conformance**. It does three things that SPF and DKIM cannot do on their own.' },
      { type: 'steps', items: [
        '**Alignment.** It requires that a passing SPF or DKIM result belong to the same domain as the visible `From:` header. Without this, a forger passes SPF using their own domain and puts your name in `From:`.',
        '**Policy.** It tells receivers what to do when neither mechanism aligns and passes: nothing, quarantine, or reject.',
        '**Reporting.** It asks receivers to send you a daily summary of every message claiming to be from your domain, from everywhere in the world.',
      ]},
      { type: 'p', text: 'The reporting is the part people undervalue. It is the only view you will ever get of who is sending as you.' },
      { type: 'record', label: 'a DMARC record', text: `_dmarc.averyhillpublishing.com  TXT  "v=DMARC1; p=none; sp=none; adkim=r; aspf=r; rua=mailto:reports@averyhillpublishing.com"` },
      { type: 'table', head: ['Tag', 'Meaning', 'Default if absent'],
        rows: [
          ['`v=DMARC1`', 'Version. Must be first.', 'Mandatory.'],
          ['`p=`', 'Policy for the domain itself: `none`, `quarantine`, `reject`.', '**Mandatory** — the record is invalid without it.'],
          ['`sp=`', 'Policy for subdomains.', 'Inherits `p`.'],
          ['`adkim=`', 'DKIM alignment: `r` relaxed, `s` strict.', '`r`'],
          ['`aspf=`', 'SPF alignment: `r` relaxed, `s` strict.', '`r`'],
          ['`rua=`', 'Where to send aggregate (daily summary) reports.', 'None sent.'],
          ['`ruf=`', 'Where to send forensic (per-message) reports.', 'None sent. Most receivers never send these.'],
          ['`pct=`', 'Percentage of failing mail the policy applies to.', '`100`'],
          ['`fo=`', 'Which failures generate a forensic report.', '`0`'],
        ]},
      { type: 'callout', kind: 'warn', text: 'The record lives at the name `_dmarc.yourdomain.com`, not at the domain itself. Publishing it at the root does nothing at all, and it is a common mistake.' },
      { type: 'h2', text: 'Check a DMARC record', tag: 'live' },
      { type: 'p', text: 'The prefix `_dmarc` is added for you. Change the domain and press Look up.' },
      { type: 'dns', domain: 'averyhillpublishing.com', prefix: '_dmarc', rtype: 'TXT', analyse: 'dmarc', name: 'dmarc check' },
      { type: 'quiz', questions: [
        { q: 'Where is a DMARC record published?', options: ['At the domain root', 'At `_dmarc.<domain>`', 'At `_domainkey.<domain>`', 'In the MX record'], answer: 1,
          explain: 'The `_dmarc` label is fixed by the specification. A record at the root is never looked for.' },
        { q: 'Which tag is mandatory?', options: ['`rua`', '`p`', '`adkim`', '`pct`'], answer: 1,
          explain: 'Only `v` and `p` are required. Everything else has a default.' },
      ]},
    ],
  },

  {
    id: 'dmarc-alignment',
    group: 'DMARC',
    title: 'Alignment: relaxed and strict',
    blocks: [
      { type: 'p', text: '**Alignment** is the single idea that makes DMARC work. A pass only counts if the domain that passed **matches** the domain in the `From:` header.' },
      { type: 'table', head: ['Mode', 'Matches when', 'Set by'],
        rows: [
          ['**Relaxed** (default)', 'The two share the same **organisational domain**. `mail.example.com` aligns with `example.com`.', '`adkim=r`, `aspf=r`'],
          ['**Strict**', 'The two are identical, label for label. `mail.example.com` does **not** align with `example.com`.', '`adkim=s`, `aspf=s`'],
        ]},
      { type: 'p', text: 'The **organisational domain** is the registrable part — roughly, the bit you bought. For `news.averyhillpublishing.com` it is `averyhillpublishing.com`. For `example.co.uk` it is `example.co.uk`, because `co.uk` is a public suffix rather than a domain anyone owns.' },
      { type: 'callout', kind: 'tip', text: 'Use relaxed alignment unless you have a specific reason not to. Strict alignment breaks the moment any legitimate system sends from a subdomain, and it buys very little extra protection.' },
      { type: 'h2', text: 'The four outcomes' },
      { type: 'table', head: ['SPF', 'DKIM', 'DMARC result'],
        rows: [
          ['pass, aligned', 'anything', '**pass**'],
          ['anything', 'pass, aligned', '**pass**'],
          ['pass, **not** aligned', 'pass, **not** aligned', '**fail** — this is the case that surprises people'],
          ['fail', 'fail', '**fail**'],
        ]},
      { type: 'callout', text: 'One aligned pass is enough. Two unaligned passes are worth nothing. If your mail is failing DMARC while every dashboard shows green ticks, this row is why.' },
      { type: 'h2', text: 'Work an alignment out', tag: 'live' },
      { type: 'p', text: 'Edit the domains and re-run. The `alignment()` helper implements the same organisational-domain rule a receiver uses.' },
      { type: 'js', name: 'alignment.js', height: 260, code: `// Three real-world shapes. Change them and see what breaks.
const cases = [
  { label: 'Bulk mail through an ESP, DKIM signed as you',
    fromDomain: 'averyhillpublishing.com',
    spfDomain:  'sendersrv.com',
    dkimDomain: 'averyhillpublishing.com' },

  { label: 'Bulk mail with the ESP signing as ITSELF',
    fromDomain: 'averyhillpublishing.com',
    spfDomain:  'sendersrv.com',
    dkimDomain: 'sendersrv.com' },

  { label: 'Mail from a subdomain, strict alignment',
    fromDomain: 'averyhillpublishing.com',
    spfDomain:  'news.averyhillpublishing.com',
    dkimDomain: 'news.averyhillpublishing.com',
    adkim: 's', aspf: 's' },
];

for (const c of cases) {
  const a = alignment(c);
  const pass = a.spf || a.dkim;
  console.log(c.label);
  console.log('   from=' + c.fromDomain + '  spf=' + c.spfDomain + '  dkim=' + c.dkimDomain);
  console.log('   spf aligned: ' + a.spf + '   dkim aligned: ' + a.dkim);
  if (pass) console.ok('   DMARC passes\\n'); else console.error('   DMARC FAILS\\n');
}` },
      { type: 'callout', kind: 'case', text: 'Case two is the classic mailing list failure. The provider sends the message, signs it with **their own** domain, and the customer sees `spf=pass dkim=pass dmarc=fail`. The fix is always the same: publish the provider\'s DKIM record on **your** domain so the signature carries `d=yourdomain.com`.' },
      { type: 'quiz', questions: [
        { q: 'Under relaxed alignment, does `mail.example.com` align with `example.com`?', options: ['Yes', 'No', 'Only for SPF', 'Only with `pct=100`'], answer: 0,
          explain: 'Relaxed alignment compares organisational domains, so any subdomain aligns with its parent.' },
        { q: 'SPF passes for the ESP\'s domain and DKIM passes for the ESP\'s domain. Your `From:` is your own domain. What is the DMARC result?', options: ['pass', 'fail', 'none', 'temperror'], answer: 1,
          explain: 'Neither pass is aligned with the From domain, so DMARC fails despite two green checks.' },
      ]},
    ],
  },

  {
    id: 'dmarc-policy',
    group: 'DMARC',
    title: 'Policy: none, quarantine, reject',
    blocks: [
      { type: 'p', text: 'The `p=` tag tells receivers what to do with mail that fails DMARC. There are three values and they form a ladder.' },
      { type: 'table', head: ['Policy', 'Receiver does', 'Use it when'],
        rows: [
          ['`p=none`', 'Nothing. Delivers as it would have anyway, but still sends you reports.', 'You are gathering data. This is where every domain starts.'],
          ['`p=quarantine`', 'Files failing mail as spam.', 'Reports show all your legitimate senders authenticate.'],
          ['`p=reject`', 'Refuses failing mail at the SMTP conversation. It never reaches a mailbox.', 'The end state. Quarantine has run clean for weeks.'],
        ]},
      { type: 'callout', kind: 'warn', text: '`p=none` protects nobody. It is a monitoring mode, not a policy. A domain that has sat at `p=none` for three years has DMARC in name only — anyone can still forge it and receivers will still deliver the forgery.' },
      { type: 'h2', text: 'The two tags that soften the ladder' },
      { type: 'ul', items: [
        '`pct=` applies the policy to a random percentage of failing mail. `p=quarantine; pct=10` quarantines one failing message in ten. It is a ramp, and it belongs to the rollout, not the destination.',
        '`sp=` sets a separate policy for subdomains. Without it, subdomains inherit `p`.',
      ]},
      { type: 'callout', kind: 'case', text: 'The record on the real domain reads `v=DMARC1; p=none; sp=none; adkim=r; aspf=r`. It is valid and it produces the reports, but it enforces nothing. With SPF and DKIM now correct, that record is ready to move up the ladder — that is the outstanding piece of work, not a problem with the record itself.' },
      { type: 'h2', text: 'A note on hosting-panel repair tools' },
      { type: 'p', text: 'Shared hosting control panels often ship a "repair" or "auto-configure" button for mail DNS. These tools are useful and they are also unreliable. One on this domain reported `Provide at least one policy argument` against a record that was valid and contained `p=none`.' },
      { type: 'callout', kind: 'tip', text: 'When an automated tool and a direct DNS lookup disagree, **the DNS lookup wins**. Fetch the record yourself, read it, and if it parses correctly then the tool is wrong. Do not edit a working record to satisfy a checker.' },
      { type: 'h2', text: 'See a real policy ladder', tag: 'live' },
      { type: 'p', text: 'Compare a bank, a large platform and a small business. Try `paypal.com`, `github.com`, `linkedin.com`, then a domain you know.' },
      { type: 'dns', domain: 'paypal.com', prefix: '_dmarc', rtype: 'TXT', analyse: 'dmarc', name: 'policy comparison' },
      { type: 'quiz', questions: [
        { q: 'What does `p=none` do to a forged message that fails DMARC?', options: ['Rejects it', 'Quarantines it', 'Nothing — it is delivered as normal', 'Strips the From header'], answer: 2,
          explain: '`p=none` is monitoring only. Its value is the reports it generates, not any protection it provides.' },
        { q: 'A control panel says your valid DMARC record is invalid. What should you do?', options: ['Edit the record until the tool is happy', 'Look the record up in DNS and trust that', 'Delete the record', 'Add a second record'], answer: 1,
          explain: 'The record as published in DNS is the fact. A tool disagreeing with a correctly formed record is a bug in the tool.' },
      ]},
    ],
  },

  {
    id: 'dmarc-reports',
    group: 'DMARC',
    title: 'Reading an aggregate report',
    blocks: [
      { type: 'p', text: 'The `rua=` tag asks receivers to send you a daily **aggregate report**. It arrives as a gzipped XML attachment, one per receiver per day. It is the only place you will ever see the full list of systems sending as your domain.' },
      { type: 'p', text: 'An aggregate report contains **no message content and no recipient addresses**. It is counts, grouped by sending IP and authentication result.' },
      { type: 'record', label: 'one record from an aggregate report, trimmed', text: `<record>
  <row>
    <source_ip>185.201.16.44</source_ip>
    <count>412</count>
    <policy_evaluated>
      <disposition>none</disposition>
      <dkim>pass</dkim>
      <spf>fail</spf>          <!-- not aligned: the ESP owns the envelope -->
    </policy_evaluated>
  </row>
  <identifiers>
    <header_from>averyhillpublishing.com</header_from>
  </identifiers>
  <auth_results>
    <dkim><domain>averyhillpublishing.com</domain><result>pass</result></dkim>
    <spf><domain>sendersrv.com</domain><result>pass</result></spf>
  </auth_results>
</record>` },
      { type: 'h2', text: 'How to read it' },
      { type: 'ul', items: [
        '`auth_results` is the **raw** result. `policy_evaluated` is the result **after alignment** is applied. The pair above shows SPF passing raw but failing aligned — completely normal for ESP mail.',
        '`count` is how many messages that combination covered. Ignore rows with a count of one or two; chase the ones with hundreds.',
        '`source_ip` is where to start any investigation. Look it up and see whose it is.',
        '`disposition` is what the receiver actually did. Under `p=none` it always says `none`, whatever the results were.',
      ]},
      { type: 'h2', text: 'Where to send them' },
      { type: 'p', text: 'Raw XML is unreadable at volume. Three options, in increasing order of effort saved:' },
      { type: 'ul', items: [
        'A **free hosted analyser** — Postmark\'s DMARC Digests, dmarcian\'s free tier, Valimail, URIports. You point `rua=` at an address they give you and read a weekly summary in plain language.',
        'A **dedicated mailbox** on your own domain that you open once a week, unzipping by hand. Workable for one small domain and nothing more.',
        'A **paid platform** — worth it only when you run many domains or must reach `p=reject` on a deadline.',
      ]},
      { type: 'callout', kind: 'warn', text: 'To send reports to an address on a **different** domain, that domain must authorise it with a record at `<yourdomain>._report._dmarc.<theirdomain>`. Hosted analysers handle this for you. If you point `rua=` at a colleague\'s address on another domain and never see a report, this is why.' },
      { type: 'h2', text: 'Find who is publishing a report address', tag: 'live' },
      { type: 'js', name: 'who-reports.js', height: 200, code: `// Which domains actually collect reports, and where do they send them?
const domains = ['averyhillpublishing.com','github.com','paypal.com','bbc.co.uk'];

for (const d of domains) {
  const res = await dns('_dmarc.' + d, 'TXT');
  const rec = res.answers.map(a => a.data).find(x => /^v=DMARC1/i.test(x));
  if (!rec) { console.warn(d.padEnd(26) + 'no DMARC record'); continue; }
  const t = parseDmarc(rec);
  console.log(d.padEnd(26) + 'p=' + (t.p || '?').padEnd(11) + (t.rua ? 'rua -> ' + t.rua : 'NO REPORTS'));
}` },
      { type: 'quiz', questions: [
        { q: 'What does an aggregate report contain?', options: ['Full copies of failing messages', 'Counts grouped by sending IP and result', 'Recipient email addresses', 'Spam scores'], answer: 1,
          explain: 'Aggregate reports are statistical. No content and no recipients — that is what makes receivers willing to send them.' },
        { q: '`auth_results` shows spf=pass but `policy_evaluated` shows spf=fail. Why?', options: ['A parsing error', 'SPF passed but did not align with the From domain', 'The report is corrupt', 'The policy is `none`'], answer: 1,
          explain: '`policy_evaluated` applies alignment. A raw pass for a different domain becomes a fail once DMARC compares it to `From:`.' },
      ]},
    ],
  },

  {
    id: 'dmarc-rollout',
    group: 'DMARC',
    title: 'A safe rollout, week by week',
    blocks: [
      { type: 'p', text: 'Going straight to `p=reject` is how organisations lose invoices, password resets and reply-to-all threads. The rollout below is slow on purpose. Each step is reversible in the time it takes a TTL to expire.' },
      { type: 'h2', text: 'Before you start' },
      { type: 'ul', items: [
        'SPF exists, is a single record, and is under ten lookups.',
        'DKIM signs and verifies for **every** system that sends as the domain. Not most of them — every one.',
        'You have a list of sending systems written down. Website forms, invoicing, CRM, helpdesk, calendar invites, the office printer.',
      ]},
      { type: 'h2', text: 'The ladder' },
      { type: 'table', head: ['Stage', 'Record', 'Wait', 'What you are watching for'],
        rows: [
          ['1. Monitor', '`p=none; rua=mailto:…`', '2–4 weeks', 'Every source in the reports. Identify each IP. Expect surprises.'],
          ['2. Fix', '`p=none`', 'as long as it takes', 'Add authentication for each legitimate source you found. Retire the ones nobody needs.'],
          ['3. Ramp', '`p=quarantine; pct=10`', '1 week', 'Complaints. Nothing should break, because everything now authenticates.'],
          ['4. Quarantine', '`p=quarantine; pct=100`', '2–4 weeks', 'Reports staying clean at full volume.'],
          ['5. Reject', '`p=reject`', 'permanent', 'Nothing. This is the finish line.'],
        ]},
      { type: 'callout', kind: 'tip', text: 'Do not move up a stage in the week before a big send. Move policy in quiet periods, and never on a Friday.' },
      { type: 'h2', text: 'What usually turns up at stage 1' },
      { type: 'ul', items: [
        'A **website contact form** sending as the visitor\'s address, or as `noreply@` from the web host\'s IP.',
        'An **invoicing or e-commerce platform** nobody remembered was configured with the domain.',
        'A **staff member\'s personal mail client** relaying through their broadband provider.',
        'Real **forgery** — usually low volume, from many IPs, aimed at the brand rather than at you.',
        '**Forwarding**, which appears as SPF failures with aligned DKIM passes. That is not a problem; it is the system working.',
      ]},
      { type: 'callout', kind: 'case', text: 'The Avery Hill domain is at stage 1 with reports not yet collected. The right next move is to add a `rua=` address, run it for a month, and only then consider `p=quarantine`. SPF and DKIM are now correct, so the technical groundwork for that is already done.' },
      { type: 'quiz', questions: [
        { q: 'What must be true before moving from `p=none` to `p=quarantine`?', options: ['The TTL is short', 'Every legitimate sending system authenticates and aligns', 'SPF ends in `-all`', 'BIMI is published'], answer: 1,
          explain: 'Quarantine sends unauthenticated mail to spam. Anything you have not yet fixed goes with it.' },
        { q: 'Aggregate reports show SPF failures with aligned DKIM passes from many IPs. What is that?', options: ['An attack', 'Forwarding, working normally', 'A broken SPF record', 'Spam traps'], answer: 1,
          explain: 'Forwarding always breaks SPF and never breaks DKIM. Aligned DKIM passes mean DMARC is fine.' },
      ]},
    ],
  },

  {
    id: 'dmarc-traps',
    group: 'DMARC',
    title: 'Subdomain and record traps',
    blocks: [
      { type: 'p', text: 'Six ways a DMARC record can be published and still not do what you intended.' },
      { type: 'h2', text: '1. `sp=none` under a stricter policy' },
      { type: 'p', text: '`v=DMARC1; p=reject; sp=none` looks strict and protects nothing below the root. Forgers use subdomains precisely because of this. If you do not need a different subdomain policy, **omit `sp` entirely** and let subdomains inherit `p`.' },
      { type: 'h2', text: '2. The record in the wrong place' },
      { type: 'p', text: 'It must be at `_dmarc.<domain>`. A record at the domain root is invisible. A record at `_dmarc.mail.<domain>` governs only `mail.<domain>`.' },
      { type: 'h2', text: '3. Two DMARC records' },
      { type: 'p', text: 'Same rule as SPF: exactly one. Two means neither is used.' },
      { type: 'h2', text: '4. A missing `p=`' },
      { type: 'p', text: 'A record with `v=DMARC1` and no `p=` is invalid and ignored. Some panels drop the tag when you edit through their form.' },
      { type: 'h2', text: '5. `rua=` that never delivers' },
      { type: 'p', text: 'If the report address is on another domain, that domain must publish the authorisation record. If the report mailbox is full, over quota, or rejects large attachments, reports vanish silently. Nobody tells you.' },
      { type: 'h2', text: '6. Subdomains that send but are not covered' },
      { type: 'p', text: 'A subdomain **inherits** the parent policy, but it needs its **own** SPF record and its own DKIM keys. Inheriting a policy without inheriting authentication means the subdomain fails the policy it inherited.' },
      { type: 'callout', kind: 'warn', text: 'A domain that sends no mail at all should still publish a strict DMARC record: `v=DMARC1; p=reject; rua=mailto:…`, with an SPF record of `v=spf1 -all` and an empty DKIM policy. Parked and legacy domains are the easiest brands in the world to forge.' },
      { type: 'h2', text: 'Test a subdomain', tag: 'live' },
      { type: 'p', text: 'Look up `_dmarc` on a subdomain that sends mail. An empty answer is normal — it means the subdomain inherits. What matters is whether that subdomain has SPF and DKIM of its own.' },
      { type: 'dns', domain: 'news.averyhillpublishing.com', prefix: '_dmarc', rtype: 'TXT', analyse: 'dmarc', name: 'subdomain policy' },
      { type: 'js', name: 'parked-domain-check.js', height: 200, code: `// The three records a non-sending domain should publish.
const domain = 'averyhillpublishing.com';   // try a parked domain you own

const spf   = (await dns(domain, 'TXT')).answers.map(a => a.data).find(d => /^v=spf1/i.test(d));
const dmarc = (await dns('_dmarc.' + domain, 'TXT')).answers.map(a => a.data).find(d => /^v=DMARC1/i.test(d));
const dkim  = (await dns('*._domainkey.' + domain, 'TXT')).answers.map(a => a.data)[0];

console.log('SPF   :', spf   || 'MISSING   (want: v=spf1 -all)');
console.log('DMARC :', dmarc || 'MISSING   (want: v=DMARC1; p=reject; rua=...)');
console.log('DKIM  :', dkim  || 'no wildcard policy   (want: v=DKIM1; p=  at *._domainkey)');` },
      { type: 'quiz', questions: [
        { q: 'You publish `p=reject; sp=none`. What is protected?', options: ['Everything', 'Only the root domain — every subdomain is wide open', 'Only subdomains', 'Nothing'], answer: 1,
          explain: '`sp` overrides inheritance for subdomains. Setting it to `none` deliberately exempts them, which is almost never what the author intended.' },
        { q: 'What should a domain that never sends mail publish?', options: ['Nothing', 'SPF `-all`, DMARC `p=reject`, and an empty DKIM policy', 'Only MX records', '`p=none` for monitoring'], answer: 1,
          explain: 'A silent domain is trivially forgeable. Publishing a hard "nothing sends from here" costs nothing and closes the hole.' },
      ]},
    ],
  },
]
