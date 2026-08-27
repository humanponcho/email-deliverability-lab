// Section 6: Reputation and filtering — what happens after authentication
// passes and the receiver has to decide whether it wants your mail.

export const section6 = [
  {
    id: 'reputation',
    group: 'Reputation & filtering',
    title: 'Domain reputation and IP reputation',
    blocks: [
      { type: 'p', text: 'Authentication proves identity. **Reputation** is what that identity is worth. Receivers keep two scores, and they behave differently.' },
      { type: 'table', head: ['', 'IP reputation', 'Domain reputation'],
        rows: [
          ['Attached to', 'The sending IP address.', 'The domain in `From:` and in the DKIM `d=`.'],
          ['Moves', 'Fast. Days.', 'Slowly. Weeks to months.'],
          ['Survives a move', 'No. New IP, new score.', '**Yes.** It follows you to any platform.'],
          ['Who owns it', 'Whoever owns the IP — often your host.', '**You.** Nobody else can spend it.'],
          ['Repairs', 'Warm-up, or wait.', 'Sustained good sending. There is no fast route.'],
        ]},
      { type: 'callout', text: 'Domain reputation is the one that matters long term, and it is the one you can neither buy nor delegate. It is why a domain that has sent well for five years survives a bad week, and a brand-new domain does not.' },
      { type: 'h2', text: 'What actually feeds the score' },
      { type: 'ul', items: [
        '**Complaint rate.** People pressing Report spam. The single strongest negative signal.',
        '**Engagement.** Opens, replies, moving a message out of spam, adding you to contacts. Replies are weighted heavily because they are hard to fake.',
        '**Bounce rate.** Sending to addresses that do not exist suggests a bought or stale list.',
        '**Spam-trap hits.** Addresses that exist only to catch senders who do not clean their lists.',
        '**Volume consistency.** A domain that sends 200 messages a week and suddenly sends 40,000 looks compromised.',
        '**Deletion without reading.** Some providers count this. It is weaker than a complaint but it is not zero.',
      ]},
      { type: 'callout', kind: 'tip', text: 'The fastest way to improve reputation is to **send to fewer people**. Cut the unengaged part of the list. Volume is not the goal; the ratio of good signals to bad ones is.' },
      { type: 'quiz', questions: [
        { q: 'You move to a new sending platform. What follows you?', options: ['IP reputation', 'Domain reputation', 'Both', 'Neither'], answer: 1,
          explain: 'The new platform has its own IPs with their own history. Your domain, and everything it has done, comes with you.' },
        { q: 'Which signal weighs most heavily against you?', options: ['Low open rate', 'Spam complaints', 'Sending at night', 'Long subject lines'], answer: 1,
          explain: 'A complaint is an explicit human judgement that your mail is unwanted. Nothing else in the list is as direct.' },
      ]},
    ],
  },

  {
    id: 'shared-dedicated',
    group: 'Reputation & filtering',
    title: 'Shared IPs, dedicated IPs, and who owns the problem',
    blocks: [
      { type: 'p', text: 'Your mail leaves from an IP address, and you probably do not own it. Which kind you are on changes what you can do when something goes wrong.' },
      { type: 'table', head: ['', 'Shared IP', 'Dedicated IP'],
        rows: [
          ['Who else sends from it', 'Hundreds of other customers.', 'Only you.'],
          ['Reputation', 'Pooled. Their behaviour affects you.', 'Entirely yours.'],
          ['Warm-up', 'None needed — the pool already has history.', 'Required, and slow.'],
          ['Suits', 'Low or irregular volume. Most small senders.', 'Consistent high volume, tens of thousands a month.'],
          ['When it is listed', '**You cannot fix it.** The block owner must act.', 'You request delisting yourself.'],
        ]},
      { type: 'callout', kind: 'warn', text: 'A dedicated IP with low volume is **worse** than a shared one. Receivers judge an IP on its history, and an IP that sends 500 messages a month never builds enough history to be trusted. Do not take a dedicated IP because it sounds more professional.' },
      { type: 'h2', text: 'Shared hosting is a third case' },
      { type: 'p', text: 'Mail from a cPanel account on shared web hosting — Bluehost, HostGator, SiteGround — leaves from an IP shared with every other website on that server. That pool is worse than an ESP\'s shared pool, because ESPs police their customers and web hosts largely do not.' },
      { type: 'ul', items: [
        'The IP can change between sends. Hosts move accounts and rotate outbound addresses.',
        'The PTR record names the host, not you.',
        'A neighbour with a compromised WordPress site can get the IP listed overnight.',
        'You have no visibility. There is no dashboard showing the pool\'s reputation.',
      ]},
      { type: 'callout', kind: 'case', text: 'Two different sending IPs appeared in tests on the same domain within days — `35.89.44.39` and `44.202.169.37`. That is shared hosting behaving normally. It also means any blocklist work must be re-checked against **whichever IP is current at the time**, because the IP you delisted may not be the one sending tomorrow.' },
      { type: 'h2', text: 'What to do about it' },
      { type: 'steps', items: [
        'Send **bulk** mail through an ESP, never through shared web hosting. Kit and Sender.net both run policed pools with staff who monitor them.',
        'Send **transactional** mail through a transactional provider — Postmark, SES, Mailgun — for the same reason.',
        'Leave only genuine one-to-one mail on the hosting mail server, where low volume and human sending patterns keep it out of trouble.',
        'Accept that the hosting IP\'s reputation is not yours to manage, and stop spending time on it.',
      ]},
      { type: 'quiz', questions: [
        { q: 'When is a dedicated IP the wrong choice?', options: ['At high volume', 'When volume is low or irregular', 'When using DMARC', 'On a new domain with high volume'], answer: 1,
          explain: 'An IP needs consistent traffic to build a reputation. Low volume leaves it permanently unknown, which receivers treat with suspicion.' },
        { q: 'Your shared hosting IP is on a blocklist. Who can get it removed?', options: ['You, through the blocklist form', 'The host that owns the IP block', 'Your registrar', 'The recipient'], answer: 1,
          explain: 'Delisting requests are accepted from the party responsible for the address, and on a shared IP that is the host.' },
      ]},
    ],
  },

  {
    id: 'blocklists',
    group: 'Reputation & filtering',
    title: 'Blocklists: how listing and delisting work',
    blocks: [
      { type: 'p', text: 'A **blocklist**, also called a **blacklist**, **RBL** or **DNSBL**, is a published list of IP addresses or domains believed to send spam. Receivers query it during the SMTP conversation, over DNS, in a few milliseconds.' },
      { type: 'p', text: 'The query is a DNS lookup of a constructed name. To ask Spamhaus about `198.51.100.25`, a receiver looks up `25.100.51.198.zen.spamhaus.org`. An answer means listed; NXDOMAIN means clean.' },
      { type: 'table', head: ['List', 'What it catches', 'Weight'],
        rows: [
          ['**Spamhaus** SBL / XBL / PBL / ZEN', 'Known spam sources, compromised machines, and IP ranges that should never send mail directly.', '**Very high.** A Spamhaus listing blocks mail outright at many receivers.'],
          ['**SpamCop** (`bl.spamcop.net`)', 'IPs reported by users and spam traps, in a rolling window.', 'Moderate. Contributes to a score rather than blocking.'],
          ['**Barracuda**', 'Their own network telemetry.', 'Moderate.'],
          ['**SORBS**, **UCEPROTECT**, and others', 'Varying, sometimes aggressive criteria.', 'Low. Some are widely ignored.'],
        ]},
      { type: 'callout', kind: 'tip', text: 'Not all listings matter. Before you spend a day on a delisting request, ask whether any receiver you care about actually uses that list. Spamhaus matters everywhere. Several others matter almost nowhere.' },
      { type: 'h2', text: 'How listing happens' },
      { type: 'ul', items: [
        '**Spam-trap hits.** Mail arrives at an address that never opted in to anything.',
        '**User reports.** Enough people press Report spam and forward it to the list operator.',
        '**Compromise.** A machine on the IP is sending without its owner\'s knowledge. Very common on shared hosting.',
        '**Poor hygiene.** High bounce rates and mail to addresses that closed years ago.',
      ]},
      { type: 'h2', text: 'How delisting works' },
      { type: 'steps', items: [
        'Confirm the listing with the list operator\'s own lookup page. Third-party dashboards go stale.',
        'Find and fix the cause. Delisting without a fix produces a re-listing, usually within days, and repeated re-listings get harder to reverse.',
        'Submit the removal request on the operator\'s site. Most are free and automated.',
        'Some lists expire a listing on their own once the behaviour stops. SpamCop entries age out in about 24 hours of clean traffic.',
        'Re-test after the fix, and check which IP you are actually sending from now.',
      ]},
      { type: 'callout', kind: 'warn', text: 'Never pay for a delisting. Every reputable list removes for free. A site charging a fee to delist you is not running a list anyone uses.' },
      { type: 'h2', text: 'Query a blocklist yourself', tag: 'live' },
      { type: 'p', text: 'This does exactly what a receiving mail server does: reverse the IP, append the list\'s zone, and look for an `A` record. Any answer at all means listed. The last octet of that answer encodes the reason.' },
      { type: 'js', name: 'dnsbl-lookup.js', height: 250, code: `// Check an IP against several lists at once.
const ip = '44.202.169.37';        // an IP from a Received header
const reversed = ip.split('.').reverse().join('.');

const lists = [
  ['bl.spamcop.net',        'SpamCop'],
  ['zen.spamhaus.org',      'Spamhaus ZEN'],
  ['b.barracudacentral.org','Barracuda'],
  ['dnsbl.sorbs.net',       'SORBS'],
];

for (const [zone, label] of lists) {
  const res = await dns(reversed + '.' + zone, 'A');
  const hits = res.answers.map(a => a.data);
  if (hits.length) console.error(label.padEnd(16) + 'LISTED  -> ' + hits.join(', '));
  else console.ok(label.padEnd(16) + 'not listed');
}
console.info('\\n127.0.0.x answers encode the reason. See each list\\'s return-code page.');
console.info('Some lists refuse queries from public resolvers — a blank result is not always a clean result.');` },
      { type: 'quiz', questions: [
        { q: 'How does a receiver query a blocklist?', options: ['An HTTP API call', 'A DNS lookup of the reversed IP under the list\'s zone', 'An SMTP command', 'A WHOIS query'], answer: 1,
          explain: 'DNSBLs are DNS zones. That is what makes them fast enough to query during every incoming connection.' },
        { q: 'What should you do before requesting delisting?', options: ['Pay the expedite fee', 'Fix the cause', 'Change your domain', 'Rotate your DKIM key'], answer: 1,
          explain: 'A delisting without a fix leads to re-listing, and repeated cycles make the next removal harder.' },
      ]},
    ],
  },

  {
    id: 'spamcop-case',
    group: 'Reputation & filtering',
    title: 'A listing you do not control',
    blocks: [
      { type: 'p', text: 'This topic works through the one item on the real handover that was **not** resolved, because the shape of the problem is instructive: a genuine finding, on an asset the customer does not own.' },
      { type: 'h2', text: 'The finding' },
      { type: 'record', label: 'from a SpamAssassin report', text: `RCVD_IN_BL_SPAMCOP_NET   Received via a relay in bl.spamcop.net
IP: 44.202.169.37        (a shared Bluehost hosting IP)` },
      { type: 'h2', text: 'Why it was not urgent' },
      { type: 'ul', items: [
        'SpamCop contributes to a **score**. It does not block outright the way a Spamhaus SBL listing does.',
        'The overall score left plenty of margin before the spam threshold.',
        'SpamCop listings **expire automatically** after roughly 24 hours without further reports. Many resolve themselves.',
      ]},
      { type: 'h2', text: 'Why it was not fixable either' },
      { type: 'p', text: 'The IP belongs to Bluehost and is shared across many customers. The customer cannot request delisting for an address they do not control, and fixing the cause means finding whichever neighbour triggered the reports — which is the host\'s job and only the host\'s job.' },
      { type: 'p', text: 'First-line support said, in effect, "check with SpamCop or wait for their update". That is not wrong, but it is not the whole answer either.' },
      { type: 'callout', kind: 'tip', text: 'The right escalation question is not "please delist this IP". It is: **"Do you proactively monitor and request delisting for the shared outbound IPs your customers send from? If so, what is the process and the timescale?"** That is a question about their infrastructure, which first-line chat cannot answer and a second-line team can.' },
      { type: 'h2', text: 'The complication' },
      { type: 'callout', kind: 'warn', text: 'The sending IP changed between tests — `35.89.44.39` in one, `44.202.169.37` in another. On shared hosting the outbound address rotates. Any delisting conversation must name **the IP that is current at that moment**, and any re-test must re-read the IP from the headers rather than assuming it is unchanged.' },
      { type: 'h2', text: 'The structural answer' },
      { type: 'p', text: 'A shared hosting IP will keep drifting in and out of listings forever. The durable fix is not to send mail that matters from it.' },
      { type: 'steps', items: [
        'Bulk campaigns already go through the mailing list providers, which have their own policed IPs. Those are unaffected by this listing.',
        'Move transactional mail — order confirmations, password resets, form notifications — onto a transactional provider as well.',
        'What remains on the hosting IP is one-to-one human correspondence at low volume, where a marginal score costs very little.',
        'Then re-run a full test and confirm the score has moved for the reason you expected.',
      ]},
      { type: 'h2', text: 'Check the current state', tag: 'live' },
      { type: 'p', text: 'Both IPs from the case are below. Run it and see whether either is listed today.' },
      { type: 'js', name: 'case-recheck.js', height: 220, code: `const ips = ['44.202.169.37', '35.89.44.39'];
const lists = [['bl.spamcop.net','SpamCop'], ['zen.spamhaus.org','Spamhaus ZEN']];

for (const ip of ips) {
  console.log('\\n' + ip);
  const rev = ip.split('.').reverse().join('.');
  for (const [zone, label] of lists) {
    const res = await dns(rev + '.' + zone, 'A');
    const hits = res.answers.map(a => a.data);
    if (hits.length) console.error('   ' + label.padEnd(15) + 'LISTED ' + hits.join(','));
    else console.ok('   ' + label.padEnd(15) + 'clean');
  }
  const ptr = (await dns(rev + '.in-addr.arpa', 'PTR')).answers.map(a => a.data);
  console.info('   PTR            ' + (ptr.join(', ') || 'none'));
}` },
      { type: 'quiz', questions: [
        { q: 'Your shared host\'s IP is on SpamCop. What is the most productive escalation?', options: ['Ask first-line support to delist it', 'Ask whether they monitor and delist shared outbound IPs as a matter of policy', 'Switch registrar', 'Change your DKIM selector'], answer: 1,
          explain: 'Delisting an address you do not own is not something you or first-line chat can action. The useful question is about their process, and it belongs to a team that owns the infrastructure.' },
        { q: 'Why must a delisting request name the current IP?', options: ['Lists expire hourly', 'Shared hosting rotates outbound IPs, so yesterday\'s IP may not be today\'s', 'PTR records change', 'SpamCop requires it'], answer: 1,
          explain: 'The case saw two different sending IPs within days. Work aimed at the wrong address achieves nothing.' },
      ]},
    ],
  },

  {
    id: 'spamassassin',
    group: 'Reputation & filtering',
    title: 'Reading a SpamAssassin score',
    blocks: [
      { type: 'p', text: '**SpamAssassin** is an open-source filter that scores a message against hundreds of rules and adds the results together. It is not what Gmail uses, but it is what most testing tools report, so you need to be able to read its output.' },
      { type: 'callout', kind: 'warn', text: 'The direction of the scale traps people. In SpamAssassin, **a higher score is more spam-like.** Rules that look bad add **positive** points. The default threshold is **+5.0** — at or above that, the message is spam. Negative points are the good ones.' },
      { type: 'record', label: 'a report, annotated', text: `pts  rule name                 description
---- ------------------------- ----------------------------------------
 1.3 RCVD_IN_BL_SPAMCOP_NET    relay listed in bl.spamcop.net   <- BAD, adds points
 0.8 HTML_IMAGE_RATIO_02       image-to-text ratio is high      <- BAD
 0.0 HTML_MESSAGE              message has an HTML part         <- neutral
-0.1 DKIM_VALID                signature verified               <- GOOD, removes points
-0.1 DKIM_VALID_AU             signed by the author domain      <- GOOD
-0.0 SPF_PASS                  sender matches SPF record        <- GOOD
---- -------------------------
 1.9 TOTAL                     under 5.0, so: not spam` },
      { type: 'h2', text: 'Why mail-tester looks different' },
      { type: 'p', text: '**mail-tester.com** presents the same data on its own **10-point** scale, where **10 is perfect** and each problem is shown as a **deduction**. So the same SpamCop rule that adds `+1.3` in SpamAssassin appears in mail-tester as `-1.246` off your ten.' },
      { type: 'callout', kind: 'tip', text: 'When a report shows a **negative** number next to a problem, you are reading a mail-tester style deduction, not a raw SpamAssassin score. Both are describing the same rule pushing you the wrong way. Check which scale you are on before you conclude you have margin.' },
      { type: 'h2', text: 'The rules worth knowing' },
      { type: 'table', head: ['Rule', 'Means', 'Fix'],
        rows: [
          ['`DKIM_VALID_AU`', 'Signed by the author domain. Slightly negative — good.', 'Nothing. This is what you want.'],
          ['`SPF_PASS`', 'Envelope authorised.', 'Nothing.'],
          ['`RCVD_IN_BL_*`', 'A relay in the chain is on a blocklist.', 'See the blocklist topics.'],
          ['`HTML_IMAGE_RATIO_*`', 'Too much image, too little text.', 'Add real text. Never send an image-only campaign.'],
          ['`MISSING_HEADERS`', 'No `To:`, or no `Date:`.', 'Fix the sending code.'],
          ['`URI_*` rules', 'A link domain has a poor reputation.', 'Stop using public URL shorteners; use your own tracking domain.'],
          ['`BAYES_99`', 'The statistical classifier is confident it is spam.', 'Rewrite. Something about this content matches known spam closely.'],
        ]},
      { type: 'h2', text: 'What the score is and is not' },
      { type: 'ul', items: [
        'It is a good check on **content and configuration** hygiene. It catches missing headers, broken authentication and blocklisted relays.',
        'It knows **nothing about your reputation** at Gmail. A perfect ten does not mean you reach the inbox.',
        'It is a snapshot of **one message from one IP at one moment**. Repeat it after any change.',
      ]},
      { type: 'js', name: 'score-arithmetic.js', height: 200, code: `// Convert between the two scales you will see in reports.
const rules = [
  { rule: 'RCVD_IN_BL_SPAMCOP_NET', sa:  1.246 },
  { rule: 'HTML_IMAGE_RATIO_02',    sa:  0.8   },
  { rule: 'DKIM_VALID_AU',          sa: -0.1   },
  { rule: 'SPF_PASS',               sa: -0.001 },
];

const total = rules.reduce((n, r) => n + r.sa, 0);
rules.forEach(r => console.log(
  r.rule.padEnd(24) + 'SpamAssassin ' + String(r.sa).padStart(7) +
  '   mail-tester ' + String(-r.sa).padStart(7)));

console.log('\\nSpamAssassin total :', total.toFixed(3), '(threshold 5.0 — higher is worse)');
console.log('mail-tester score  :', (10 - total).toFixed(1), '/ 10 (higher is better)');
if (total >= 5) console.error('Classified as spam.'); else console.ok('Below the spam threshold.');` },
      { type: 'quiz', questions: [
        { q: 'In SpamAssassin, a rule scoring `+1.3` is…', options: ['Good for you', 'Bad for you', 'Neutral', 'A parse error'], answer: 1,
          explain: 'Positive points move the message towards the spam threshold of 5.0. Negative points are the favourable ones.' },
        { q: 'A tool shows `-1.246` next to a blocklist rule. What scale is that?', options: ['Raw SpamAssassin', 'A mail-tester deduction from 10', 'A DMARC percentage', 'A reputation grade'], answer: 1,
          explain: 'mail-tester starts at 10 and subtracts. The same rule adds +1.246 in raw SpamAssassin output.' },
      ]},
    ],
  },

  {
    id: 'traps-complaints',
    group: 'Reputation & filtering',
    title: 'Spam traps, complaints and feedback loops',
    blocks: [
      { type: 'p', text: 'Three mechanisms tell a receiver that your mail is unwanted. Two of them you can measure. The third you cannot see at all, which is what makes it dangerous.' },
      { type: 'h2', text: 'Complaints' },
      { type: 'p', text: 'A **complaint** is a person pressing Report spam. Measured as a share of delivered mail, it is the strongest single negative signal in deliverability.' },
      { type: 'ul', items: [
        'Under **0.1%** is healthy. That is one complaint per thousand delivered messages.',
        'Over **0.3%** and Gmail and Yahoo consider you in breach of their bulk sender rules.',
        'Google Postmaster Tools is the only place to see your Gmail figure. Your ESP cannot see it.',
      ]},
      { type: 'h2', text: 'Feedback loops' },
      { type: 'p', text: 'A **feedback loop**, or FBL, is an arrangement where a mailbox provider forwards you a copy of each complaint, so you can remove that person immediately. Yahoo, Microsoft, Comcast and others run them. **Gmail does not** — it gives aggregate rates through Postmaster Tools instead.' },
      { type: 'callout', kind: 'tip', text: 'If you send through an ESP, the ESP is normally already enrolled in the loops and unsubscribes complainers automatically. Check that it does. If you send your own mail, enrol yourself — the forms are free.' },
      { type: 'h2', text: 'Spam traps' },
      { type: 'p', text: 'A **spam trap** is an address that exists only to catch senders who mail people who never asked. There are two kinds and they mean very different things.' },
      { type: 'table', head: ['Type', 'What it is', 'What a hit means'],
        rows: [
          ['**Pristine**', 'An address never used by a person and never subscribed anywhere. Published where only a scraper would find it.', '**Severe.** You scraped, bought, or guessed addresses. Listings follow quickly.'],
          ['**Recycled**', 'A real address, abandoned by its owner, reclaimed by the provider after a long dormancy.', '**A hygiene failure.** You are mailing addresses that stopped engaging years ago.'],
          ['**Typo**', 'A common misspelling of a real domain, such as `gmial.com`.', 'Your signup form has no validation and no confirmation step.'],
        ]},
      { type: 'callout', kind: 'warn', text: 'You will never be told you hit a trap. There is no report and no notification. You infer it from a sudden reputation drop or a blocklist entry. This is exactly why list hygiene has to be preventative — by the time you have evidence, the damage is done.' },
      { type: 'h2', text: 'The practices that avoid all three' },
      { type: 'ul', items: [
        '**Confirmed opt-in.** The subscriber clicks a link in a confirmation email before they are added. It removes typo traps, most recycled traps, and malicious signups in one step.',
        '**Never buy, rent or scrape a list.** Pristine traps exist specifically to catch this and there is no safe way to do it.',
        '**Sunset unengaged subscribers.** Someone who has not opened anything in a year is at best worthless and at worst a recycled trap waiting to fire.',
        '**Remove hard bounces immediately.** A permanent failure means the address is gone. Sending again is a hygiene signal in itself.',
        '**Make unsubscribing easier than complaining.** See the List-Unsubscribe topic.',
      ]},
      { type: 'quiz', questions: [
        { q: 'What does a pristine spam-trap hit indicate?', options: ['A stale list', 'Addresses obtained without consent', 'A typo in a signup form', 'A forwarding loop'], answer: 1,
          explain: 'A pristine trap was never subscribed to anything by anybody, so mail can only arrive there through scraping, purchase, or guessing.' },
        { q: 'Which provider does not offer a feedback loop?', options: ['Yahoo', 'Microsoft', 'Gmail', 'Comcast'], answer: 2,
          explain: 'Gmail publishes aggregate spam rates through Postmaster Tools rather than forwarding individual complaints.' },
      ]},
    ],
  },
]
