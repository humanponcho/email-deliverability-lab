// Section 3: DKIM — a cryptographic signature that travels with the message.

export const section3 = [
  {
    id: 'dkim-what',
    group: 'DKIM',
    title: 'What DKIM is: signing, not encrypting',
    blocks: [
      { type: 'p', text: '**DKIM** stands for **DomainKeys Identified Mail**. The sending server adds a **digital signature** to each message. The receiver fetches the matching **public key** from your DNS and checks the signature. If it verifies, two things are proven: the message really was sent by something holding your private key, and the signed parts of it have not been altered since.' },
      { type: 'callout', kind: 'warn', text: 'DKIM does **not** encrypt anything. The message is as readable as it ever was. DKIM proves origin and integrity; it does not provide privacy.' },
      { type: 'h2', text: 'How a signature is made and checked' },
      { type: 'steps', items: [
        'Your sending server holds a **private key**. You never publish it and never send it to anyone.',
        'For each message it computes a hash of the body, and a hash of a chosen list of headers.',
        'It signs those hashes with the private key and adds a `DKIM-Signature:` header carrying the result.',
        'The receiver reads `d=` (the signing domain) and `s=` (the selector) out of that header.',
        'It looks up the TXT record at `<selector>._domainkey.<d>` and reads the **public key**.',
        'It recomputes the hashes and verifies the signature against that key. Pass or fail.',
      ]},
      { type: 'record', label: 'a DKIM-Signature header, annotated', text: `DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed;
    d=averyhillpublishing.com;   # the signing domain — DMARC compares this to From:
    s=default;                   # the selector — which key to fetch
    t=1787654061;                # timestamp
    bh=47DEQpj8HBSa+/TImW=;      # hash of the BODY
    h=From:To:Subject:Date;      # which headers were signed
    b=Qk3sLm9xTr2pV8wYc0dEfGh    # the signature itself` },
      { type: 'h2', text: 'The two hashes matter separately' },
      { type: 'ul', items: [
        '`bh=` covers the **body**. If a mailing list appends a footer, or a security appliance rewrites a link, the body changes and `bh=` no longer matches. The signature fails even though your key is perfect.',
        '`h=` lists the **headers** that were signed. Anything not in that list can be changed freely without breaking the signature.',
        '`c=relaxed/relaxed` is the **canonicalisation**: how tolerant the check is of whitespace changes. `relaxed` forgives reformatting; `simple` forgives nothing and breaks more often.',
      ]},
      { type: 'callout', kind: 'tip', text: 'A DKIM failure is not always a key problem. "The signature does not verify" can equally mean "something modified the message in transit". Check whether the mail passed through a list, a gateway, or an antivirus rewriter.' },
      { type: 'h2', text: 'Fetch a real public key', tag: 'live' },
      { type: 'p', text: 'The selector below is `default`, the one cPanel servers use. Change the selector prefix in the code of any topic, or use the generic lookup box and type the full name yourself.' },
      { type: 'dns', domain: 'averyhillpublishing.com', prefix: 'default._domainkey', rtype: 'TXT', analyse: 'dkim', name: 'dkim key check' },
      { type: 'quiz', questions: [
        { q: 'What does a valid DKIM signature prove?', options: ['The message is private', 'The message came from a holder of the private key and was not altered', 'The sending IP is authorised', 'The recipient exists'], answer: 1,
          explain: 'DKIM is origin plus integrity. Privacy would need TLS or message encryption, which are different things.' },
        { q: 'A mailing list adds a footer to your signed message. What happens?', options: ['Nothing', 'The body hash no longer matches and DKIM fails', 'SPF fails instead', 'The signature is regenerated'], answer: 1,
          explain: 'The `bh=` tag is a hash of the body. Any modification to the body invalidates it.' },
      ]},
    ],
  },

  {
    id: 'dkim-selectors',
    group: 'DKIM',
    title: 'Selectors and the _domainkey namespace',
    blocks: [
      { type: 'p', text: 'A **selector** is a short label that names one key. It exists so a single domain can hold **several** keys at once — one per sending system, plus spares during rotation.' },
      { type: 'p', text: 'Every DKIM key lives at a name built to a fixed pattern:' },
      { type: 'record', label: 'the naming rule', text: `<selector>._domainkey.<domain>

# Real examples from one domain running three senders:
default._domainkey.averyhillpublishing.com     # the cPanel mail server
sender._domainkey.averyhillpublishing.com      # Sender.net
cka._domainkey.averyhillpublishing.com         # Kit (ConvertKit), key 1
cka2._domainkey.averyhillpublishing.com        # Kit (ConvertKit), key 2` },
      { type: 'p', text: 'The receiver does not guess the selector. It reads `s=` out of the signature header of the message in front of it, and looks up exactly that name. **A key at a selector nobody signs with is never fetched and never used.**' },
      { type: 'table', head: ['Common selector', 'Who uses it'],
        rows: [
          ['`default`', 'cPanel and WHM servers — Bluehost, HostGator, SiteGround, most shared hosting.'],
          ['`google`', 'Google Workspace.'],
          ['`selector1`, `selector2`', 'Microsoft 365 — always a pair, delegated by CNAME.'],
          ['`k1`, `k2`, `k3`', 'Mailchimp, Mandrill.'],
          ['`s1`, `s2`', 'SendGrid and several resellers.'],
          ['`cka`, `cka2`', 'Kit, formerly ConvertKit.'],
          ['`sender`', 'Sender.net.'],
          ['`pm`, `pm-bounces`', 'Postmark.'],
        ]},
      { type: 'callout', text: 'Multiple selectors are normal and correct. Every sending system should have **its own** selector. The problem is never "too many keys"; it is a key at a selector that does not match what the server actually signs with.' },
      { type: 'h2', text: 'Hunt for selectors on a domain', tag: 'live' },
      { type: 'p', text: 'There is no way to list the selectors on a domain — DNS does not support asking "what names exist under this one". You have to guess, or read `s=` from a real message. This script tries the common ones.' },
      { type: 'js', name: 'find-selectors.js', height: 240, code: `// DNS cannot be enumerated, so probe the well-known selectors.
const domain = 'averyhillpublishing.com';
const guesses = ['default','google','selector1','selector2','k1','k2',
                 's1','s2','sender','cka','cka2','pm','mail','dkim','mandrill'];

for (const s of guesses) {
  const name = s + '._domainkey.' + domain;
  const res = await dns(name, 'TXT');
  const found = res.answers.filter(a => /p=|v=DKIM1/i.test(a.data));
  if (found.length) {
    console.ok(s.padEnd(12) + 'KEY FOUND  (' + found[0].data.slice(0, 60) + '...)');
  } else if (res.answers.length) {
    console.info(s.padEnd(12) + 'CNAME/other: ' + res.answers[0].data);
  }
}
console.log('\\nDone. Anything not listed above returned nothing.');` },
      { type: 'callout', kind: 'tip', text: 'The reliable way to learn a selector is to send yourself a message and read `s=` in the `DKIM-Signature` header. That tells you what the server signs with, which is the only thing that matters.' },
      { type: 'quiz', questions: [
        { q: 'Where does a receiver find the selector to look up?', options: ['In the SPF record', 'In the `s=` tag of the message\'s DKIM-Signature header', 'In the DMARC record', 'It tries common names'], answer: 1,
          explain: 'The signature names its own key. The receiver never guesses.' },
        { q: 'A key exists at `s1._domainkey` but the server signs with `default`. What happens?', options: ['Both keys are tried', 'The `s1` key is simply never fetched', 'DKIM fails', 'DNS returns an error'], answer: 1,
          explain: 'Only the selector named in the signature is looked up. An unused key sits there doing nothing — which is why the next topic\'s failure is so hard to spot.' },
      ]},
    ],
  },

  {
    id: 'dkim-publishing',
    group: 'DKIM',
    title: 'Publishing a key: TXT or CNAME',
    blocks: [
      { type: 'p', text: 'There are two ways to publish a DKIM public key, and providers choose between them for you. Knowing which you are looking at prevents a lot of confusion.' },
      { type: 'h2', text: 'Direct TXT' },
      { type: 'p', text: 'You paste the public key into a TXT record yourself.' },
      { type: 'record', label: 'a direct TXT key', text: `default._domainkey  TXT  "v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA..."` },
      { type: 'ul', items: [
        '**You** own the key. Rotating it is your job and your outage if you forget.',
        'The value is long. Over 255 characters it must be split into multiple quoted strings — most panels do this for you, and receivers rejoin them.',
        'Used by cPanel servers, self-hosted mail, and any provider that generates a key and hands it over.',
      ]},
      { type: 'h2', text: 'CNAME delegation' },
      { type: 'p', text: 'You publish an **alias** pointing at a name the provider controls. The key itself lives in their zone.' },
      { type: 'record', label: 'delegated keys — Kit and Sender.net', text: `cka._domainkey    CNAME  dkim.dm-cfca343b.sg3.convertkit.com
cka2._domainkey   CNAME  dkim2.dm-0965c651.sg3.convertkit.com
ckespa            CNAME  spf.dm-51c9546b.sg3.convertkit.com
sender._domainkey CNAME  dkim.sendersrv.com` },
      { type: 'ul', items: [
        '**They** own the key, so they can rotate it without touching your DNS. That is the main reason providers prefer it.',
        'You publish once and never again.',
        'The record you create is a `CNAME`, not a `TXT`. Panels that assume DKIM means TXT will fight you here.',
        'A `CNAME` cannot coexist with any other record at the same name. That is a DNS rule, not a mail rule.',
      ]},
      { type: 'callout', kind: 'case', text: 'Both patterns appear on `averyhillpublishing.com` at once. Kit and Sender.net delegate by CNAME. Bluehost\'s own mail server uses a direct TXT key at `default._domainkey`. That mix is normal, and it is the reason the setup had four DKIM-related records to keep straight.' },
      { type: 'h2', text: 'The ckespa record' },
      { type: 'p', text: 'Kit\'s `ckespa` CNAME is not a DKIM key. It is a **custom Return-Path**, sometimes called a custom bounce domain. It moves the envelope sender onto your domain so that SPF **aligns** as well as passes. That is why Kit needs no `include:` in your SPF record: the alignment is achieved by delegation instead.' },
      { type: 'h2', text: 'Check a delegated key', tag: 'live' },
      { type: 'p', text: 'Look up a delegated selector with type `CNAME` to see the alias, then with type `TXT` to see the key the alias resolves to. Both work — resolvers follow the CNAME for you.' },
      { type: 'dns', domain: 'averyhillpublishing.com', prefix: 'cka._domainkey', rtype: 'TXT', analyse: 'dkim', name: 'delegated key' },
      { type: 'quiz', questions: [
        { q: 'Why do providers prefer CNAME delegation?', options: ['It is faster to resolve', 'They can rotate the key without asking you to change DNS', 'CNAMEs have shorter TTLs', 'It avoids the 255-character limit'], answer: 1,
          explain: 'Key rotation is the operational reason. A delegated key can be replaced in the provider\'s own zone at any time.' },
        { q: 'What is Kit\'s `ckespa` CNAME for?', options: ['A second DKIM key', 'A custom Return-Path so SPF aligns with your From domain', 'DMARC reporting', 'Click tracking only'], answer: 1,
          explain: 'It moves the envelope sender onto your domain. That produces SPF alignment, which is why no `include:` is required.' },
      ]},
    ],
  },

  {
    id: 'dkim-conflict',
    group: 'DKIM',
    title: 'Two selectors, one signer — the failure that hides',
    blocks: [
      { type: 'p', text: 'This is the failure that cost the most time on the real domain, and it is worth studying because every symptom points somewhere else.' },
      { type: 'h2', text: 'What normally happens' },
      { type: 'p', text: 'A cPanel mail server generates one DKIM key pair. It publishes the public half at `default._domainkey` and signs every outgoing message with `s=default`. The receiver fetches that one key and verifies. Done.' },
      { type: 'h2', text: 'What went wrong' },
      { type: 'p', text: 'Two DKIM selectors existed in the zone at the same time, with **different keys**:' },
      { type: 'record', label: 'the conflicting state', text: `default._domainkey  TXT  "v=DKIM1; k=rsa; p=MIIBIjANBg...AB"   # key A — the server signs with this
s1._domainkey       TXT  "v=DKIM1; k=rsa; p=MIIBIjANBg...CD"   # key B — nothing signs with this` },
      { type: 'p', text: 'The mail server signed with one selector only. The second record was a leftover — from a migration, an earlier host, or an automated repair tool that generated a key without removing the old one.' },
      { type: 'h2', text: 'Why it was hard to find' },
      { type: 'ul', items: [
        'SPF **passed**. DMARC **passed**. Only DKIM failed, so nine of ten dashboard lights were green.',
        'Test tools reported `DKIM signature is not valid` — a message that sounds like a broken key, not like a duplicate.',
        'Looking at `default._domainkey` on its own showed a perfectly valid key. Nothing was wrong with it.',
        'DNS cannot be listed. Nothing in a DNS panel says "you also have a second selector over here"; you have to already suspect it and go looking.',
        'Some checkers probe common selector names and score a domain against **all** the keys they find. A key that nothing signs with then drags the verdict down.',
      ]},
      { type: 'callout', kind: 'case', text: 'The fix was to delete `s1._domainkey` and keep `default._domainkey` — the cPanel-standard selector that matched the server\'s active signing key. It was verified the only way that counts: a real message to a personal Gmail address, then **Show original**, then reading `dkim=pass` in the `Authentication-Results` header.' },
      { type: 'h2', text: 'How to diagnose it yourself' },
      { type: 'steps', items: [
        'Send a real message to an address you control at a large provider. Gmail is ideal because its header display is clear.',
        'Open **Show original** and find the `DKIM-Signature` header. Read the `s=` and `d=` values. That is what your server actually signs with — not what a panel claims.',
        'Look up `<that selector>._domainkey.<that domain>` and confirm a key is published there.',
        'Probe the other common selectors — the script in the selector topic does this — and delete any key that no live signature refers to.',
        'Send another test message and confirm `dkim=pass` in `Authentication-Results`.',
      ]},
      { type: 'callout', kind: 'warn', text: 'Do not delete a selector because it looks unfamiliar. Confirm first that nothing signs with it. Deleting the **active** selector stops DKIM entirely, and with a long TTL you will wait hours to undo it.' },
      { type: 'h2', text: 'Compare two selectors side by side', tag: 'live' },
      { type: 'p', text: 'Run the selector probe again and read the keys. Two different `p=` values under one domain, only one of which is ever signed with, is exactly the state described above.' },
      { type: 'js', name: 'compare-selectors.js', height: 220, code: `const domain = 'averyhillpublishing.com';
const selectors = ['default', 's1', 's2', 'sender', 'cka', 'cka2'];

for (const s of selectors) {
  const res = await dns(s + '._domainkey.' + domain, 'TXT');
  const key = res.answers.map(a => a.data).find(d => /p=/.test(d));
  if (!key) { console.log(s.padEnd(10), '—'); continue; }
  const tags = parseDkim(key);
  const p = tags.p || '';
  console.log(s.padEnd(10),
    'len=' + String(p.length).padEnd(5),
    (p.length < 260 ? '1024-bit?' : '2048-bit?').padEnd(11),
    'fingerprint ' + p.slice(0, 12) + '…');
}
console.info('\\nTwo live selectors with different fingerprints is fine ONLY if two systems sign.');` },
      { type: 'quiz', questions: [
        { q: 'Two selectors hold different keys and the server signs with one. What is the result?', options: ['Both keys are tried and one passes', 'DKIM fails or is reported inconsistently, while SPF and DMARC still pass', 'DNS returns permerror', 'Mail bounces'], answer: 1,
          explain: 'Only the signed selector is fetched by a receiver, but checking tools that probe several selectors report the stale one as a failure. SPF and DMARC are unaffected, which is what makes it hard to spot.' },
        { q: 'What is the only proof that a DKIM fix worked?', options: ['The DNS panel shows the record', 'A checker gives a green tick', '`dkim=pass` in the Authentication-Results of a real received message', 'The TTL expired'], answer: 2,
          explain: 'The receiving server\'s own verdict on a real message is the ground truth. Everything else is a prediction.' },
      ]},
    ],
  },

  {
    id: 'dkim-keys',
    group: 'DKIM',
    title: 'Key length, rotation and revocation',
    blocks: [
      { type: 'p', text: 'A DKIM key is an RSA key pair in almost all deployments. Three operational facts about it matter.' },
      { type: 'h2', text: 'Length' },
      { type: 'ul', items: [
        '**2048-bit** is the current norm. Publish this unless something stops you.',
        '**1024-bit** still verifies everywhere, but several large receivers now discount it. Treat it as legacy.',
        'The published record length gives it away: roughly 216 base64 characters in `p=` for 1024-bit, roughly 392 for 2048-bit.',
        'Some older DNS panels cannot store a 2048-bit key, because the value exceeds 255 characters and the panel does not split it. That is a panel limitation, not a DNS one. It is a reason to move DNS, not a reason to use a weak key.',
      ]},
      { type: 'h2', text: 'Rotation' },
      { type: 'p', text: '**Rotation** means replacing the key pair. It limits the damage if a private key ever leaks. Do it with a new selector, never by overwriting the old key.' },
      { type: 'steps', items: [
        'Generate a new key pair and publish the public half at a **new** selector, for example `k2`.',
        'Wait for the new record to be visible everywhere — at least the old TTL.',
        'Switch the mail server to sign with `k2`.',
        'Leave the old key published for a few days. Messages already in transit were signed with it and still need to verify.',
        'Delete the old selector. Do not leave it behind — see the previous topic.',
      ]},
      { type: 'h2', text: 'Revocation and testing mode' },
      { type: 'table', head: ['Tag', 'Meaning', 'When you want it'],
        rows: [
          ['`p=` empty', '**Revoked.** Every signature made with this key now fails.', 'Only when a private key has leaked and you want signatures repudiated.'],
          ['`t=y`', '**Testing.** Receivers are told to treat a failure as though the message were unsigned.', 'During a first rollout. Remove it once you see passes.'],
          ['`t=s`', 'No subdomain use. The `d=` must match exactly, not a parent.', 'Rare. Leave it off.'],
          ['`k=rsa`', 'Key type. `ed25519` exists and is much shorter, but support is not universal.', 'Leave as `rsa` unless you publish both.'],
        ]},
      { type: 'callout', kind: 'warn', text: '`t=y` left in place after go-live is a silent downgrade. Receivers stop treating your DKIM failures as failures, which also weakens DMARC. Providers sometimes ship it in their generated record — check for it.' },
      { type: 'h2', text: 'Inspect the tags on a live key', tag: 'live' },
      { type: 'dns', domain: 'averyhillpublishing.com', prefix: 'default._domainkey', rtype: 'TXT', analyse: 'dkim', name: 'key tags' },
      { type: 'quiz', questions: [
        { q: 'What does an empty `p=` tag mean?', options: ['The key is being generated', 'The key is revoked and all its signatures fail', 'The record is malformed', 'The key is 1024-bit'], answer: 1,
          explain: 'An empty public key is the defined way to revoke. Publishing it by accident silently breaks every signature.' },
        { q: 'The correct way to rotate a key is…', options: ['Overwrite the key at the same selector', 'Publish at a new selector, switch signing, then remove the old one', 'Delete the old key first', 'Publish both keys at the same selector'], answer: 1,
          explain: 'A new selector lets the old and new keys coexist while messages in flight finish verifying. Overwriting breaks them.' },
      ]},
    ],
  },
]
