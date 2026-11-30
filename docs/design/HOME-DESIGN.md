# GymPal – new Home page

Mockup: `docs/design/home-mockup.html` (visual reference, not code to copy). Build the real Home screen in the app's own structure and styles.

## Why the change
The old Home was confusing: too many things, no obvious main action, and boxes and labels that looked tappable but weren't.

## Rules
1. **Everything on Home is tappable.** No decorative boxes, no labels that look like buttons.
2. **One main action:** the big accent card at the top.
3. **Few things:** header, main card, 4 tiles, 2 recent rows, bottom bar. Nothing else.
4. **Black and white + ONE accent**, lime `#C6F432`, used only as a background fill behind black text (never lime text on white). Keep the meaning colours (green check = done set, amber = safety).
5. **Dark mode:** inverted. The lime card stays lime with black text.
6. **Touch targets** at least 44 px.

## Layout (top to bottom)

**Header.** Date (13 px, grey #666) and "Hi <name>" (28 px, bold). Round Settings button on the right (44 px, 1 px #E5E5E5 border).

**Main card.** Lime, radius 24, about 168 px tall, 20 px padding. The whole card is one link.
- With a plan: label `TODAY · DAY 2` (12 px, bold, letter-spaced) / day name, e.g. "Lower body" (32 px, bold) / "7 exercises · ~70 min" (14 px). Bottom row: underlined "Short version" on the left, black pill "▶ Start" on the right (starts today's workout).
- No plan yet: `NO PLAN YET` / "Build your plan" / "Pick exercises, sets and rest for each day". Bottom row: underlined "or copy an example" (opens the beginner example plans) and a black pill "+ Build" (opens the plan editor).
- Special cases (with a plan): rest day shows the next training day. Unfinished workout shows "Continue workout". 45 min with no ticked set shows "Still training? · Finish at <time>".

**Tiles.** 2×2, gap 12. White, 1 px #E5E5E5 border, radius 20, 108 px tall. Icon top-left, title (15 px, semibold) and a grey line (12 px) at the bottom.
- Free workout: Add exercises as you go
- Timer: Countdown · stopwatch
- Intervals: Tabata · EMOM · AMRAP
- Exercises: Find a guide

**Recent.** "Recent" heading with a grey "See all" link (goes to History). The last 2 workouts/timers as full-width 52 px rows: title and a grey line such as "Sat · 68 min", "Repeat >" on the right, thin #EEEEEE divider.

**Bottom bar** (80 px): Today · Exercises · ( + ) · Plans · History.

## The "+" and the Start now sheet (keep)
- Round black "+" (56 px) in the middle of the bottom bar, raised 18 px. It rotates 45° into "×" while the sheet is open.
- The sheet slides up above the bottom bar (top corners radius 28) over a dim background `rgba(0,0,0,.35)`. Tapping the background closes it.
- Contents: grabber bar. Title "Start now" (24 px, bold) with a black "Timer" pill on the right. "Today's plan" row (lime; only if a plan exists; "Day 2 · Lower body · ~70 min"). "Free workout" row (white, bordered). Rows are 64 px tall, radius 16, chevron on the right. Grey label "INTERVAL TIMERS". 3×2 grid of 72 px tiles: Tabata (20 / 10), AMRAP (max rounds), EMOM (every minute), For time (count up), Mix (combine), Saved (favourites).

## Type and tokens
- Headings: Space Grotesk 700. Body: Inter 400/500/600. If the app already uses other fonts, keep the app's fonts.
- Text #111, secondary #666, borders #E5E5E5 / #EEEEEE, background #FFF.
