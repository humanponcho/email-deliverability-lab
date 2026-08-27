// Section 8: Provider setup — the concrete records, from the real handover.

export const section8 = [
  {
    id: 'cpanel-mail',
    group: 'Provider setup',
    title: 'cPanel and shared hosting mail',
    blocks: [
      { type: 'p', text: '**cPanel** is the control panel most shared web hosts run — Bluehost, HostGator, SiteGround and many others. It bundles a mail server, so a domain hosted there can have working mailboxes with no extra service. That convenience is also where the confusion starts.' },
      { type: 'h2', text: 'What cPanel publishes for you' },
      { type: 'table', head: ['Record', 'Typical value', 'Note'],
        rows: [
          ['SPF', '`v=spf1 a mx include:websitewelcome.com ~all`', 'The include names the host\'s outbound servers. Bluehost and HostGator share `websitewelcome.com`.'],
          ['DKIM', 'A TXT key at `default._domainkey`', '`default` is the cPanel standard selector. The key is generated on the server.'],
          ['MX', 'Pointing at `mail.<yourdomain>`', 'Only if you use cPanel for inbound mail.'],
        ]},
      { type: 'callout', kind: 'tip', text: 'Learn your host\'s SPF include. Bluehost and HostGator use `include:websitewelcome.com`. SiteGround uses `include:_spf.mailspamprotection.com`. Getting it wrong means the host\'s own mail fails SPF while everything looks configured.' },
      { type: 'h2', text: 'The three things that go wrong' },
      { type: 'ul', items: [
        '**The DKIM selector drifts.** cPanel regenerates keys during migrations and "repair" operations. If an old selector is left behind you get the conflict described in section 3.',
        '**The panel edits DNS only if the host runs your DNS.** If your nameservers point elsewhere, cPanel\'s buttons change nothing, and the panel may not say so clearly.',
        '**Automated repair tools report false failures.** They are useful for generating a key and unreliable as a verdict. Always confirm against a real DNS lookup.',
      ]},
      { type: 'callout', kind: 'case', text: 'On this domain the mail server signed with `default`, but a second selector `s1._domainkey` also existed with a different key. Support removed `s1` and kept `default`. A Bluehost repair tool separately reported the valid DMARC record as invalid — a bug in the tool, not a DNS problem, and correctly left alone.' },
      { type: 'h2', text: 'When DNS editing runs through support' },
      { type: 'p', text: 'Some hosts restrict DNS editing for certain record types, or route it through a support chat. That turns a thirty-second change into a session, and combined with long TTLs each attempt costs hours.' },
      { type: 'steps', items: [
        'Write the exact record down before you open the chat: name, type, value, TTL. Ambiguity costs another session.',
        'Ask for the TTL to be lowered first if you expect to iterate.',
        'Verify with your own lookup afterwards. Do not take "it is done" as confirmation.',
        'Keep a note of what was changed and when, so the next person has a history.',
      ]},
      { type: 'h2', text: 'Check a cPanel domain\'s mail records', tag: 'live' },
      { type: 'dns', domain: 'averyhillpublishing.com', prefix: 'default._domainkey', rtype: 'TXT', analyse: 'dkim', name: 'cpanel default selector' },
      { type: 'quiz', questions: [
        { q: 'What selector do cPanel servers use by default?', options: ['`cpanel`', '`default`', '`s1`', '`mail`'], answer: 1,
          explain: '`default._domainkey` is the cPanel standard. A second selector alongside it is usually a leftover.' },
        { q: 'A host\'s repair tool says your valid record is invalid. What is the correct response?', options: ['Rewrite the record', 'Verify with a DNS lookup and leave a correct record alone', 'Delete and recreate it', 'Escalate to the registrar'], answer: 1,
          explain: 'DNS is the source of truth. A tool contradicting a well-formed record is a bug in the tool.' },
      ]},
    ],
  },

  {
    id: 'kit-setup',
    group: 'Provider setup',
    title: 'Kit (ConvertKit): CNAME delegation end to end',
    blocks: [
      { type: 'p', text: 'Kit — formerly ConvertKit — authenticates entirely through **CNAME delegation**. You publish three aliases and Kit owns everything behind them. Notably, **you add nothing to your SPF record.**' },
      { type: 'record', label: 'the three records', text: `# 1. Custom Return-Path — moves the envelope sender onto your domain,
#    which is what makes SPF ALIGN as well as pass.
ckespa            CNAME  spf.dm-51c9546b.sg3.convertkit.com

# 2 and 3. DKIM keys, two of them, so Kit can rotate without touching your DNS.
cka._domainkey    CNAME  dkim.dm-cfca343b.sg3.convertkit.com
cka2._domainkey   CNAME  dkim2.dm-0965c651.sg3.convertkit.com` },
      { type: 'callout', kind: 'warn', text: 'The hostnames contain an account-specific identifier — the `dm-51c9546b` part. **Copy them from your own Kit dashboard.** The values above belong to one account and will not work for another.' },
      { type: 'h2', text: 'Why no SPF include' },
      { type: 'p', text: 'Because `ckespa` moves the **envelope sender** onto a subdomain of yours. SPF is then evaluated against the record in Kit\'s zone, reached through your CNAME, and the envelope domain is already yours — so alignment comes for free. Adding an `include:` for Kit would spend one of your ten lookups for nothing.' },
      { type: 'h2', text: 'Getting it right' },
      { type: 'steps', items: [
        'Take the values from Kit\'s own settings page. Never from a blog post or another account.',
        'Create them as **CNAME** records. If your panel offers only TXT for a name containing `_domainkey`, you are in the wrong record-type menu.',
        'Enter the host as `cka._domainkey`, not the full name, if the panel appends your domain. Check the saved record.',
        'Wait for the TTL. Kit\'s dashboard verifies the records itself and will keep saying "not found" until they resolve.',
        'Send a test campaign to yourself and confirm `d=yourdomain.com` in the `DKIM-Signature`, not `d=convertkit.com`.',
      ]},
      { type: 'callout', kind: 'warn', text: 'A `CNAME` cannot coexist with any other record at the same name. If something else already exists at `cka._domainkey`, the CNAME will be rejected or will silently not work. Remove the other record first.' },
      { type: 'h2', text: 'Verify the delegation', tag: 'live' },
      { type: 'p', text: 'Look the alias up with type `CNAME` to see the delegation, then with type `TXT` to see the key it resolves to. A resolver follows the alias for you.' },
      { type: 'dns', domain: 'averyhillpublishing.com', prefix: 'cka._domainkey', rtype: 'CNAME', name: 'kit delegation' },
      { type: 'js', name: 'kit-check.js', height: 220, code: `const domain = 'averyhillpublishing.com';
const names = ['ckespa', 'cka._domainkey', 'cka2._domainkey'];

for (const n of names) {
  const full = n + '.' + domain;
  const cn = (await dns(full, 'CNAME')).answers.map(a => a.data);
  const tx = (await dns(full, 'TXT')).answers.map(a => a.data);
  console.info(full);
  console.log('   CNAME ->', cn.join(', ') || 'none');
  console.log('   resolves to a record:', tx.length ? tx[0].slice(0, 70) + '…' : 'nothing');
}` },
      { type: 'quiz', questions: [
        { q: 'Why does Kit need no SPF include?', options: ['Kit does not use SPF', 'The `ckespa` CNAME puts the envelope sender on your own domain', 'SPF is optional with DKIM', 'Kit signs with your key'], answer: 1,
          explain: 'A custom Return-Path on your domain gives both a pass and alignment without spending one of your ten lookups.' },
        { q: 'Kit\'s dashboard still says the records are not found an hour after you added them. Most likely cause?', options: ['The keys are wrong', 'DNS caching — the old TTL has not expired', 'Kit is down', 'You need an SPF include'], answer: 1,
          explain: 'A new record is not visible until resolvers stop serving the cached absence. Lowering TTLs in advance avoids the wait.' },
      ]},
    ],
  },

  {
    id: 'sender-setup',
    group: 'Provider setup',
    title: 'Sender.net: an SPF include plus a DKIM CNAME',
    blocks: [
      { type: 'p', text: 'Sender.net uses the other common pattern: it sends from its own envelope domain, so it needs a place in **your** SPF record, and it delegates one DKIM key by CNAME.' },
      { type: 'record', label: 'the two changes', text: `# 1. Add ONE mechanism to your EXISTING SPF record. Do not publish a new record.
v=spf1 a mx include:websitewelcome.com include:sendersrv.com ~all
#                                      ^^^^^^^^^^^^^^^^^^^^^^ the only addition

# 2. One DKIM key, delegated.
sender._domainkey  CNAME  dkim.sendersrv.com` },
      { type: 'callout', kind: 'case', text: 'This is the merge from section 2, in its real form. The domain already needed `include:websitewelcome.com` for Bluehost mail. Sender.net\'s onboarding asked for a record containing `include:sendersrv.com`. Publishing both as separate records would have been a permerror; merging them into one line produced a record that passed every test.' },
      { type: 'h2', text: 'The cost of an include' },
      { type: 'p', text: 'Every `include:` spends at least one of your ten DNS lookups, plus whatever is inside it. Before adding one, run the recursive count from section 2 and see how much room you have. If you are close to ten, move that sender to a subdomain instead.' },
      { type: 'dns', domain: 'averyhillpublishing.com', analyse: 'spf-count', name: 'budget after adding an include' },
      { type: 'h2', text: 'Verify Sender.net end to end' },
      { type: 'steps', items: [
        'Confirm one SPF record, containing `include:sendersrv.com`.',
        'Confirm `sender._domainkey` resolves through the CNAME to a DKIM key.',
        'Send a real campaign to an address you control.',
        'Open the raw source and confirm the `DKIM-Signature` carries `d=yourdomain.com` and `s=sender`.',
        'Confirm `dmarc=pass` in `Authentication-Results`, with alignment carried by DKIM.',
      ]},
      { type: 'dns', domain: 'averyhillpublishing.com', prefix: 'sender._domainkey', rtype: 'TXT', analyse: 'dkim', name: 'sender.net dkim' },
      { type: 'callout', kind: 'tip', text: 'Sender.net also offers a custom Return-Path. If you enable it, the `include:` becomes unnecessary and you get your lookup back. Check the provider\'s current documentation — this is exactly the kind of option that changes.' },
      { type: 'quiz', questions: [
        { q: 'You already have an SPF record and a new provider gives you one. What do you do?', options: ['Publish theirs as a second record', 'Merge their include into yours, before `all`', 'Replace yours with theirs', 'Publish theirs on a subdomain'], answer: 1,
          explain: 'One record per domain. Their example is a template; the only part you need is the mechanism.' },
        { q: 'What proves Sender.net is signing as your domain?', options: ['The dashboard shows a green tick', 'The CNAME resolves', '`d=yourdomain.com` in a real message\'s DKIM-Signature', 'SPF passes'], answer: 2,
          explain: 'The signing domain in a delivered message is the only evidence that alignment will hold.' },
      ]},
    ],
  },

  {
    id: 'two-providers',
    group: 'Provider setup',
    title: 'Two providers on one domain',
    blocks: [
      { type: 'p', text: 'Running several sending systems on one domain is normal and supported. It works because each mechanism was designed for it — as long as you respect which parts are singular and which are plural.' },
      { type: 'table', head: ['Component', 'How many per domain', 'Consequence'],
        rows: [
          ['**SPF record**', '**Exactly one.**', 'Every provider that needs SPF is added as a mechanism inside that one record.'],
          ['**DKIM selectors**', '**As many as you like.**', 'Each provider gets its own selector and never touches another\'s.'],
          ['**DMARC record**', '**Exactly one**, at `_dmarc`.', 'One policy governs mail from every provider.'],
          ['**Custom Return-Path**', 'One per provider, on distinct names.', 'Each provider gets its own subdomain alias.'],
          ['**MX records**', 'One set, for inbound.', 'Unaffected by outbound providers.'],
        ]},
      { type: 'h2', text: 'The complete picture for the case domain' },
      { type: 'record', label: 'every mail record on one domain', text: `# ---- SPF: ONE record, all senders merged ----
averyhillpublishing.com   TXT    "v=spf1 a mx include:websitewelcome.com include:sendersrv.com ~all"

# ---- DKIM: one selector per sender, no conflicts ----
default._domainkey        TXT    "v=DKIM1; k=rsa; p=..."          # Bluehost cPanel mail
sender._domainkey         CNAME  dkim.sendersrv.com               # Sender.net
cka._domainkey            CNAME  dkim.dm-cfca343b.sg3.convertkit.com    # Kit key 1
cka2._domainkey           CNAME  dkim2.dm-0965c651.sg3.convertkit.com   # Kit key 2

# ---- Kit's custom Return-Path ----
ckespa                    CNAME  spf.dm-51c9546b.sg3.convertkit.com

# ---- DMARC: ONE record, governing all of the above ----
_dmarc                    TXT    "v=DMARC1; p=none; sp=none; adkim=r; aspf=r"

# ---- Inbound ----
averyhillpublishing.com   MX     0  mail.averyhillpublishing.com` },
      { type: 'p', text: 'Read that list against the rules. One SPF record with two includes. Four DKIM selectors, each belonging to exactly one signer. One DMARC record. Nothing duplicated, nothing orphaned.' },
      { type: 'callout', kind: 'warn', text: 'The failure mode is an **orphan**: a selector left behind by a provider you no longer use, or a second SPF record from an onboarding wizard. Neither breaks anything visibly. Both cost you later. Every time you remove a provider, remove its records in the same session.' },
      { type: 'h2', text: 'A removal checklist' },
      { type: 'steps', items: [
        'Remove the provider\'s `include:` from the SPF record. Leave the rest of the record intact.',
        'Delete their DKIM selector or selectors.',
        'Delete any custom Return-Path or tracking CNAME they asked for.',
        'Look up the domain\'s TXT records and confirm nothing of theirs remains.',
        'Re-run the SPF lookup count — you have just got a lookup back.',
      ]},
      { type: 'h2', text: 'Audit every mail record at once', tag: 'live' },
      { type: 'js', name: 'full-audit.js', height: 260, code: `const domain = 'averyhillpublishing.com';

const txt = (await dns(domain, 'TXT')).answers.map(a => a.data);
const spfs = txt.filter(d => /^v=spf1/i.test(d));
console.log('SPF records:', spfs.length, spfs.length === 1 ? '' : '<- must be exactly 1');
spfs.forEach(s => console.log('   ' + s));

const dm = (await dns('_dmarc.' + domain, 'TXT')).answers.map(a => a.data).filter(d => /^v=DMARC1/i.test(d));
console.log('\\nDMARC records:', dm.length, dm.length === 1 ? '' : '<- must be exactly 1');
dm.forEach(s => console.log('   ' + s));

console.log('\\nDKIM selectors found:');
for (const s of ['default','s1','s2','sender','cka','cka2','k1','k2','google','selector1','selector2']) {
  const r = await dns(s + '._domainkey.' + domain, 'TXT');
  if (r.answers.length) console.ok('   ' + s.padEnd(12) + r.answers[0].data.slice(0, 50) + '…');
}

const mx = (await dns(domain, 'MX')).answers.map(a => a.data);
console.log('\\nMX:', mx.join(' | ') || 'none');` },
      { type: 'quiz', questions: [
        { q: 'You add a third mailing list provider. How many SPF records should the domain then have?', options: ['Three', 'Two', 'One', 'One per subdomain'], answer: 2,
          explain: 'Always exactly one. Providers are added as mechanisms inside it.' },
        { q: 'What is the danger of a leftover DKIM selector?', options: ['It costs an SPF lookup', 'Checkers report it as a failing key and it can mask a real problem', 'It breaks MX routing', 'It invalidates DMARC'], answer: 1,
          explain: 'Receivers only fetch the signed selector, but tools that probe several selectors score the orphan against you — which is exactly the confusion in the case study.' },
      ]},
    ],
  },

  {
    id: 'cloudflare-dns',
    group: 'Provider setup',
    title: 'Should DNS move to Cloudflare?',
    blocks: [
      { type: 'p', text: 'A recurring frustration in the real handover was the DNS panel itself: slow propagation, and edits that had to go through a support chat. That is a tooling problem with a clean solution, and it is worth separating carefully from everything else.' },
      { type: 'h2', text: 'What moving DNS actually changes' },
      { type: 'p', text: 'You change your domain\'s **nameservers** at the registrar to point at a different DNS provider. That provider then answers all queries for your domain. Nothing else moves.' },
      { type: 'table', head: ['Stays exactly where it is', 'Moves'],
        rows: [
          ['Your website and its hosting.', 'Which servers answer DNS questions about your domain.'],
          ['Your mailboxes and mail server.', 'Where you edit records.'],
          ['Your email addresses.', ''],
          ['Your ESP accounts and their keys.', ''],
        ]},
      { type: 'callout', kind: 'tip', text: 'This is the point people find hardest to believe. Moving DNS is **not** moving your website and **not** moving your email. It changes the phone book, not the buildings.' },
      { type: 'h2', text: 'What you gain' },
      { type: 'ul', items: [
        '**Instant edits.** Changes take effect in seconds at Cloudflare\'s edge, subject only to the TTL you set.',
        '**TTL control.** Set 60 seconds while iterating, raise it when finished. Many hosting panels do not expose TTL at all.',
        '**Every record type**, including long TXT values that some panels truncate, and CNAMEs where panels insist on TXT.',
        '**An API and audit history**, so records can be scripted and changes traced.',
        '**A free tier** that covers all of the above.',
      ]},
      { type: 'h2', text: 'What to be careful about' },
      { type: 'ul', items: [
        '**Copy every existing record first.** Export or screenshot the full zone. A record you forget disappears the moment the nameservers change.',
        '**Mail records must be DNS-only.** In Cloudflare terms, the orange cloud must be **off** for `mail.`, MX targets and anything mail-related. Proxying breaks mail.',
        '**MX records must be exact.** A wrong MX stops inbound mail immediately.',
        '**Lower TTLs before the switch**, and do it on a quiet day.',
        '**Your host may stop supporting DNS questions** once you move away. That is usually a feature.',
      ]},
      { type: 'h2', text: 'A safe migration' },
      { type: 'steps', items: [
        'Export the current zone, or list every record by hand: A, AAAA, MX, TXT, CNAME, SRV, CAA.',
        'Create the zone at the new provider and enter every record. Most importers do this automatically — check the result against your list, especially TXT records, which importers often truncate.',
        'Verify each record by querying the **new** nameservers directly, before switching.',
        'Change the nameservers at the registrar.',
        'Watch for 24–48 hours. Confirm the website loads, mail arrives, and SPF, DKIM and DMARC all still resolve.',
        'Send a test message and read `Authentication-Results` one more time.',
      ]},
      { type: 'h2', text: 'Where the DNS is answered from', tag: 'live' },
      { type: 'p', text: 'The `NS` records tell you which provider answers for a domain today. Look up your own and see who is really in charge.' },
      { type: 'dns', domain: 'averyhillpublishing.com', rtype: 'NS', name: 'who runs this zone?' },
      { type: 'quiz', questions: [
        { q: 'Moving DNS to Cloudflare moves what?', options: ['Your website and email', 'Only which servers answer DNS queries', 'Your domain registration', 'Your mailboxes'], answer: 1,
          explain: 'Nameservers answer questions about where things are. The things themselves do not move.' },
        { q: 'What is the single most important preparation step?', options: ['Lowering the TTL', 'Copying every existing record before switching', 'Buying a paid plan', 'Disabling DNSSEC'], answer: 1,
          explain: 'Anything not recreated at the new provider simply stops existing when the nameservers change. A missed MX record stops inbound mail instantly.' },
      ]},
    ],
  },
]
