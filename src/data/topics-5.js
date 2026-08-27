// Section 5: The rest of the standards — the records people meet after
// SPF, DKIM and DMARC are working.

export const section5 = [
  {
    id: 'bimi',
    group: 'Beyond the big three',
    title: 'BIMI and the verified mark',
    blocks: [
      { type: 'p', text: '**BIMI** stands for **Brand Indicators for Message Identification**. It puts your logo next to your messages in a supporting mailbox. It is the only visible reward for getting authentication right, and it is strictly a reward — it does not improve deliverability by itself.' },
      { type: 'p', text: 'You publish a TXT record naming an SVG logo and, for some providers, a certificate.' },
      { type: 'record', label: 'a BIMI record', text: `default._bimi.example.com  TXT  "v=BIMI1; l=https://example.com/logo.svg; a=https://example.com/vmc.pem"

# l= the logo, SVG Tiny Portable/Secure profile, square, over HTTPS
# a= the certificate. Required by Gmail and Apple. Optional for Yahoo.` },
      { type: 'h2', text: 'What it costs to qualify' },
      { type: 'ul', items: [
        '**DMARC at `p=quarantine` or `p=reject`.** `p=none` does not qualify. This is the real gate.',
        'A logo in **SVG Tiny Portable/Secure** — a restricted SVG profile with no scripts, no external references, and a square viewport.',
        'A **VMC** (Verified Mark Certificate) or **CMC** (Common Mark Certificate) from DigiCert or Entrust. A VMC needs a **registered trademark**. Budget roughly 1,000–1,500 USD per year.',
        'Consistent sending volume and a decent reputation. Providers apply their own additional judgement.',
      ]},
      { type: 'callout', kind: 'warn', text: 'BIMI is a marketing decision, not a deliverability fix. If your mail is going to spam, BIMI will not help — and you cannot qualify anyway, because qualifying requires an enforcing DMARC policy you evidently do not have yet.' },
      { type: 'h2', text: 'Look one up', tag: 'live' },
      { type: 'dns', domain: 'cnn.com', prefix: 'default._bimi', rtype: 'TXT', name: 'bimi record' },
      { type: 'p', text: 'Try large consumer brands. Most small senders publish nothing here, and that is a perfectly reasonable choice.' },
      { type: 'quiz', questions: [
        { q: 'What is the minimum DMARC policy for BIMI?', options: ['`p=none`', '`p=quarantine`', '`p=reject` only', 'DMARC is not required'], answer: 1,
          explain: 'Quarantine or reject. Monitoring-only policies do not qualify, which makes BIMI a natural incentive to finish a DMARC rollout.' },
        { q: 'Does publishing BIMI improve inbox placement?', options: ['Yes, substantially', 'No — it changes how delivered mail is displayed', 'Only on Gmail', 'Only with a VMC'], answer: 1,
          explain: 'BIMI is a display feature. The authentication needed to qualify for it is what helps placement, not BIMI itself.' },
      ]},
    ],
  },

  {
    id: 'arc',
    group: 'Beyond the big three',
    title: 'ARC: repairing forwarded mail',
    blocks: [
      { type: 'p', text: '**ARC** stands for **Authenticated Received Chain**. It solves the problem in the SPF forwarding topic: an intermediary that legitimately handles your message breaks authentication, and the final receiver cannot tell the difference between that and forgery.' },
      { type: 'p', text: 'ARC lets each intermediary record the authentication result **it** saw, and sign that record. The final receiver reads the chain and can decide to trust the earlier verdict.' },
      { type: 'table', head: ['Header', 'What it carries'],
        rows: [
          ['`ARC-Authentication-Results`', 'The SPF, DKIM and DMARC results this hop observed.'],
          ['`ARC-Message-Signature`', 'A DKIM-like signature over the message as this hop received it.'],
          ['`ARC-Seal`', 'A signature over the whole chain so far, including previous seals.'],
        ]},
      { type: 'p', text: 'Each set is numbered with an instance tag, `i=1`, `i=2`, and so on. A receiver can walk back down the chain and see that the message passed DMARC at `i=1`, before the mailing list touched it.' },
      { type: 'h2', text: 'What you have to do about it' },
      { type: 'callout', kind: 'tip', text: 'For almost everyone: **nothing**. ARC is implemented by forwarders and mailbox providers, not by ordinary senders. Google, Microsoft and most mailing list software already do it. You benefit from it without configuring anything.' },
      { type: 'p', text: 'ARC matters to you in two situations. If you **operate** a forwarder or a mailing list, you should seal what you relay. And when you read headers, a valid ARC chain explains why a message with `spf=fail` was still delivered — the receiver trusted an earlier hop.' },
      { type: 'callout', text: 'ARC is trust-based, not cryptographic proof of the original. A receiver only honours a chain from an intermediary it already trusts. A forger can seal anything; nobody will believe them.' },
      { type: 'h2', text: 'Spot ARC in a real message', tag: 'live' },
      { type: 'p', text: 'Paste headers from a message that reached you through a mailing list or a forwarded address. Look for the `ARC-` headers and compare the result in `ARC-Authentication-Results` with the final `Authentication-Results`.' },
      { type: 'headers', name: 'forwarded message', height: 200, sample: `Authentication-Results: mx.google.com;
       dkim=fail header.i=@averyhillpublishing.com;
       spf=fail (google.com: domain of kat@averyhillpublishing.com does not designate 128.232.10.7 as permitted sender) smtp.mailfrom=kat@averyhillpublishing.com;
       dmarc=fail (p=NONE) header.from=averyhillpublishing.com;
       arc=pass (i=1 spf=pass dkim=pass dmarc=pass)
ARC-Authentication-Results: i=1; mx.cam.ac.uk;
       spf=pass smtp.mailfrom=kat@averyhillpublishing.com;
       dkim=pass header.d=averyhillpublishing.com;
       dmarc=pass header.from=averyhillpublishing.com
ARC-Message-Signature: i=1; a=rsa-sha256; d=cam.ac.uk; s=arc; c=relaxed/relaxed; b=Lm2p
ARC-Seal: i=1; a=rsa-sha256; d=cam.ac.uk; s=arc; cv=none; b=9xTr
Return-Path: <kat@averyhillpublishing.com>
From: Kat <kat@averyhillpublishing.com>
To: reader@gmail.com
Subject: Fwd via the old university alias
Message-ID: <20260826161421.4A2E1@averyhillpublishing.com>
Date: Tue, 26 Aug 2026 16:14:21 +0000` },
      { type: 'quiz', questions: [
        { q: 'What problem does ARC address?', options: ['Weak DKIM keys', 'Legitimate intermediaries breaking SPF and DKIM', 'Too many SPF lookups', 'Missing MX records'], answer: 1,
          explain: 'Forwarders and mailing lists break authentication as a side effect of doing their job. ARC preserves the earlier verdict.' },
        { q: 'As an ordinary sender, what must you configure for ARC?', options: ['An ARC key in DNS', 'An `arc=` tag in DMARC', 'Nothing — it is the intermediary\'s job', 'A dedicated IP'], answer: 2,
          explain: 'ARC is applied by forwarding systems. Senders neither publish nor sign anything for it.' },
      ]},
    ],
  },

  {
    id: 'mta-sts',
    group: 'Beyond the big three',
    title: 'MTA-STS, TLS-RPT and DANE',
    blocks: [
      { type: 'p', text: 'SPF, DKIM and DMARC are about **who** sent a message. This group is about whether the connection carrying it was **encrypted** and whether it went to the right server.' },
      { type: 'p', text: 'The problem: SMTP encryption is opportunistic. A sending server offers **STARTTLS**, and if the receiving server declines, the mail is sent in the clear anyway. An attacker in the middle can simply strip the offer.' },
      { type: 'h2', text: 'MTA-STS' },
      { type: 'p', text: '**MTA-STS** (SMTP MTA Strict Transport Security) lets you say: *mail to my domain must use TLS, to these hostnames, or not be delivered at all.* It is published as a DNS record plus a policy file served over HTTPS.' },
      { type: 'record', label: 'the two halves of MTA-STS', text: `# 1. A DNS record that points at a policy and versions it
_mta-sts.example.com  TXT  "v=STSv1; id=20260826120000"

# 2. A policy file at a fixed HTTPS URL:
#    https://mta-sts.example.com/.well-known/mta-sts.txt
version: STSv1
mode: enforce          # testing | enforce | none
mx: mail.example.com
mx: *.example.com
max_age: 604800` },
      { type: 'ul', items: [
        '`mode: testing` reports problems but still delivers. Always start here.',
        '`mode: enforce` refuses delivery when TLS or the certificate does not check out.',
        'Changing the policy means changing the file **and** bumping the `id` in the DNS record. Receivers cache by `id`.',
      ]},
      { type: 'h2', text: 'TLS-RPT' },
      { type: 'p', text: '**TLS-RPT** is the reporting half. It asks senders to tell you when a TLS connection to your mail servers failed. Like DMARC reporting, it is cheap and it is the only way to see the failures.' },
      { type: 'record', label: 'TLS reporting', text: `_smtp._tls.example.com  TXT  "v=TLSRPTv1; rua=mailto:tlsreports@example.com"` },
      { type: 'h2', text: 'DANE' },
      { type: 'p', text: '**DANE** solves the same problem using **DNSSEC** instead of HTTPS, by publishing a `TLSA` record that pins the server certificate. It is stronger, and it requires DNSSEC on your zone. It is common in northern Europe and rare elsewhere. MTA-STS is the pragmatic choice for most people because it needs no DNSSEC.' },
      { type: 'callout', text: 'All three protect **inbound** mail to your domain. They say nothing about your outbound reputation. Treat them as hygiene once the sending side is right, not as a fix for a placement problem.' },
      { type: 'h2', text: 'Check a domain', tag: 'live' },
      { type: 'js', name: 'transport-security.js', height: 210, code: `const domains = ['gmail.com','microsoft.com','averyhillpublishing.com'];

for (const d of domains) {
  const sts = (await dns('_mta-sts.' + d, 'TXT')).answers.map(a => a.data).find(x => /STSv1/i.test(x));
  const rpt = (await dns('_smtp._tls.' + d, 'TXT')).answers.map(a => a.data).find(x => /TLSRPTv1/i.test(x));
  console.log(d);
  console.log('   MTA-STS :', sts || 'not published');
  console.log('   TLS-RPT :', rpt || 'not published');
}` },
      { type: 'quiz', questions: [
        { q: 'What does MTA-STS protect?', options: ['Your outbound reputation', 'Inbound mail from being downgraded to an unencrypted connection', 'DKIM keys', 'The From header'], answer: 1,
          explain: 'It stops an attacker stripping STARTTLS on connections to your mail servers.' },
        { q: 'You change the MTA-STS policy file. What else must change?', options: ['The MX records', 'The `id` in the `_mta-sts` TXT record', 'The DKIM selector', 'Nothing'], answer: 1,
          explain: 'Senders cache the policy by its `id`. Without a new `id` they keep using the cached copy until `max_age` expires.' },
      ]},
    ],
  },

  {
    id: 'ptr-helo',
    group: 'Beyond the big three',
    title: 'Reverse DNS, PTR and HELO',
    blocks: [
      { type: 'p', text: 'Before any of the modern checks run, receivers apply an old and blunt test to the connecting server itself. It rejects a surprising amount of mail.' },
      { type: 'h2', text: 'Reverse DNS' },
      { type: 'p', text: 'A **PTR record** maps an IP address back to a hostname. It is the reverse of an `A` record, and it is published by whoever **owns the IP address** — your host or your ESP, never you.' },
      { type: 'p', text: 'Receivers want **forward-confirmed reverse DNS**, sometimes written FCrDNS:' },
      { type: 'steps', items: [
        'The server connects from `198.51.100.25`.',
        'The receiver looks up the PTR for that IP and gets `mail.example.com`.',
        'The receiver looks up the `A` record for `mail.example.com` and gets `198.51.100.25`.',
        'The two agree, so the connection is forward-confirmed. If either step fails, many receivers refuse the connection outright.',
      ]},
      { type: 'h2', text: 'HELO / EHLO' },
      { type: 'p', text: 'The first thing a sending server says is `EHLO <its own name>`. That name should be a real, resolvable hostname, and it should normally match the PTR. A server introducing itself as `localhost`, as an IP address, or as your domain when it is not your server, is a classic spam signal.' },
      { type: 'callout', kind: 'warn', text: 'On shared hosting you control **none** of this. The PTR belongs to the host and usually names the host, not you. That is expected and it is fine — but it is another reason shared-hosting IP reputation is not yours to manage. See section 6.' },
      { type: 'h2', text: 'When it is your problem' },
      { type: 'ul', items: [
        'You send from your **own server** on a VPS or a cloud instance. Then you must ask the provider to set the PTR, and set the HELO name to match.',
        'Cloud providers block outbound port 25 by default and many will not set a PTR at all. That is deliberate. Sending bulk mail directly from a cloud VM is a losing position.',
        'You use a **dedicated IP** at an ESP. The ESP sets the PTR; ask them to name it under your domain if they offer that.',
      ]},
      { type: 'h2', text: 'Trace it yourself', tag: 'live' },
      { type: 'js', name: 'fcrdns.js', height: 230, code: `// Forward-confirmed reverse DNS, by hand.
// Take an IP from the Received chain of a message you have.
const ip = '185.201.16.44';

const arpa = ip.split('.').reverse().join('.') + '.in-addr.arpa';
const ptr = (await dns(arpa, 'PTR')).answers.map(a => a.data);
console.log('PTR for ' + ip + ':', ptr.length ? ptr.join(', ') : 'NONE — many receivers refuse this');

for (const host of ptr) {
  const fwd = (await dns(host, 'A')).answers.map(a => a.data);
  console.log('   ' + host + ' -> ' + (fwd.join(', ') || 'no A record'));
  if (fwd.includes(ip)) console.ok('   forward-confirmed');
  else console.warn('   NOT forward-confirmed');
}` },
      { type: 'quiz', questions: [
        { q: 'Who publishes the PTR record for a sending IP?', options: ['The domain owner', 'The owner of the IP address block', 'The registrar', 'The recipient'], answer: 1,
          explain: 'Reverse DNS is delegated with the IP block, so it belongs to the host or network operator.' },
        { q: 'What is forward-confirmed reverse DNS?', options: ['SPF passing twice', 'The PTR name resolves back to the same IP', 'DKIM and SPF both aligned', 'A DNSSEC-signed PTR'], answer: 1,
          explain: 'IP to name, then name back to IP, with both agreeing. Receivers use it as a cheap first filter.' },
      ]},
    ],
  },

  {
    id: 'list-unsubscribe',
    group: 'Beyond the big three',
    title: 'List-Unsubscribe and one-click',
    blocks: [
      { type: 'p', text: 'The easiest way to protect a sending reputation is to make unsubscribing trivially easy. A person who cannot find the unsubscribe link presses **Report spam** instead, and a spam complaint costs far more than a lost subscriber.' },
      { type: 'p', text: 'Two headers do the work.' },
      { type: 'record', label: 'the required pair', text: `List-Unsubscribe: <https://sendersrv.com/u/2841/abc>, <mailto:u-2841@sendersrv.com>
List-Unsubscribe-Post: List-Unsubscribe=One-Click` },
      { type: 'ul', items: [
        '`List-Unsubscribe` gives the mailbox provider a machine-readable way to unsubscribe. It may hold an HTTPS URL, a mailto address, or both.',
        '`List-Unsubscribe-Post` marks the HTTPS URL as **one-click**, defined by **RFC 8058**. The provider sends a `POST` request to it and expects the unsubscribe to happen with no further interaction.',
        'This is what puts the **Unsubscribe** link next to the sender name at the top of a Gmail message, instead of buried in the footer.',
      ]},
      { type: 'h2', text: 'The rules that matter' },
      { type: 'ul', items: [
        'The one-click URL must act on a **POST alone**. No confirmation page, no login, no preference centre. A page that asks "are you sure?" fails the requirement.',
        'You must process the request within **two days**. Gmail and Yahoo both state this.',
        'Keep the visible unsubscribe link in the message body as well. The header is for the mail client; the link is for the reader.',
        'A one-to-one message from a person does not need any of this. It is a **bulk mail** requirement.',
      ]},
      { type: 'callout', kind: 'warn', text: 'A mailto-only `List-Unsubscribe` no longer satisfies Gmail and Yahoo for bulk senders. If your platform offers a toggle for one-click unsubscribe, turn it on and then verify it in a real received message.' },
      { type: 'h2', text: 'Verify it on a real message', tag: 'live' },
      { type: 'p', text: 'Send yourself a campaign, open the raw source, and paste it here. The analyser checks for the pair specifically.' },
      { type: 'headers', name: 'unsubscribe check', height: 160, sample: `From: Avery Hill Publishing <kat@averyhillpublishing.com>
To: reader@gmail.com
Subject: New books this autumn
Message-ID: <20260826161421.4A2E1@sendersrv.com>
Date: Tue, 26 Aug 2026 16:14:21 +0000
List-Unsubscribe: <mailto:u-2841@sendersrv.com>
MIME-Version: 1.0
Content-Type: text/html; charset=UTF-8` },
      { type: 'p', text: 'That sample is mailto-only on purpose. Add the HTTPS URL and the `List-Unsubscribe-Post` line, then analyse it again and watch the warning turn into a pass.' },
      { type: 'quiz', questions: [
        { q: 'What must the one-click unsubscribe URL do?', options: ['Show a confirmation page', 'Unsubscribe on a POST with no further interaction', 'Require a login', 'Redirect to a preference centre'], answer: 1,
          explain: 'RFC 8058 defines a single POST that completes the unsubscribe. Any extra step disqualifies it.' },
        { q: 'Why does an easy unsubscribe protect deliverability?', options: ['It reduces bounces', 'It diverts people away from the Report spam button', 'It improves DKIM', 'It shortens the list'], answer: 1,
          explain: 'Complaint rate is one of the strongest reputation signals. Every complaint avoided is worth several unsubscribes.' },
      ]},
    ],
  },

  {
    id: 'bulk-sender-rules',
    group: 'Beyond the big three',
    title: 'The Gmail and Yahoo bulk sender rules',
    blocks: [
      { type: 'p', text: 'In February 2024 Google and Yahoo began enforcing a shared set of requirements on bulk senders. Microsoft followed with similar rules for Outlook.com in 2025. These are not best practice any more — they are entry conditions.' },
      { type: 'p', text: 'A **bulk sender** is defined by volume to that provider: roughly **5,000 messages a day** to Gmail addresses. The threshold is per provider, and once you cross it, it applies permanently.' },
      { type: 'h2', text: 'What every sender must do' },
      { type: 'table', head: ['Requirement', 'Detail'],
        rows: [
          ['**SPF or DKIM**', 'At least one, published and passing.'],
          ['**Valid forward and reverse DNS**', 'The sending IP must have a PTR that forward-confirms.'],
          ['**A real `Message-ID`**', 'Missing or malformed is treated as a spam signal.'],
          ['**Correct formatting**', 'RFC 5322 compliant headers. No spoofed Gmail `From:` addresses.'],
          ['**No impersonation**', 'Do not send as `@gmail.com` from your own infrastructure.'],
        ]},
      { type: 'h2', text: 'What bulk senders must additionally do' },
      { type: 'table', head: ['Requirement', 'Detail'],
        rows: [
          ['**SPF and DKIM, both**', 'Not one or the other.'],
          ['**DMARC published**', '`p=none` is sufficient to meet the letter of the rule.'],
          ['**Alignment**', 'The `From:` domain must align with SPF **or** DKIM. This is the requirement most senders fail.'],
          ['**One-click unsubscribe**', 'RFC 8058, processed within two days.'],
          ['**Spam rate under 0.3%**', 'Measured in Google Postmaster Tools. Stay below **0.1%** in practice.'],
        ]},
      { type: 'callout', kind: 'warn', text: 'The 0.3% figure is a **ceiling**, not a target. Google\'s own guidance is to stay under 0.1%. At 0.3% you are already being throttled; you simply have not been told.' },
      { type: 'h2', text: 'Google Postmaster Tools' },
      { type: 'p', text: 'Google Postmaster Tools is free and it is the only place you can see your own spam rate at Gmail. You verify the domain with a DNS TXT record, then wait — data appears once you send enough volume to Gmail for the numbers to be non-identifying.' },
      { type: 'ul', items: [
        '**Spam rate** — user-reported complaints as a share of mail that reached the inbox.',
        '**Domain and IP reputation** — bucketed as high, medium, low or bad.',
        '**Authentication** — the share of your mail passing SPF, DKIM and DMARC. A quick way to catch a broken selector.',
        '**Delivery errors** and encryption rates.',
      ]},
      { type: 'callout', kind: 'tip', text: 'Set up Postmaster Tools before you need it. The data is not retrospective. A domain enrolled today shows nothing about last month\'s campaign.' },
      { type: 'h2', text: 'Run the checklist against a domain', tag: 'live' },
      { type: 'js', name: 'bulk-sender-check.js', height: 240, code: `const domain = 'averyhillpublishing.com';
const row = (label, pass, detail) =>
  (pass ? console.ok : console.error)(label.padEnd(22) + (detail || ''));

const txt   = (await dns(domain, 'TXT')).answers.map(a => a.data);
const spf   = txt.find(d => /^v=spf1/i.test(d));
const dm    = (await dns('_dmarc.' + domain, 'TXT')).answers.map(a => a.data).find(d => /^v=DMARC1/i.test(d));
const mx    = (await dns(domain, 'MX')).answers.length;

row('SPF published', !!spf, spf || 'missing');
row('DMARC published', !!dm, dm || 'missing');
row('MX present', mx > 0, mx + ' host(s)');

console.info('\\nDKIM and alignment cannot be checked from DNS alone —');
console.info('send a real message and read Authentication-Results.');` },
      { type: 'quiz', questions: [
        { q: 'What is the Gmail spam-rate ceiling for bulk senders?', options: ['0.01%', '0.1%', '0.3%', '1%'], answer: 2,
          explain: '0.3% is the stated maximum. Google advises staying below 0.1%, because 0.3% is where enforcement begins rather than where problems begin.' },
        { q: 'Which requirement do bulk senders most often fail?', options: ['Publishing SPF', 'Having an MX record', 'DMARC alignment of the From domain', 'Adding a Message-ID'], answer: 2,
          explain: 'Publishing records is easy. Getting the ESP to sign as your domain, so DKIM aligns with `From:`, is the step that gets missed.' },
      ]},
    ],
  },
]
