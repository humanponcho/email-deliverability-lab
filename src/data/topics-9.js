// Section 9: Testing and operating — the tools, the checklist, the case file,
// and what to do at eight in the morning when mail is going to spam.

export const section9 = [
  {
    id: 'test-tools',
    group: 'Testing & operating',
    title: 'The tools, and what each one can prove',
    blocks: [
      { type: 'p', text: 'Every tool answers a narrow question. Using the wrong one produces a confident answer to a question you did not ask — which is how the DKIM problem in the case study stayed hidden for days.' },
      { type: 'table', head: ['Tool', 'Proves', 'Cannot tell you'],
        rows: [
          ['**mail-tester.com**', 'Content and configuration hygiene for one message, scored out of 10.', 'Anything about your reputation at Gmail. It is not a mailbox provider.'],
          ['**MXToolbox**', 'What is published in DNS right now, and blocklist status for an IP.', 'Whether your mail server signs with the selector you are looking at.'],
          ['**Gmail "Show original"**', '**The receiver\'s own verdict** on a real message: `spf=`, `dkim=`, `dmarc=`.', 'Anything about other providers, or about aggregate performance.'],
          ['**Google Postmaster Tools**', 'Your spam rate and reputation at Gmail, over time.', 'Anything about Outlook, Yahoo or a corporate filter.'],
          ['**DMARC aggregate reports**', 'Every source sending as your domain, worldwide.', 'Whether the mail reached an inbox.'],
          ['**Seed testing** (GlockApps, Inbox Monster)', 'Inbox versus spam placement across many providers at once.', 'Whether *your real subscribers* see it — seed accounts have no engagement history.'],
          ['**This lab\'s lookups**', 'What is in DNS, checked against the specifications.', 'What your mail server actually does when it signs.'],
        ]},
      { type: 'callout', kind: 'warn', text: 'DNS tells you what is **published**. Only a received message tells you what your server **does**. The whole DKIM investigation in section 3 turned on that difference: the key at `default._domainkey` was perfect, and there was a second key nobody signed with.' },
      { type: 'h2', text: 'The order to use them in' },
      { type: 'steps', items: [
        'Look up the records. Confirm one SPF, one DMARC, and a DKIM key at the selector your server signs with.',
        'Send a real message to an address you control at a **large** provider. Gmail is best because its verdict is easy to read.',
        'Open **Show original** and read `Authentication-Results`. This is ground truth.',
        'Only then run mail-tester, to catch content and blocklist issues the first three cannot see.',
        'Set up DMARC reporting and Postmaster Tools so the next investigation starts with data instead of guesses.',
      ]},
      { type: 'callout', kind: 'tip', text: 'One Gmail test is a single data point. It proves the configuration **can** work. Repeat it across providers and over several days before you conclude it consistently **does**.' },
      { type: 'quiz', questions: [
        { q: 'Which tool gives the receiver\'s actual verdict?', options: ['mail-tester', 'MXToolbox', 'Show original on a received message', 'A DNS lookup'], answer: 2,
          explain: 'The `Authentication-Results` header is written by the receiving server about the message it just accepted. Everything else predicts.' },
        { q: 'What can mail-tester not tell you?', options: ['Your SpamAssassin score', 'Whether links are on a blocklist', 'Your reputation at Gmail', 'Whether SPF passes'], answer: 2,
          explain: 'It is not a mailbox provider and has no view of how Gmail scores your domain.' },
      ]},
    ],
  },

  {
    id: 'reading-headers',
    group: 'Testing & operating',
    title: 'Reading a full header set',
    blocks: [
      { type: 'p', text: 'Reading headers is the single most useful skill in this subject. Everything else is a prediction; the headers are the record of what happened.' },
      { type: 'h2', text: 'Where to find them' },
      { type: 'table', head: ['Client', 'Path'],
        rows: [
          ['Gmail (web)', 'Open the message → ⋮ → **Show original**'],
          ['Outlook (web)', '… → **View** → **View message source**'],
          ['Outlook (desktop)', 'File → Properties → Internet headers'],
          ['Apple Mail', 'View → Message → **Raw Source** (⌥⌘U)'],
          ['Thunderbird', 'View → Message Source (Ctrl+U)'],
        ]},
      { type: 'h2', text: 'What to read, in order' },
      { type: 'steps', items: [
        '**`Authentication-Results`** — the verdict. Read `spf=`, `dkim=`, `dmarc=`. This is the answer; everything below is the evidence.',
        '**`From:`** — the domain DMARC anchors to.',
        '**`Return-Path:`** — the envelope sender SPF checked. Compare it with `From:`.',
        '**`DKIM-Signature:`** — read `d=` and `s=`. Is `d=` your domain, and is `s=` the selector you expect?',
        '**`Received:`** — read from the **bottom up**. The bottom entry is the first server; each one above is the next hop. IP addresses in square brackets are what you check against blocklists.',
        '**`List-Unsubscribe`** — present, and paired with `List-Unsubscribe-Post` for bulk mail?',
        '**`X-Spam-*` or `X-MS-Exchange-*`** — the receiving filter\'s own notes, if it left any.',
      ]},
      { type: 'callout', kind: 'tip', text: 'Read `Received:` from the bottom up. Headers are prepended, so the file is in reverse chronological order. The top `Received:` is the last hop, which is almost never the interesting one.' },
      { type: 'h2', text: 'Three verdicts and what they mean' },
      { type: 'table', head: ['Result', 'Meaning'],
        rows: [
          ['`spf=pass dkim=pass dmarc=pass`', 'Everything is right. Any placement problem is reputation or content.'],
          ['`spf=pass dkim=fail dmarc=pass`', 'DKIM broke — often a modified body — but aligned SPF carried DMARC. Investigate the DKIM failure anyway.'],
          ['`spf=pass dkim=pass dmarc=fail`', '**The alignment failure.** Both checks passed for the wrong domain. Section 4.'],
          ['`spf=none dkim=none`', 'Nothing is published, or the message came from somewhere you did not configure.'],
          ['`spf=softfail`', 'The IP is not listed and your record ends in `~all`. Find out what that server is.'],
          ['`dkim=neutral` / `temperror`', 'Usually a DNS failure at lookup time, not a bad key. Retry before investigating.'],
        ]},
      { type: 'h2', text: 'Analyse a real message', tag: 'live' },
      { type: 'p', text: 'Paste a raw header block. Everything runs in this page and nothing is uploaded — which matters, because headers carry addresses and server names.' },
      { type: 'headers', name: 'header analyser', height: 300, sample: `Delivered-To: reader@gmail.com
Received: from mail-44.sendersrv.com (mail-44.sendersrv.com. [185.201.16.44])
        by mx.google.com with ESMTPS id k7si1234567
        for <reader@gmail.com>; Tue, 26 Aug 2026 09:14:21 -0700 (PDT)
Authentication-Results: mx.google.com;
       dkim=fail header.i=@averyhillpublishing.com header.s=s1;
       spf=pass (google.com: domain of bounces-2841@sendersrv.com designates 185.201.16.44 as permitted sender) smtp.mailfrom=bounces-2841@sendersrv.com;
       dmarc=fail (p=NONE sp=NONE dis=NONE) header.from=averyhillpublishing.com
Return-Path: <bounces-2841@sendersrv.com>
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=averyhillpublishing.com;
        s=s1; t=1787654061; bh=47DEQpj8HBSa+/TImW=; h=From:To:Subject:Date;
        b=Qk3sLm9xTr2pV8wYc0dEfGh
From: Avery Hill Publishing <kat@averyhillpublishing.com>
To: reader@gmail.com
Subject: New books this autumn
Message-ID: <20260826161421.4A2E1@sendersrv.com>
Date: Tue, 26 Aug 2026 16:14:21 +0000
MIME-Version: 1.0
Content-Type: text/html; charset=UTF-8` },
      { type: 'callout', kind: 'case', text: 'That sample reproduces the failing state from the real investigation. Read it carefully: SPF passes, but for `sendersrv.com`, so it is not aligned. DKIM signed with `s=s1` — the **stale** selector — and failed. With no aligned pass at all, DMARC fails. Change `s=s1` to `s=sender` and `dkim=fail` to `dkim=pass`, analyse again, and watch the whole verdict change.' },
      { type: 'quiz', questions: [
        { q: 'In which order should `Received:` headers be read?', options: ['Top to bottom', 'Bottom to top', 'Alphabetically', 'By timestamp only'], answer: 1,
          explain: 'Each hop prepends its own header, so the bottom entry is the first server that handled the message.' },
        { q: '`spf=pass dkim=pass dmarc=fail`. What is wrong?', options: ['The DKIM key is invalid', 'Neither pass aligned with the From domain', 'The SPF record is duplicated', 'The message was forwarded'], answer: 1,
          explain: 'Both mechanisms passed for domains that do not match `From:`. DMARC requires at least one aligned pass.' },
      ]},
    ],
  },

  {
    id: 'checklist',
    group: 'Testing & operating',
    title: 'A pre-send checklist',
    blocks: [
      { type: 'p', text: 'Run this before a first campaign from a new domain or a new provider, and again after any DNS change. It takes about fifteen minutes.' },
      { type: 'h2', text: 'DNS' },
      { type: 'ul', items: [
        '**Exactly one** SPF record, containing every sender, ending in `~all` or `-all`.',
        'The recursive SPF lookup count is **10 or fewer**.',
        'A DKIM key resolves at the selector your server actually signs with.',
        'No orphan DKIM selectors from providers you no longer use.',
        '**Exactly one** DMARC record at `_dmarc`, with a `p=` tag and a `rua=` address.',
        'MX records present, so replies and bounces have somewhere to go.',
        'TTLs are back to a normal value after any recent iteration.',
      ]},
      { type: 'h2', text: 'A real test message' },
      { type: 'ul', items: [
        'Sent to Gmail, Outlook.com and one corporate address if you have access to one.',
        '`Authentication-Results` shows `dmarc=pass`.',
        'The `DKIM-Signature` carries `d=yourdomain.com` — not the provider\'s domain.',
        'The message arrived in the **inbox**, not the Promotions tab only, and not spam.',
        '`List-Unsubscribe` and `List-Unsubscribe-Post` are both present for bulk mail.',
      ]},
      { type: 'h2', text: 'Reputation and list' },
      { type: 'ul', items: [
        'The sending IP is not on Spamhaus. Other lists are worth noting and rarely worth chasing.',
        'Google Postmaster Tools is set up, even if it has no data yet.',
        'Hard bounces from the last send have been removed.',
        'Unengaged subscribers have been sunset within the last quarter.',
        'The volume for this send is consistent with recent sends, or is a deliberate ramp.',
      ]},
      { type: 'h2', text: 'Content' },
      { type: 'ul', items: [
        'Links point at your own domain or a custom tracking subdomain — no public shorteners.',
        'There is real text, not one large image.',
        'A plain-text alternative part exists.',
        'The `From` name and address are the same ones you used last time.',
        'The visible unsubscribe link works, and completes within two days.',
      ]},
      { type: 'h2', text: 'Run the DNS half now', tag: 'live' },
      { type: 'js', name: 'preflight.js', height: 280, code: `const domain = 'averyhillpublishing.com';
const selector = 'default';          // the one your server signs with
let problems = 0;
const check = (label, pass, detail) => {
  if (!pass) problems++;
  (pass ? console.ok : console.error)(label.padEnd(28) + (detail || ''));
};

const txt  = (await dns(domain, 'TXT')).answers.map(a => a.data);
const spfs = txt.filter(d => /^v=spf1/i.test(d));
check('one SPF record', spfs.length === 1, spfs.length + ' found');
if (spfs.length === 1) {
  const t = parseSpf(spfs[0]).terms;
  const all = t.find(x => x.name === 'all');
  check('SPF ends in ~all or -all', !!all && '-~'.includes(all.qualifier), all ? all.raw : 'no all term');
  const cost = t.filter(x => ['include','a','mx','ptr','exists'].includes(x.name)).length;
  check('top-level lookups <= 10', cost <= 10, cost + ' at this level (run the recursive count too)');
}

const dm = (await dns('_dmarc.' + domain, 'TXT')).answers.map(a => a.data).filter(d => /^v=DMARC1/i.test(d));
check('one DMARC record', dm.length === 1, dm.length + ' found');
if (dm.length === 1) {
  const tags = parseDmarc(dm[0]);
  check('DMARC has p=', !!tags.p, 'p=' + (tags.p || 'MISSING'));
  check('DMARC has rua=', !!tags.rua, tags.rua || 'no reporting address');
}

const key = (await dns(selector + '._domainkey.' + domain, 'TXT')).answers.map(a => a.data).find(d => /p=/.test(d));
check('DKIM key at ' + selector, !!key, key ? 'published' : 'nothing there');

const mx = (await dns(domain, 'MX')).answers.length;
check('MX present', mx > 0, mx + ' host(s)');

console.log('\\n' + (problems === 0
  ? 'DNS side is clean. Now send a real message and read Authentication-Results.'
  : problems + ' problem(s) above. Fix these before sending.'));` },
      { type: 'quiz', questions: [
        { q: 'Which checklist item can only be verified by sending a real message?', options: ['SPF record count', 'The DKIM `d=` on a delivered message', 'MX presence', 'DMARC `p=` tag'], answer: 1,
          explain: 'Everything else is published in DNS. What the server signs with only appears in a message it actually sent.' },
        { q: 'The message arrives in Gmail\'s Promotions tab. Is that a deliverability failure?', options: ['Yes, it is spam', 'No — it reached the inbox; tab placement is categorisation', 'Yes, DMARC failed', 'Only if DKIM failed'], answer: 1,
          explain: 'Promotions is part of the inbox. It is a categorisation decision about content, not a filtering decision about trust.' },
      ]},
    ],
  },

  {
    id: 'case-file',
    group: 'Testing & operating',
    title: 'The case file, end to end',
    blocks: [
      { type: 'p', text: 'The whole handover in one place, in the order it happened, with the lesson attached to each step. Every technique in this lab appears somewhere in it.' },
      { type: 'h2', text: 'The situation' },
      { type: 'p', text: 'One domain, `averyhillpublishing.com`, registered and hosted at Bluehost. An existing cPanel mailbox at `kat@`. Two mailing list providers being added at the same time: **Kit** and **Sender.net**. Three sending systems on one domain, one DNS panel, and edits that had to go through support chats.' },
      { type: 'h2', text: 'Issue 1 — the SPF record' },
      { type: 'p', text: 'Sender.net asked for its own record containing `include:sendersrv.com`. A record already existed for Bluehost mail. Publishing both would have been a permerror, and both would have been ignored.' },
      { type: 'record', label: 'resolved', text: `v=spf1 a mx include:websitewelcome.com include:sendersrv.com ~all` },
      { type: 'callout', kind: 'tip', text: '**Lesson:** one SPF record per domain, always. A provider\'s example record is a template — take the mechanism, not the record.' },
      { type: 'h2', text: 'Issue 2 — Kit\'s records' },
      { type: 'p', text: 'Three CNAMEs, no SPF change. `ckespa` for a custom Return-Path, `cka._domainkey` and `cka2._domainkey` for two DKIM keys.' },
      { type: 'callout', kind: 'tip', text: '**Lesson:** a custom Return-Path buys alignment without spending an SPF lookup. Not every provider needs an `include:`, and adding one anyway wastes part of a budget of ten.' },
      { type: 'h2', text: 'Issue 3 — Sender.net\'s DKIM' },
      { type: 'p', text: 'One CNAME: `sender._domainkey` → `dkim.sendersrv.com`. Uneventful, and worth noting for that reason — this is what a normal provider setup looks like.' },
      { type: 'h2', text: 'Issue 4 — the persistent DKIM failure' },
      { type: 'p', text: 'Test tools kept reporting **"DKIM signature is not valid"** while SPF and DMARC passed. The key at `default._domainkey` was valid. Nothing looked wrong.' },
      { type: 'p', text: 'The cause was a **second selector**: `s1._domainkey`, holding a different key, that nothing signed with. A leftover. Support removed it and kept `default`, the cPanel-standard selector matching the server\'s active signing key.' },
      { type: 'p', text: 'The fix was confirmed the only way that counts — a real message to a personal Gmail address, then **Show original**, then `dkim=pass` in `Authentication-Results`.' },
      { type: 'callout', kind: 'tip', text: '**Lesson:** DNS cannot be listed, so a stale record is invisible until you go looking for it. When a checker disagrees with a record that looks correct, ask what **else** might be published.' },
      { type: 'h2', text: 'Issue 5 — the DMARC false alarm' },
      { type: 'p', text: 'A single valid DMARC record was in place at `_dmarc`. A Bluehost repair tool reported *"Provide at least one policy argument"* against a record that plainly contained `p=none`. The tool was wrong. The record was left alone.' },
      { type: 'callout', kind: 'tip', text: '**Lesson:** when an automated tool and a direct DNS lookup disagree, the lookup wins. Never damage a correct record to satisfy a checker.' },
      { type: 'h2', text: 'The open item — SpamCop' },
      { type: 'p', text: 'A SpamAssassin report flagged `RCVD_IN_BL_SPAMCOP_NET` against `44.202.169.37`, a **shared** Bluehost IP. Not urgent: SpamCop contributes to a score rather than blocking, and its listings expire on their own. Not fixable by the customer either: the IP belongs to the host.' },
      { type: 'p', text: 'Complicating it, the sending IP changed between tests — `35.89.44.39` in one, `44.202.169.37` in another. Shared hosting rotates outbound addresses, so any delisting work must name the IP that is current at that moment.' },
      { type: 'callout', kind: 'warn', text: 'A note on the numbers: the report showed `−1.246` for the SpamCop rule, and an overall figure of `−1.4`. Those are **mail-tester deductions from 10**, not raw SpamAssassin points — in SpamAssassin itself the same rule *adds* about `+1.2`, and the spam threshold is `+5.0`, reached from below. The conclusion was right either way, and the margin was comfortable. Section 6 works the two scales through.' },
      { type: 'h2', text: 'What has happened since' },
      { type: 'callout', kind: 'warn', text: 'The merged SPF record is still exactly as it was left, and it is now **over the ten-lookup limit — 12 of 10 — which is a permerror.** Nothing at this end changed. `include:websitewelcome.com` grew: Bluehost\'s own record now nests four further includes and costs 8 lookups on its own. This is the failure described in section 2, on a record that was correct when it was written. Run the recursive budget in that topic against this domain and read the tree.' },
      { type: 'h2', text: 'What is left to do' },
      { type: 'steps', items: [
        'Bring the SPF record back under ten lookups. Removing `a` and `mx` reaches exactly 10; a custom Return-Path at Sender.net reaches 8; a sending subdomain is the durable answer. Section 2 works through all three.',
        'Re-run a full deliverability test and confirm the DKIM pass holds consistently, across more than one provider and more than one day.',
        'Escalate the SpamCop question past first-line support, asking about **policy** for shared outbound IPs rather than about one address.',
        'Add a `rua=` address to the DMARC record and collect a month of aggregate reports.',
        'Then move the policy up the ladder, `p=none` → `p=quarantine` → `p=reject`.',
        'Consider moving DNS to a provider with fast edits and TTL control, which would have shortened every step above.',
      ]},
      { type: 'quiz', questions: [
        { q: 'What made the DKIM failure hard to diagnose?', options: ['The key was malformed', 'A second, unused selector existed and DNS cannot be enumerated', 'SPF was also failing', 'The TTL was too short'], answer: 1,
          explain: 'The signed key was perfect. The problem was another record that nothing pointed at, and nothing in a DNS panel lists what else exists.' },
        { q: 'Why is the SpamCop item not the customer\'s to fix?', options: ['SpamCop does not accept requests', 'The IP is shared and owned by the host', 'The score was too low', 'DKIM was still failing'], answer: 1,
          explain: 'Delisting requires control of the address and knowledge of what caused the reports. On a shared IP, both belong to the host.' },
      ]},
    ],
  },

  {
    id: 'runbook',
    group: 'Testing & operating',
    title: 'Runbook: "our mail is going to spam"',
    blocks: [
      { type: 'p', text: 'A structured order of work for the moment someone tells you mail has stopped arriving. Work top to bottom. Do not skip to the interesting part.' },
      { type: 'h2', text: '1. Establish what is actually happening' },
      { type: 'ul', items: [
        '**Which mail?** Newsletter, transactional, or personal? They are different systems with different reputations.',
        '**Which recipients?** One provider, or everywhere? A Gmail-only problem and a universal problem have different causes.',
        '**Since when?** Line the date up against your own changes: a DNS edit, a new provider, a list import, a big send.',
        '**Spam folder, or missing entirely?** Filed as spam is a reputation problem. Never arrived is a blocking or bounce problem — read the bounce message.',
      ]},
      { type: 'h2', text: '2. Get one real message and read it' },
      { type: 'steps', items: [
        'Send to an address you control at the affected provider.',
        'Open the raw source and read `Authentication-Results`.',
        'If `dmarc=fail`, you have an authentication problem. Go to step 3.',
        'If everything passes, you have a reputation or content problem. Go to step 4.',
      ]},
      { type: 'h2', text: '3. Authentication problems' },
      { type: 'table', head: ['Symptom', 'Likely cause', 'Check'],
        rows: [
          ['`spf=permerror`', 'Two SPF records, or over ten lookups.', 'Count records and run the recursive budget.'],
          ['`spf=fail` from a familiar IP', 'A sender missing from the record, or forwarding.', 'Identify the IP. If DKIM is aligned and passing, it is forwarding and it is fine.'],
          ['`dkim=fail`', 'Wrong selector, stale key, or the body was modified in transit.', 'Read `s=` and confirm a key is published there. Check for a mailing list footer.'],
          ['`dkim=none`', 'The server is not signing at all.', 'Provider settings, not DNS.'],
          ['`dmarc=fail` with both passing', 'Alignment.', 'Compare `From:` with `Return-Path:` and the DKIM `d=`.'],
          ['`temperror`', 'DNS was unreachable at check time.', 'Retry. If it repeats, your nameservers are the problem.'],
        ]},
      { type: 'h2', text: '4. Reputation problems' },
      { type: 'steps', items: [
        'Check the sending IP against Spamhaus. Ignore the minor lists for now.',
        'Open Google Postmaster Tools. Look at spam rate and domain reputation over the last thirty days.',
        'Look at what changed in your sending: a volume spike, an imported list, a new campaign type, a long silence followed by a big send.',
        'Look at bounce rate on the last send. Over 2% means the list is the problem.',
        'If a specific campaign triggered it, look at its links and its image-to-text ratio.',
      ]},
      { type: 'h2', text: '5. Stabilise before you optimise' },
      { type: 'ul', items: [
        '**Cut volume.** Send only to people who opened something in the last thirty days. Do this first; it works faster than anything else.',
        '**Fix the authentication failure** if there is one. It is a hard gate and nothing else matters until it is closed.',
        '**Remove every hard bounce and every complainer** from the last three sends.',
        '**Then rebuild** volume gradually, as in the warm-up topic.',
      ]},
      { type: 'callout', kind: 'warn', text: 'Do not change several things at once. If you fix DKIM, cut the list and rewrite the template in the same afternoon, you will never know which one mattered — and you will not know what to do when it happens again.' },
      { type: 'h2', text: '6. Make the next one easier' },
      { type: 'ul', items: [
        'Turn on DMARC aggregate reporting if it is not already on.',
        'Enrol in Google Postmaster Tools.',
        'Write down every system that sends as the domain, and keep the list current.',
        'Record every DNS change with a date. Half of all investigations end at "what changed?"',
        'Set a quarterly reminder to re-run the pre-send checklist.',
      ]},
      { type: 'h2', text: 'First-response lookup', tag: 'live' },
      { type: 'p', text: 'Start here. One box, any domain, any record type — the fastest way to answer "what is actually published right now?"' },
      { type: 'dns', domain: 'averyhillpublishing.com', rtype: 'TXT', name: 'first response' },
      { type: 'quiz', questions: [
        { q: 'The first diagnostic step is…', options: ['Run mail-tester', 'Check blocklists', 'Send a real message and read Authentication-Results', 'Rotate the DKIM key'], answer: 2,
          explain: 'The receiver\'s own verdict tells you immediately whether this is an authentication problem or a reputation problem, which splits everything that follows.' },
        { q: 'Reputation has dropped after a large send. What is the fastest corrective action?', options: ['Change domain', 'Cut volume to recently engaged subscribers only', 'Buy a dedicated IP', 'Rewrite the templates'], answer: 1,
          explain: 'Reputation responds to the ratio of good signals to bad ones. Mailing only engaged recipients raises that ratio immediately.' },
      ]},
    ],
  },
]
