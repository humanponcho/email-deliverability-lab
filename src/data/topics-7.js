// Section 7: Sending practice — the operational habits that decide whether
// good authentication turns into good placement.

export const section7 = [
  {
    id: 'warmup',
    group: 'Sending practice',
    title: 'Warming up a domain and an IP',
    blocks: [
      { type: 'p', text: '**Warm-up** means starting small and increasing volume gradually, so a receiver builds a picture of you before you ask it to accept a lot of mail. A new domain or a new IP has no history, and no history is treated as suspicious.' },
      { type: 'callout', kind: 'warn', text: 'The most common way a first campaign fails: a domain that has never sent bulk mail suddenly sends 8,000 messages. Every check passes. Almost all of it lands in spam. Nothing is misconfigured — it is the volume that is wrong.' },
      { type: 'h2', text: 'A workable schedule' },
      { type: 'table', head: ['Day', 'Volume', 'Send to'],
        rows: [
          ['1–2', '50', 'Your most engaged subscribers. People who will open and reply.'],
          ['3–4', '100', 'Still the top of the list.'],
          ['5–7', '500', 'Extend gradually down the engagement ranking.'],
          ['8–10', '1,000', ''],
          ['11–14', '2,500', ''],
          ['15–21', '5,000', 'Watch complaint rate at every step.'],
          ['22+', 'Double every few days', 'Stop increasing the moment placement drops.'],
        ]},
      { type: 'h2', text: 'The rules that make it work' },
      { type: 'ul', items: [
        '**Send to your best subscribers first.** Warm-up is not about volume alone. Early engagement is what builds the reputation; mailing your worst addresses first builds the wrong one.',
        '**Keep it consistent.** Sending daily is better than a large batch once a fortnight. Receivers reward predictability.',
        '**Split by provider.** Gmail, Outlook and Yahoo each judge you separately. Watch them separately.',
        '**Stop when it degrades.** If placement drops, hold at the current volume until it recovers. Do not push through.',
      ]},
      { type: 'h2', text: 'When you need it' },
      { type: 'table', head: ['Situation', 'Warm-up needed?'],
        rows: [
          ['New domain, first ever campaign', '**Yes.** Domain reputation starts at nothing.'],
          ['New dedicated IP', '**Yes.** IP reputation starts at nothing.'],
          ['Moving to a new ESP on a shared pool, same domain', '**Partly.** The domain carries its reputation across; the pool already has its own.'],
          ['Adding a second ESP to an established domain', '**Light.** Ramp the new channel over a week or two.'],
          ['Sending after six months of silence', '**Yes.** Reputation decays. Treat it as new.'],
        ]},
      { type: 'callout', kind: 'case', text: 'Adding Kit and Sender.net to an established domain is the fourth row. The domain has history and both providers run shared pools with existing reputation, so a light ramp over a couple of weeks is enough — but sending the full list on day one from a channel with no history is still a mistake.' },
      { type: 'quiz', questions: [
        { q: 'Who should receive the first messages of a warm-up?', options: ['The whole list', 'The most engaged subscribers', 'The oldest subscribers', 'A purchased seed list'], answer: 1,
          explain: 'Early opens and replies are the positive signals that build the reputation you are asking receivers to grant.' },
        { q: 'Placement drops on day 10 of a warm-up. What do you do?', options: ['Increase volume to push through', 'Hold at the current volume until it recovers', 'Change domain', 'Switch to a dedicated IP'], answer: 1,
          explain: 'A drop means you are ahead of the trust you have earned. Holding lets the receiver catch up; pushing confirms the suspicion.' },
      ]},
    ],
  },

  {
    id: 'subdomains',
    group: 'Sending practice',
    title: 'Subdomain strategy',
    blocks: [
      { type: 'p', text: 'Different kinds of mail deserve different reputations. Sending everything from one domain means a bad marketing campaign can stop password resets from arriving. The fix is to separate the streams onto subdomains.' },
      { type: 'table', head: ['Stream', 'Suggested domain', 'Why'],
        rows: [
          ['Person-to-person mail', '`example.com`', 'The root domain carries the brand and should stay clean.'],
          ['Marketing and newsletters', '`news.example.com`', 'The highest complaint risk. Isolate it.'],
          ['Transactional — receipts, resets', '`mail.example.com`', 'Must arrive. Never share a reputation with marketing.'],
          ['Bulk notifications from an app', '`notify.example.com`', 'High volume, low engagement, separate profile.'],
        ]},
      { type: 'h2', text: 'What separation buys you' },
      { type: 'ul', items: [
        '**Reputation isolation.** A complaint spike on `news.` does not follow your receipts. Receivers score subdomains separately, while the parent still lends some standing to a new one.',
        '**A fresh SPF budget.** Each subdomain has its own record and its own ten lookups. This is the clean answer to the lookup limit.',
        '**Clear diagnosis.** When placement drops you can see immediately which stream is affected.',
        '**Simple DMARC reporting.** Reports are per-domain, so each stream reports separately.',
      ]},
      { type: 'h2', text: 'What each subdomain needs' },
      { type: 'record', label: 'a complete sending subdomain', text: `news.example.com          TXT    "v=spf1 include:sendersrv.com ~all"
sender._domainkey.news    CNAME  dkim.sendersrv.com
news.example.com          MX     10 mail.example.com     # so replies do not bounce

# DMARC is inherited from the parent unless you override it:
_dmarc.news.example.com   TXT    "v=DMARC1; p=quarantine; rua=mailto:reports@example.com"` },
      { type: 'callout', kind: 'warn', text: 'A subdomain inherits the parent **policy** but **not** the parent\'s SPF record or DKIM keys. A subdomain with no SPF record of its own, under a parent at `p=reject`, fails DMARC on every message.' },
      { type: 'h2', text: 'When not to bother' },
      { type: 'p', text: 'Below a few thousand messages a month, splitting streams spreads thin volume across several reputations that never mature. One domain, sending consistently, is better. Split when a stream is large enough to stand on its own, or when a transactional stream is genuinely business-critical.' },
      { type: 'h2', text: 'Inspect a subdomain\'s records', tag: 'live' },
      { type: 'js', name: 'subdomain-audit.js', height: 230, code: `const parent = 'averyhillpublishing.com';
const subs = ['news', 'mail', 'notify', 'em'];

for (const s of subs) {
  const d = s + '.' + parent;
  const spf = (await dns(d, 'TXT')).answers.map(a => a.data).find(x => /^v=spf1/i.test(x));
  const mx  = (await dns(d, 'MX')).answers.length;
  const dm  = (await dns('_dmarc.' + d, 'TXT')).answers.map(a => a.data).find(x => /^v=DMARC1/i.test(x));
  if (!spf && !mx && !dm) { console.log(d.padEnd(34) + 'nothing published'); continue; }
  console.info(d);
  console.log('   SPF  :', spf || 'none — inherits nothing, so DMARC will fail here');
  console.log('   MX   :', mx || 'none — replies bounce');
  console.log('   DMARC:', dm  || 'inherits the parent policy');
}` },
      { type: 'quiz', questions: [
        { q: 'What does a sending subdomain inherit from its parent?', options: ['The SPF record', 'The DKIM keys', 'The DMARC policy', 'All of them'], answer: 2,
          explain: 'Only the policy is inherited, through `p` or `sp`. Authentication records must be published on the subdomain itself.' },
        { q: 'Why do subdomains help with the SPF lookup limit?', options: ['Subdomain lookups are cheaper', 'Each name has its own record and its own budget of ten', 'SPF ignores subdomains', 'They allow two SPF records'], answer: 1,
          explain: 'The limit is per evaluation, and each subdomain is evaluated against its own record.' },
      ]},
    ],
  },

  {
    id: 'list-hygiene',
    group: 'Sending practice',
    title: 'Consent, bounces and sunsetting',
    blocks: [
      { type: 'p', text: 'List quality decides more of your deliverability than any DNS record. A clean list of 2,000 engaged people outperforms 20,000 addresses of unknown origin, at every provider, permanently.' },
      { type: 'h2', text: 'Getting consent right' },
      { type: 'table', head: ['Method', 'What happens', 'Verdict'],
        rows: [
          ['**Confirmed opt-in** (double opt-in)', 'They subscribe, then click a link in a confirmation email.', '**Best.** Removes typos, bots and malicious signups before they can hurt you.'],
          ['**Single opt-in**', 'They subscribe and are added immediately.', 'Workable with validation and a welcome sequence. Riskier.'],
          ['**Pre-ticked boxes**', 'Consent assumed unless they object.', 'Not valid consent under UK and EU GDPR. Avoid.'],
          ['**Purchased or scraped**', 'You never met these people.', '**Never.** It is how you hit pristine traps and get listed.'],
        ]},
      { type: 'callout', kind: 'tip', text: 'Confirmed opt-in loses maybe 20% of signups at the door and saves far more than that in reputation. The people who do not confirm were never going to open anything.' },
      { type: 'h2', text: 'Bounces' },
      { type: 'table', head: ['Type', 'Meaning', 'Action'],
        rows: [
          ['**Hard bounce** (5xx)', 'Permanent. The address does not exist.', 'Remove **immediately**, after the first one.'],
          ['**Soft bounce** (4xx)', 'Temporary. Mailbox full, server down, greylisting.', 'Retry. Remove after several consecutive failures.'],
          ['**Block** (5xx with a policy reason)', 'The receiver refused you, not the address.', 'Read the message. This is a reputation problem, not a list problem.'],
        ]},
      { type: 'callout', kind: 'warn', text: 'Keep the hard bounce rate under **2%**. Above that, receivers conclude you are working from a list you did not build, and the conclusion is usually correct.' },
      { type: 'h2', text: 'Sunsetting' },
      { type: 'p', text: '**Sunsetting** means removing subscribers who have stopped engaging. It feels like throwing away an audience. It is the highest-return action available to most senders.' },
      { type: 'steps', items: [
        'Define inactive. A common threshold is no open and no click in **six months**, or a year for an infrequent newsletter.',
        'Run a short **re-engagement** sequence — two or three messages asking directly whether they still want to hear from you.',
        'Remove everyone who does not respond. Do not keep them "just in case".',
        'Repeat quarterly, so it never becomes a large one-off cut.',
      ]},
      { type: 'p', text: 'Old addresses are where recycled spam traps live. An address abandoned three years ago may now belong to the mailbox provider, and mailing it is a direct signal that you do not clean your list.' },
      { type: 'h2', text: 'Consent and the law' },
      { type: 'ul', items: [
        '**UK and EU GDPR / PECR** — marketing mail needs consent or a narrow "soft opt-in" for existing customers of similar products. Record when and how consent was given.',
        '**CAN-SPAM (US)** — no prior consent required, but a working unsubscribe, a physical postal address, and honest headers are mandatory.',
        '**CASL (Canada)** — express or implied consent, with strict record-keeping.',
        'Whatever the jurisdiction, the deliverability answer is the same: mail people who asked, and stop when they stop wanting it.',
      ]},
      { type: 'quiz', questions: [
        { q: 'When should a hard bounce be removed?', options: ['After three attempts', 'Immediately, after the first', 'At the next quarterly clean', 'Never — it may recover'], answer: 1,
          explain: 'A 5xx bounce is permanent. Sending again is a hygiene signal that costs reputation for no possible gain.' },
        { q: 'Why remove subscribers who never open?', options: ['They cost money', 'They dilute engagement signals and may be recycled spam traps', 'They complain most', 'They break DKIM'], answer: 1,
          explain: 'Receivers judge the ratio of engaged to unengaged recipients, and long-abandoned addresses are exactly what gets reclaimed as traps.' },
      ]},
    ],
  },

  {
    id: 'content-signals',
    group: 'Sending practice',
    title: 'Content signals that move the score',
    blocks: [
      { type: 'p', text: 'Content matters least of the three receiver questions, and it is where most people start. Work through it **after** authentication and list quality, not before.' },
      { type: 'h2', text: 'What genuinely affects filtering' },
      { type: 'table', head: ['Signal', 'Why it matters', 'What to do'],
        rows: [
          ['**Link domain reputation**', 'A link to a domain with a poor history taints the message.', 'Use your own domain. Avoid public shorteners like `bit.ly` entirely.'],
          ['**Tracking domain**', 'A shared ESP click-tracking domain carries every customer\'s reputation.', 'Configure a **custom tracking domain** on your own subdomain.'],
          ['**Image-to-text ratio**', 'An image-only message hides its content from filters, which is what spammers do.', 'Always include real text. Never send a single large image.'],
          ['**HTML quality**', 'Broken tags, hidden text, white-on-white text.', 'Use your ESP\'s templates. Do not paste from a word processor.'],
          ['**Plain-text alternative**', 'A missing text part is a mild negative.', 'Send `multipart/alternative`. Most ESPs do this automatically.'],
          ['**Attachments**', 'Executables and macro documents are blocked or scored heavily.', 'Link to files instead of attaching them.'],
          ['**From name and address consistency**', 'Changing them constantly prevents recognition.', 'Pick one and keep it for years.'],
        ]},
      { type: 'h2', text: 'What matters less than people think' },
      { type: 'ul', items: [
        '**"Spam words".** The idea that writing "free" sends you to spam is a decade out of date. Bayesian classifiers judge the whole message against your own sending history, not a word list.',
        '**Exclamation marks and capitals.** Mildly scored at extremes. Not the reason your campaign failed.',
        '**Message length.** Not a factor on its own.',
        '**Sending time.** Affects opens, not filtering.',
      ]},
      { type: 'callout', kind: 'tip', text: 'The highest-value content change most senders can make is a **custom tracking domain**. It moves every link in your campaign off a shared domain and onto one whose reputation is yours. Every major ESP supports it; it is usually one CNAME.' },
      { type: 'h2', text: 'Subject lines and the preheader' },
      { type: 'ul', items: [
        'Say what is in the message. Curiosity gaps and false urgency produce opens and then complaints, and the complaint costs more than the open earned.',
        'Never fake a reply with `Re:` or a forward with `Fwd:`. Both are explicitly scored, and both make people feel deceived.',
        'Set the **preheader** — the preview text after the subject. Left unset, clients show "View this email in your browser", which wastes the most valuable line you have.',
      ]},
      { type: 'h2', text: 'Check where your links point' },
      { type: 'js', name: 'link-domains.js', height: 220, code: `// Paste the hrefs from a campaign and see which domains you are borrowing.
const links = [
  'https://bit.ly/3xYzAbc',
  'https://track.sendersrv.com/c/2841/abc',
  'https://links.averyhillpublishing.com/c/2841/abc',
  'https://averyhillpublishing.com/shop',
];

for (const url of links) {
  const host = new URL(url).hostname;
  const mine = host.endsWith('averyhillpublishing.com');
  const shortener = /bit\\.ly|tinyurl|t\\.co|goo\\.gl|ow\\.ly/.test(host);
  if (shortener) console.error(host.padEnd(34) + 'public shortener — shared reputation, often blocked');
  else if (mine) console.ok(host.padEnd(34) + 'your own domain');
  else console.warn(host.padEnd(34) + "provider's shared domain — set up a custom tracking domain");
}` },
      { type: 'quiz', questions: [
        { q: 'Which content change usually helps most?', options: ['Removing the word "free"', 'A custom tracking domain', 'Shorter subject lines', 'Sending in the morning'], answer: 1,
          explain: 'It moves every link off a domain shared with other senders and onto one whose reputation you control.' },
        { q: 'Why is an image-only message a problem?', options: ['Images are large', 'Filters cannot read the content, which is what spammers rely on', 'Images break DKIM', 'Images are stripped'], answer: 1,
          explain: 'Hiding all the text inside an image is a known evasion technique, so the pattern itself scores against you.' },
      ]},
    ],
  },

  {
    id: 'transactional-split',
    group: 'Sending practice',
    title: 'Keeping transactional and marketing apart',
    blocks: [
      { type: 'p', text: '**Transactional** mail is triggered by something a person did: a receipt, a password reset, an order confirmation, a form notification. **Marketing** mail is sent because you decided to send it. They have opposite risk profiles and should never share a channel.' },
      { type: 'table', head: ['', 'Transactional', 'Marketing'],
        rows: [
          ['Expectation', 'The recipient is waiting for it.', 'The recipient tolerates it.'],
          ['Complaint rate', 'Near zero.', 'The main risk you manage.'],
          ['Cost of failure', '**Severe.** A lost password reset blocks an account.', 'A missed campaign.'],
          ['Volume', 'Steady, tied to activity.', 'Spiky, tied to your calendar.'],
          ['Consent', 'Implied by the action.', 'Explicit, and revocable.'],
        ]},
      { type: 'h2', text: 'How to separate them' },
      { type: 'ul', items: [
        '**Different subdomains.** `mail.example.com` for transactional, `news.example.com` for marketing.',
        '**Different providers.** Postmark, SES and Mailgun are built for transactional volume and latency. Kit, Sender.net and Mailchimp are built for campaigns.',
        '**Different DKIM selectors**, which follows automatically from using different providers.',
        '**Never mix content.** A receipt with a promotional banner is a marketing message wearing a receipt\'s clothes, and it inherits the complaint risk.',
      ]},
      { type: 'callout', kind: 'warn', text: 'Sending transactional mail from a shared web-hosting mail server is the pattern that breaks quietly. Password resets arrive slowly or not at all, users assume the account is broken, and nobody reports it as an email problem.' },
      { type: 'h2', text: 'Where does the website contact form fit?' },
      { type: 'p', text: 'Form notifications are transactional. Two rules keep them out of trouble:' },
      { type: 'steps', items: [
        'Send **from your own domain**, never from the visitor\'s address. Sending as `visitor@gmail.com` from your web server fails their SPF and their DMARC, and forges a stranger\'s identity.',
        'Put the visitor\'s address in **`Reply-To:`** instead. Replying then works exactly as intended, and nothing is forged.',
      ]},
      { type: 'record', label: 'the right shape for a form notification', text: `From: Website Contact <forms@averyhillpublishing.com>   # you, always
Reply-To: Jane Visitor <jane@gmail.com>                 # the visitor
To: kat@averyhillpublishing.com
Subject: New enquiry from the contact form` },
      { type: 'callout', kind: 'case', text: 'This is a common source of surprise entries in a first month of DMARC reports: a contact form quietly sending as visitors\' domains from the web host\'s IP. It shows up as unaligned SPF failures from an IP you half recognise.' },
      { type: 'quiz', questions: [
        { q: 'A website form should send from which address?', options: ['The visitor\'s address', 'Your own domain, with the visitor in Reply-To', 'noreply@gmail.com', 'The web host\'s domain'], answer: 1,
          explain: 'Sending as the visitor forges their domain and fails their DMARC. `Reply-To` gives the same convenience with none of the forgery.' },
        { q: 'Why separate transactional from marketing mail?', options: ['To reduce cost', 'So a marketing complaint spike cannot block password resets', 'To satisfy SPF', 'To enable BIMI'], answer: 1,
          explain: 'They share a reputation if they share a channel, and the transactional stream is the one that must not fail.' },
      ]},
    ],
  },
]
