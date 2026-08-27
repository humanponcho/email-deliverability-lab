// Section 1: Foundations — how mail moves, and what DNS has to do with it.
//
// Nothing later in this lab makes sense without these six. SPF, DKIM and DMARC
// are all records published in DNS about a message that travels over SMTP, so
// both of those have to be concrete first.

export const section1 = [
  {
    id: 'what-is-deliverability',
    group: 'Foundations',
    title: 'What deliverability actually means',
    blocks: [
      { type: 'p', text: '**Deliverability** is the share of your mail that reaches the **inbox**. It is not the same as **delivery**. Delivery only asks whether the receiving server accepted the message. A message can be delivered and still land in the spam folder, or be filed away and never seen.' },
      { type: 'p', text: 'Three different numbers get confused with each other. Keep them apart.' },
      { type: 'table', head: ['Number', 'What it counts', 'Who reports it'],
        rows: [
          ['**Delivery rate**', 'Messages the receiving server accepted, divided by messages you sent.', 'Your sending platform.'],
          ['**Inbox placement**', 'Accepted messages that landed in the inbox rather than spam.', 'Seed tests and panel data. Your platform cannot see this.'],
          ['**Deliverability**', 'The whole outcome: accepted, placed in the inbox, and seen.', 'Nobody, exactly. You infer it.'],
        ]},
      { type: 'callout', kind: 'warn', text: 'A 99.5% delivery rate tells you almost nothing. Spam folders count as delivered. Your platform reports the number it can measure, not the number you care about.' },
      { type: 'h2', text: 'What a receiver is deciding' },
      { type: 'p', text: 'When a mail server receives a message it answers three questions in order.' },
      { type: 'steps', items: [
        '**Who sent this?** Authentication. Can the claimed sender be verified with cryptography and DNS? That is SPF, DKIM and DMARC.',
        '**Do we trust them?** Reputation. What has this domain and this IP address done recently — complaints, bounces, spam-trap hits, engagement?',
        '**Is the message itself suspicious?** Content. Links, attachments, formatting, and how similar it is to known spam.',
      ]},
      { type: 'p', text: 'Authentication is the only one of the three you control completely, and it is the only one that is a hard gate. Fail it and reputation never gets a chance to help you. That is why this lab starts there.' },
      { type: 'callout', kind: 'tip', text: 'Order of work: **authenticate first, then build reputation, then tune content.** Tuning subject lines while DKIM is broken is wasted effort.' },
      { type: 'quiz', questions: [
        { q: 'Your platform reports a 99.8% delivery rate but opens have collapsed. What has most likely happened?', options: ['The mail is bouncing', 'The mail is being accepted and filed as spam', 'DNS has stopped resolving', 'The list has been deleted'], answer: 1,
          explain: 'Delivery counts acceptance. A receiver that accepts a message and files it in spam still reports a successful delivery.' },
        { q: 'Which of the three receiver questions do you control outright?', options: ['Reputation', 'Content', 'Authentication', 'None of them'], answer: 2,
          explain: 'Authentication is published by you in DNS and applied by you at the sending server. Reputation is earned over time and content is judged by a filter you do not own.' },
      ]},
    ],
  },

  {
    id: 'smtp-envelope',
    group: 'Foundations',
    title: 'The envelope and the header',
    blocks: [
      { type: 'p', text: '**SMTP** (Simple Mail Transfer Protocol) is the language two mail servers speak to hand a message over. It is old, and its design explains almost every problem in this lab: **SMTP has no built-in way to prove who you are.** Anyone can claim to be anyone. SPF, DKIM and DMARC are all bolted on afterwards to fix that.' },
      { type: 'p', text: 'A message carries **two** sender addresses, and they do not have to match.' },
      { type: 'table', head: ['Name', 'Where it lives', 'Who sees it', 'What checks it'],
        rows: [
          ['**Envelope sender**, also called `MAIL FROM`, **bounce address**, or **Return-Path**', 'The SMTP conversation, before the message text', 'Nobody. It is stripped into a `Return-Path:` header on arrival.', '**SPF**'],
          ['**Header From**, the `From:` line', 'Inside the message, with the subject and date', 'The reader. This is the name in their inbox.', '**DMARC** anchors to this'],
        ]},
      { type: 'p', text: 'Think of a paper letter. The **envelope** carries the return address the postal service uses if delivery fails. The **letterhead** inside carries the name the reader sees. SMTP works the same way, and the two can disagree without anything being wrong.' },
      { type: 'record', label: 'an SMTP conversation, abridged', text: `# The envelope — the receiving server sees this first
MAIL FROM:<bounces-2841@sendersrv.com>      # <- SPF checks THIS domain
RCPT TO:<reader@gmail.com>
DATA

# The header — the reader sees this
From: Avery Hill Publishing <kat@averyhillpublishing.com>   # <- DMARC anchors HERE
To: reader@gmail.com
Subject: New books this autumn

Hello ...` },
      { type: 'callout', text: 'This gap is why sending through a mailing list provider is not simply a matter of adding one DNS record. The provider owns the envelope, you own the letterhead, and DMARC only cares about the letterhead.' },
      { type: 'h2', text: 'The moving parts, named' },
      { type: 'table', head: ['Term', 'What it is'],
        rows: [
          ['**MUA** — Mail User Agent', 'The mail app a person uses. Gmail in a browser, Apple Mail, Outlook.'],
          ['**MSA** — Mail Submission Agent', 'The server your app logs in to when it sends. Port 587.'],
          ['**MTA** — Mail Transfer Agent', 'A server that relays mail between domains. Port 25.'],
          ['**MDA** — Mail Delivery Agent', 'The last step, which files the message into a mailbox.'],
          ['**ESP** — Email Service Provider', 'A bulk sending platform. Kit, Sender.net, Mailchimp, Postmark.'],
        ]},
      { type: 'quiz', questions: [
        { q: 'A receiver runs an SPF check. Which address does it check?', options: ['The `From:` header', 'The envelope sender (`MAIL FROM`)', 'The `Reply-To:` header', 'The `To:` header'], answer: 1,
          explain: 'SPF authorises servers to use a domain in the SMTP envelope. It never looks at the visible `From:` header on its own.' },
        { q: 'Why can the envelope sender and the `From:` header legitimately differ?', options: ['They cannot; that is always forgery', 'Bounces and display serve different purposes, so they use different addresses', 'Only spam filters change them', 'SMTP requires them to differ'], answer: 1,
          explain: 'The envelope address routes failure notices back to the sending system. The header address identifies the sender to the reader. Every mailing list provider relies on the difference.' },
      ]},
    ],
  },

  {
    id: 'dns-basics',
    group: 'Foundations',
    title: 'DNS in ten minutes',
    blocks: [
      { type: 'p', text: '**DNS** (Domain Name System) is a public, distributed directory. You publish facts about your domain in it, and any computer in the world can read them. Every authentication method in this lab is a fact you publish in DNS.' },
      { type: 'p', text: 'The facts are called **records**. A record has a **name**, a **type**, a **value**, and a **TTL**.' },
      { type: 'table', head: ['Type', 'Answers the question', 'Used in this lab for'],
        rows: [
          ['`A` / `AAAA`', 'Which IP address is this name?', 'Locating a server. `AAAA` is the IPv6 form.'],
          ['`MX`', 'Which servers receive mail for this domain?', 'Inbound mail routing.'],
          ['`TXT`', 'Free text about this name.', '**SPF, DKIM keys, DMARC policy, MTA-STS, BIMI.**'],
          ['`CNAME`', 'This name is an alias for that name.', '**Delegating DKIM and tracking to a provider.**'],
          ['`NS`', 'Which servers are authoritative for this zone?', 'Where your DNS is actually hosted.'],
          ['`PTR`', 'Which name belongs to this IP address?', 'Reverse DNS on a sending IP.'],
        ]},
      { type: 'h2', text: 'Where a record lives' },
      { type: 'p', text: 'A **zone** is the set of records for a domain, held by an **authoritative nameserver**. When a mail server needs your SPF record it asks a **resolver**, which walks down from the root to your nameserver and brings the answer back.' },
      { type: 'p', text: 'Names are hierarchical and read right to left. `cka._domainkey.averyhillpublishing.com` is a name inside your zone, three labels deep. You create it in your DNS panel by entering the host as `cka._domainkey` — the panel adds your domain to the end for you.' },
      { type: 'callout', kind: 'warn', text: 'The single most common DNS mistake in mail setup: typing the **full** name into a panel that already appends the domain, and creating `_dmarc.averyhillpublishing.com.averyhillpublishing.com`. Always look at the record after you save it.' },
      { type: 'h2', text: 'Query real DNS, right now', tag: 'live' },
      { type: 'p', text: 'This box performs a genuine DNS lookup from your browser, over **DNS-over-HTTPS** — the ordinary DNS protocol wrapped in an HTTPS request, because a browser cannot open a raw DNS socket. Change the name, change the type, press Look up. Nothing is simulated.' },
      { type: 'dns', domain: 'averyhillpublishing.com', rtype: 'TXT', name: 'dig any name, any type' },
      { type: 'p', text: 'Try `google.com` with type `NS` to see who runs a big zone. Try a name that does not exist and read the status: `NXDOMAIN` means no such name, and it is a different answer from "the name exists but has no record of that type".' },
      { type: 'quiz', questions: [
        { q: 'Which record type carries an SPF policy?', options: ['SPF', 'TXT', 'MX', 'CNAME'], answer: 1,
          explain: 'A dedicated `SPF` record type existed and was withdrawn in 2014. SPF is published as a `TXT` record and has been since.' },
        { q: 'A lookup returns NXDOMAIN. What does that mean?', options: ['The record type is wrong', 'The name does not exist at all', 'The nameserver is down', 'The TTL expired'], answer: 1,
          explain: 'NXDOMAIN means no record of any type exists at that name. A name that exists but has no TXT record returns NOERROR with an empty answer instead.' },
      ]},
    ],
  },

  {
    id: 'ttl-propagation',
    group: 'Foundations',
    title: 'TTL, caching and propagation',
    blocks: [
      { type: 'p', text: '**TTL** stands for **time to live**. It is a number of seconds attached to every DNS record. It tells any resolver that fetches the record how long it may keep the answer in memory before asking again.' },
      { type: 'p', text: 'This is why a DNS change is not instant. Nothing "propagates" outward from your panel. Instead, every resolver that already holds your old record keeps serving it until its copy expires.' },
      { type: 'steps', items: [
        'You publish a record with a TTL of 14400 seconds — four hours.',
        'A resolver at a large mailbox provider fetches it and caches it.',
        'Ten minutes later you fix a typo in the record.',
        'That resolver keeps serving the typo for the remaining three hours and fifty minutes. Nothing you do at your end shortens it.',
      ]},
      { type: 'callout', kind: 'tip', text: 'Before a planned change, **lower the TTL first**. Set it to 300 seconds, wait for the old TTL to expire, then make the change. The change is then visible everywhere within five minutes. Raise the TTL again afterwards.' },
      { type: 'h2', text: 'Reading the TTL that is actually being served', tag: 'live' },
      { type: 'p', text: 'The lookup below reports the TTL each record has left in the resolver\'s cache — not the value you set. Press Look up twice, a few seconds apart, and watch the number count down. That falling number **is** the cache.' },
      { type: 'dns', domain: 'gmail.com', rtype: 'MX', name: 'watch a TTL count down' },
      { type: 'callout', kind: 'case', text: 'On this domain the DNS is hosted at Bluehost and could only be edited through a support chat. Slow propagation and a slow edit path compound: each attempted fix cost a chat session plus a TTL wait. That is the real argument for moving DNS to a provider with a fast panel and short TTLs — see the Cloudflare topic in section 8.' },
      { type: 'h2', text: 'Negative caching' },
      { type: 'p', text: 'Absence is cached too. If a resolver asks for `_dmarc.example.com` and gets NXDOMAIN, it remembers "there is nothing there" for a period set by the zone\'s **SOA minimum** field. So publishing a brand-new record can also take time to be seen — a fact that surprises people who expect new records to appear instantly.' },
      { type: 'quiz', questions: [
        { q: 'You change a DKIM key with a 24-hour TTL. When is the change reliably visible everywhere?', options: ['Immediately', 'After about 24 hours', 'After the next reboot', 'Never — DKIM is not cached'], answer: 1,
          explain: 'Resolvers holding the old value keep it for up to the full TTL. Lowering the TTL in advance is the only way to make a change fast.' },
        { q: 'Why can a brand new record take time to appear, even though nothing old is cached?', options: ['DNS is signed', 'Negative caching remembers the absence', 'TXT records are slow', 'The registrar batches updates'], answer: 1,
          explain: 'A resolver caches NXDOMAIN answers as well as positive ones, for the period given by the zone SOA minimum.' },
      ]},
    ],
  },

  {
    id: 'mx-inbound',
    group: 'Foundations',
    title: 'MX records and inbound mail',
    blocks: [
      { type: 'p', text: 'An **MX record** (Mail eXchanger) tells the world which servers accept mail for your domain. It has two parts: a **preference** number and a hostname. Lower numbers are tried first. Equal numbers share the load.' },
      { type: 'record', label: 'MX records', text: `averyhillpublishing.com.   3600  IN  MX   0  mail.averyhillpublishing.com.

# A Google Workspace domain, for comparison
example.com.   3600  IN  MX   1  aspmx.l.google.com.
example.com.   3600  IN  MX   5  alt1.aspmx.l.google.com.
example.com.   3600  IN  MX  10  alt2.aspmx.l.google.com.` },
      { type: 'p', text: 'MX records govern **inbound** mail only. They have nothing to do with whether your outbound mail is trusted. People often assume that pointing MX at a provider authorises that provider to send as the domain. It does not. Sending authority comes from SPF and DKIM, which are separate records.' },
      { type: 'callout', kind: 'warn', text: 'A missing MX record is a deliverability problem even for a send-only domain. Filters check whether a sending domain can receive replies. A domain that cannot be replied to looks disposable.' },
      { type: 'h2', text: 'Look up any domain\'s mail routing', tag: 'live' },
      { type: 'dns', domain: 'averyhillpublishing.com', rtype: 'MX', analyse: 'mx', name: 'mx check' },
      { type: 'p', text: 'The `a` and `mx` mechanisms in SPF reuse these records: `mx` means "authorise every host listed in my MX records to send for me". That is a convenient default for a small host, and it is where several of the ten SPF lookups can quietly go.' },
      { type: 'quiz', questions: [
        { q: 'What does the preference number on an MX record control?', options: ['How many messages a host accepts', 'The order in which sending servers try the hosts', 'The record TTL', 'The maximum message size'], answer: 1,
          explain: 'Lower preference is tried first. Equal values are load-balanced between hosts.' },
        { q: 'You point MX at a new mail host. Is your outbound mail now authenticated from there?', options: ['Yes, MX authorises sending', 'No — SPF and DKIM are separate records', 'Only if the TTL is short', 'Only for subdomains'], answer: 1,
          explain: 'MX is inbound routing. Outbound authority comes from the SPF record and the DKIM key, which you have to publish separately.' },
      ]},
    ],
  },

  {
    id: 'three-identities',
    group: 'Foundations',
    title: 'The three identities a receiver compares',
    blocks: [
      { type: 'p', text: 'Every deliverability problem involving authentication comes down to three domain names attached to one message. Learn these three and the rest of the lab is detail.' },
      { type: 'table', head: ['Identity', 'Where it comes from', 'Checked by'],
        rows: [
          ['**Envelope sender** (`Return-Path`)', 'The `MAIL FROM` command in SMTP. Usually owned by your sending platform.', '**SPF**'],
          ['**Signing domain** (`d=`)', 'The `DKIM-Signature` header the sending server adds.', '**DKIM**'],
          ['**Header From**', 'The `From:` line the reader sees.', '**DMARC**, which compares it to the other two.'],
        ]},
      { type: 'p', text: 'SPF and DKIM each answer a narrow question. SPF asks: *was this server allowed to use that envelope domain?* DKIM asks: *is this signature valid for that signing domain?* Neither of them looks at the `From:` line at all.' },
      { type: 'p', text: 'DMARC is the rule that connects them. It says: **a pass only counts if the domain that passed matches the domain in `From:`.** That match is called **alignment**, and it is the concept most people miss.' },
      { type: 'callout', text: 'You can have `spf=pass` and `dkim=pass` and still get `dmarc=fail`. Both checks passed — for the wrong domain. Section 4 covers this in full.' },
      { type: 'h2', text: 'See all three in a real message', tag: 'live' },
      { type: 'p', text: 'Below is a header block from a message sent through a mailing list provider. Press Analyse. Everything runs in this page; nothing is uploaded. Paste your own headers over it — in Gmail use **⋮ → Show original**, in Outlook **View message source**, in Apple Mail **View → Message → Raw Source**.' },
      { type: 'headers', name: 'anatomy of a delivered message', height: 260, sample: `Delivered-To: reader@gmail.com
Received: by 2002:a05:6402 with SMTP id x12csp; Tue, 26 Aug 2026 09:14:22 -0700 (PDT)
Authentication-Results: mx.google.com;
       dkim=pass header.i=@averyhillpublishing.com header.s=sender header.b=Qk3sLm9x;
       spf=pass (google.com: domain of bounces-2841@sendersrv.com designates 185.201.16.44 as permitted sender) smtp.mailfrom=bounces-2841@sendersrv.com;
       dmarc=pass (p=NONE sp=NONE dis=NONE) header.from=averyhillpublishing.com
Return-Path: <bounces-2841@sendersrv.com>
Received: from mail-44.sendersrv.com (mail-44.sendersrv.com. [185.201.16.44])
        by mx.google.com with ESMTPS id k7si; Tue, 26 Aug 2026 09:14:21 -0700 (PDT)
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=averyhillpublishing.com;
        s=sender; t=1787654061; bh=47DEQpj8HBSa+/TImW=; h=From:To:Subject:Date;
        b=Qk3sLm9xTr2pV8wYc0dEfGh
From: Avery Hill Publishing <kat@averyhillpublishing.com>
To: reader@gmail.com
Subject: New books this autumn
Message-ID: <20260826161421.4A2E1@sendersrv.com>
Date: Tue, 26 Aug 2026 16:14:21 +0000
List-Unsubscribe: <https://sendersrv.com/u/2841/abc>, <mailto:u-2841@sendersrv.com>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
MIME-Version: 1.0
Content-Type: text/html; charset=UTF-8` },
      { type: 'callout', kind: 'tip', text: 'Read the analysis carefully. SPF passed for `sendersrv.com`, which is **not** the From domain — so SPF is not aligned. DKIM signed as `averyhillpublishing.com`, which **is** the From domain — so DKIM is aligned, and DMARC passes on the strength of DKIM alone. That is the normal shape of correctly configured bulk mail.' },
      { type: 'quiz', questions: [
        { q: 'DMARC needs which of these to be true?', options: ['SPF and DKIM both pass and both align', 'At least one of SPF or DKIM passes AND aligns with the From domain', 'SPF passes for any domain', 'The message is signed with any valid key'], answer: 1,
          explain: 'DMARC passes if either mechanism passes with an aligned domain. One aligned pass is enough; two unaligned passes are not.' },
        { q: 'Which header does DMARC anchor its comparison to?', options: ['Return-Path', 'Reply-To', 'From', 'Sender'], answer: 2,
          explain: 'DMARC exists to protect the identity the reader sees, which is the `From:` header.' },
      ]},
    ],
  },
]
