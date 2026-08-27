# Visual System — Email Deliverability Lab

How to write CSS for this project. It covers the design tokens, the colour
rules, and the contrast floor every colour must clear.

For *what* the project is, read [README.md](README.md).

## Where this came from

This app is the fifth to join a family of study labs that share one
**paper/phosphor token system**. The reference implementation is
`docker-questionnaire-lab`; the siblings are `dev-questionnaire-lab`,
`ci-cd-questionnaire-lab-` and `postgresql-prisma-questionnaire-lab`.

Surfaces, ink scale, type, geometry and signal colours are **family values**.
Do not retune them here. The four labs plus this one must read as one system.

One thing is this app's own: **the accent hue**. See
[`--signal-note` is the accent](#signal-note-is-the-accent).

## Design tokens

Every colour lives in one `:root` block at the top of
[src/styles.css](src/styles.css). A **token** is a CSS custom property — a named
value you write once and reference everywhere with `var()`.

Every token uses `light-dark()`. That CSS function takes two values. The browser
picks the first on a light background and the second on a dark one. The page
declares `color-scheme: light dark`, so it follows the reader's operating system
setting. There is no in-app theme switch.

```css
--g3: light-dark(#3a3a34, #b8b7b0);   /* one declaration, both schemes */
```

### Token families

| Family | Meaning | Members |
| --- | --- | --- |
| Background scale | Surfaces, base → most raised | `--black`, `--deep`, `--panel`, `--glass`, `--g0` |
| Ink scale | Foreground, strongest → faintest | `--g1` … `--g5` |
| Signal | State and accent colour | `--signal-ok`, `--signal-err`, `--signal-warn`, `--signal-err-deep`, `--signal-note` |
| Wash | Translucent settled-state fills | `--wash-ok`, `--wash-err` |
| Overlay | Dark-scheme atmosphere | `--overlay-vignette` |
| Bloom | Glow colours, transparent on paper | `--bloom-30`, `--bloom-50` |
| Glow helpers | Ready-made shadow values | `--glow-sm`, `--glow-md`, `--glow-lg` |
| Type | Font stacks | `--mono`, `--display`, `--body` |
| Aliases | Names read by inline JSX styles | `--ink-faint` |

### The ink scale is ordinal

`--g1` always means "strongest ink". On paper it is near-black. On a dark screen
it is near-white. Pick a token by its **rank**, never by the colour it happens to
be in the scheme you are looking at.

```css
/* ✅ Do */
.topic-title { color: var(--g1); }

/* ❌ Don't — this breaks the moment the scheme flips */
.topic-title { color: #0d0d0a; }
```

Any hard-coded colour outside `:root` is a bug. This app has no exceptions —
unlike the dev lab, it renders no student-authored markup, so there is no
untokenised preview surface.

### Glows erase themselves on paper

The `--bloom-*` tokens are fully transparent in the light scheme. Paper emits no
light, so a glow built from them renders as nothing — with no
`@media (prefers-color-scheme)` rule anywhere. Build new glow effects the same
way. Compose them from `--bloom-*`; do not write a scheme override.

### JSX aliases

One inline `style` attribute in [Quiz.jsx](src/components/Quiz.jsx) names a CSS
variable directly. `--ink-faint` is an alias for `--g4` and exists only to keep
that call site working. Delete it only when you delete the inline style that
reads it.

## Signal colours

Analyser findings, log levels and quiz feedback **encode information in colour**.
Removing the colour would remove the information — a findings list is a column
of one-line verdicts, and severity is carried by nothing else.

| Token | Meaning | Used by |
| --- | --- | --- |
| `--signal-ok` | Pass, correct, healthy | `✓` findings, quiz correct answer, completion tick, `tip` callout, the green dot |
| `--signal-err` | Fail, wrong, blocking | `✕` findings, quiz wrong answer, `warn` callout, the red dot |
| `--signal-warn` | Caution | `⚠` findings, the `case` callout rule, the amber dot |
| `--signal-err-deep` | A firmer red, **shapes only** | The traffic-light dots. See below. |
| `--signal-note` | Information **and** the accent | See below |

### `--signal-note` is the accent

This one token does two jobs. It marks informational findings, and it is also the
magenta accent used across the whole interface:

- Brand dot, progress bar fill, active sidebar item and its number
- Section eyebrows, quiz headings, prose bullets, numbered-step counters
- Inline code, callout code, quiz-explanation code, table code
- The DNS query bar's fixed prefix and the identity-triple values
- The `▶ Run` / `▶ Look up` button fill, Prev/Next hover border
- Home hero emphasis and card numbers

**Both of its values are the same colour.** Hue 322°, saturation 42%. Only the
lightness differs — 29% on paper, 65% on a dark screen.

```css
--signal-note: light-dark(#692b52, #cb80b0);
```

#### Why this hue

The family standardises the *system*, not the brand. Each lab keeps its own hue
at the system's saturation of 42%, so the labs read as one family with several
identities: same surfaces, same ink, same type, same geometry, one hue apart.

This app is the fifth, so it takes a hue no sibling holds:

| Lab | Hue |
| --- | --- |
| `postgresql-prisma-questionnaire-lab` | 171° teal |
| `docker-questionnaire-lab` | 208° blue |
| `ci-cd-questionnaire-lab-` | 264° violet |
| **`email-deliverability-lab`** | **322° magenta** |
| `dev-questionnaire-lab` | 37° amber |

322° is 58° from the nearest sibling and 49° from `--signal-err`. That second
distance is the one that matters here: an error red and the accent appear side by
side in every analyser panel, and a magenta closer to red would collapse into it
at 12.5px.

The saturation is not negotiable. 42% puts the accent in the same register as
`--signal-ok` and `--signal-warn`, so an accent chip and a status chip look like
they belong to the same instrument.

**If you retune this token, move the lightness only.** Keep the hue and the
saturation locked.

#### Why the phosphor side is lighter than its siblings

The sibling labs put their accent at 60% lightness on the dark side. This one
sits at 65%, and that is deliberate.

Perceived luminance is not HSL lightness. The eye is far less sensitive at 322°
than at amber or teal, so the same nominal lightness measures materially darker.
At 60% this accent reached only **3.97:1** against `--g0`, the inline-code chip —
below the 4.5:1 floor. 65% is the lightness this hue needs to clear it, and it
measures 4.71:1.

The lesson generalises: when a new lab joins the family, **derive the lightness
pair from the auditor**, never by copying a sibling's number.

### Why there are two reds

`--signal-err` carries **text** — failing findings and the ✗ on a wrong answer.
Text needs 4.5:1. On this near-black dark ground that floor pushes the red up to
lightness 59%, which is **lighter** than `--signal-warn` at 53%. Side by side at
8px the two stop reading as red and orange, and start reading as two oranges.

A shape only needs 3:1. `--signal-err-deep` spends that headroom to drop back to
52% — below the warning again — at the same hue and saturation.

Use it only where the red sits **next to** the warning colour. Today that is the
traffic-light dots and nothing else. A lone red rule with no orange near it stays
on `--signal-err`, so the two reds do not drift apart for no reason.

## The four callout kinds

The callout variants map one-to-one onto the four signal colours, so a reader who
has learnt the finding colours already knows the callout rules.

| Kind | Left rule | Means |
| --- | --- | --- |
| *(none)* | `--signal-note` | A note. |
| `tip` | `--signal-ok` | Do this. |
| `warn` | `--signal-err` | Do not do this. |
| `case` | `--signal-warn` | A passage from the real handover the lab is built on. |

## The contrast floor

Text must reach **4.5:1** against the background behind it. That is the WCAG AA
threshold for body text. Shapes that carry meaning without text — the
traffic-light dots, a border — need **3:1**.

**Measure against the surface the text actually lands on, not the page
background.** The signal tokens do not all sit on the same surface:

| Token | Surfaces its text lands on | Darkest case |
| --- | --- | --- |
| `--signal-ok` | `--deep`, `--panel`, `--glass`, `--wash-ok` over `--glass` | the wash |
| `--signal-err` | `--panel`, `--glass`, `--wash-err` over `--glass` | the wash |
| `--signal-warn` | `--panel`, `--glass` | `--panel` |
| `--signal-err-deep` | `--g0` — shape, judged at 3:1 | `--g0` |
| `--signal-note` | `--black`, `--panel`, `--glass`, `--g0` | `--g0` |

`--g0` is the inline-code chip, the table header row and the record-type control
in the DNS query bar. Three ink ranks land there: `--g2` on `.dns-type`, `--g3`
on `.tbl th` and `.dns-fixed`, and `--signal-note` on inline code.

### `--g4` may not sit on `--g0`

`--g4` is the instrument-label rank, and it is used on `--black`, `--deep`,
`--panel` and `--glass` throughout. It reaches only **3.98:1** on `--g0` in the
light scheme and **3.82:1** in the dark one.

The ink scale is a family value, so the fix is not to retune `--g4`. It is to
move the label one rank up. `.dns-fixed` therefore takes `--g3` where every other
instrument label in the app takes `--g4`. If you add another label on `--g0`, do
the same.

The washes are translucent, so composite them over the surface they sit on
before measuring. Here that is `--glass`, the ground under an answered quiz row:

| Wash | Light | Dark |
| --- | --- | --- |
| `--wash-ok` over `--glass` | `#d8ddd3` | `#1a2922` |
| `--wash-err` over `--glass` | `#e6d8d3` | `#2c1e1c` |

The `▶ Look up` button is the one place a surface token becomes foreground: its
label is `--black` on a `--signal-note` fill. That pairing measures 8.81:1 on
paper and 5.67:1 on phosphor.

To raise a value, move its lightness toward the opposite end of its scheme —
darker on paper, lighter on screen. **Leave the hue and the saturation alone.**
They are what make a status read as the same status in both schemes.

### The auditor does this for you

[tools/contrast-audit.py](tools/contrast-audit.py) reads the token values
straight from the stylesheet, composites the washes, and checks every pairing.
It exits 0 on a clean sheet and 1 with lightness-only fixes otherwise.

```bash
python3 tools/contrast-audit.py src/styles.css
```

The `PLAN` block near the top of that file maps each token to the surfaces its
text lands on. **That map is declared by hand on purpose** — which surface a
colour sits on is a fact about the markup, not something you can infer from CSS.
If you add a component that puts a signal colour on a new surface, add it to
`PLAN` in the same commit. A token listed against a surface it never touches
reports a failure that does not exist.

## Type

Three families, each with a fixed job and a generic fallback. The fallback
matters: if the Google Fonts CDN is blocked, the page degrades to a sane face
instead of dropping to Times.

| Token | Family | Job |
| --- | --- | --- |
| `--mono` | Share Tech Mono | DNS records, headers, code, instrument labels |
| `--display` | Orbitron | Headings, brand |
| `--body` | Rajdhani | Prose and interface copy |

The fonts are loaded by a `<link>` in [index.html](index.html), not by an
`@import` in the stylesheet. An `@import` blocks the CSS parse until it
resolves, and `preconnect` cannot help it.

Rajdhani is condensed, so `body` sets 16px rather than 15px to hold a readable
line. Instrument labels run at 8–10px on purpose. `body` sets
`text-size-adjust: 100%` to stop iOS Safari inflating them, which would break the
fixed-width columns in the sidebar and the record rows.

### Long values must break, not scroll

A DKIM public key is several hundred characters with no spaces. A DoH answer
row and an identity value both set `word-break: break-all` so the value wraps
inside the panel instead of forcing the page to scroll sideways. Reference
tables cannot wrap that way, so `.tbl-wrap` gives them their own
`overflow-x: auto` box. **The page body must never scroll horizontally.**

## Stylesheet organisation

[src/styles.css](src/styles.css) reads top to bottom in dependency order:

1. Design tokens (`:root`)
2. Reset, then base (`html`, `body`)
3. Phosphor vignette
4. Layout shell, progress bar, sidebar navigation
5. Main column, headings, prose, numbered procedures, reference tables, callouts
6. Components — playground shell, buttons, editors and output
7. This app's own instruments — DNS query bar, answer rows, identity triple
8. Static code block, quiz
9. Footer navigation, then home screen
10. Animations, then responsive rules

Each section opens with a banner comment padded to the same width:

```css
/* ── WIDGET CARD ───────────────────────────────────────────── */
```

Put a new component in a new banner section, near related components. Do not
append to the bottom of the file by default — the bottom is reserved for
animations and responsive rules.

## Comments

Write the comment that explains **why**, not what. The declaration already says
what. A reader who wants to change a value needs to know what constraint the
current value satisfies, so they know whether their change breaks it.

```css
/* ✅ Do — records the constraint */
/* ch scales with the rendered font, so the column survives
   browser minimum-font-size / text-only-zoom inflation */
min-width: 3ch;

/* ❌ Don't — restates the code */
/* set minimum width to 3 characters */
min-width: 3ch;
```

## Checklist before you commit CSS

- [ ] No hard-coded colour outside `:root`.
- [ ] Ink tokens picked by rank, not by appearance.
- [ ] Nothing new put `--g4` on `--g0`.
- [ ] `PLAN` in `tools/contrast-audit.py` updated if a colour landed on a new
      surface.
- [ ] `python3 tools/contrast-audit.py src/styles.css` exits 0.
- [ ] Glow effects composed from `--bloom-*`, not from a scheme override.
- [ ] Wide content scrolls in its own box; the page body does not.
- [ ] `npm run build` passes.
- [ ] Checked in both schemes by toggling the operating system appearance.
