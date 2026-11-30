# GymPal – new Home page

## Why
The old Home page was confusing: too many things, no obvious main action, and many boxes/labels that looked tappable but weren't.

## Rules
1. Everything on Home is tappable. No decorative boxes, no labels that look like buttons.
2. One main action: the big accent card at the top.
3. Few things: header, main card, 4 tiles, 2 recent rows, bottom bar. Nothing else.
4. Black and white + ONE accent: lime #C6F432, used only as a background fill behind black text (never lime text on white). Keep the meaning colours (green check = done set, amber = safety).
5. Works in dark mode (inverted; the lime card stays lime with black text).
6. Touch targets ≥ 44 px.

## Layout, top to bottom
- Header: date (13 px, grey #666) + "Hi <name>" (28 px bold). Round 44 px Settings button (1 px #E5E5E5 border) on the right.
- Main card: lime, radius 24, ~168 px tall, 20 px padding, the whole card is one link.
  - With a plan: small label "TODAY · DAY 2" (12 px, bold, letter-spaced) / day name e.g. "Lower body" (32 px bold) / "7 exercises · ~70 min" (14 px). Bottom row: underlined "Short version" link on the left, black pill button "▶ Start" on the right (starts today's workout).
  - No plan yet: "NO PLAN YET" / "Build your plan" / "Pick exercises, sets and rest for each day". Bottom row: underlined "or copy an example" (opens the beginner example plans) + black pill "+ Build" (opens the plan editor).
  - Special cases (with a plan): rest day → show the next training day; unfinished workout → "Continue workout"; 45 min with no ticked set → "Still training? · Finish at <time>".
- 2×2 tiles, gap 12: white, 1 px #E5E5E5 border, radius 20, 108 px tall, icon top-left, title (15 px semibold) + grey line (12 px) at the bottom. Same with or without a plan:
  Free workout (Add exercises as you go) · Timer (Countdown · stopwatch) · Intervals (Tabata · EMOM · AMRAP) · Exercises (Find a guide).
- Recent: "Recent" heading + grey "See all" link (→ History). The last 2 workouts/timers as full-width 52 px rows: title + grey "Sat · 68 min", "Repeat ›" on the right. Thin #EEEEEE divider.
- Bottom bar (80 px): Today · Exercises · ( + ) · Plans · History.

## The "+" and the Start now sheet (keep)
- Round black 56 px "+" in the middle of the bottom bar, raised 18 px. It rotates 45° into "×" while the sheet is open.
- The sheet slides up above the bottom bar (top corners radius 28) over a dim background (rgba(0,0,0,.35)); tapping the background closes it.
- Contents: grabber bar; title "Start now" (24 px bold) with a black "Timer" pill on the right; "Today's plan" row (lime, only if a plan exists, shows "Day 2 · Lower body · ~70 min"); "Free workout" row (white, bordered, 64 px rows, radius 16, chevron on the right); grey label "INTERVAL TIMERS"; 3×2 grid of 72 px tiles: Tabata (20 / 10), AMRAP (max rounds), EMOM (every minute), For time (count up), Mix (combine), Saved (favourites).

## Type
Headings: Space Grotesk 700. Body: Inter 400/500/600. Text #111, secondary #666, borders #E5E5E5 / #EEEEEE, background #FFF. If the app already uses other fonts, keep them; the layout and rules matter more.
