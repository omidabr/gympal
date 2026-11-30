# GymPal – new Home page (design brief)

Mockup: `docs/design/home-mockup.html` (open it in a browser; buttons at the top switch between "With a plan" and "No plan yet"; tap the black "+" to open the Start now sheet).
The mockup is a **visual reference**, not code to copy. Build the real Home screen in the app's own structure and styles.

## Why the change
The old Home page was confusing: too many things, no obvious main action, and lots of boxes and labels that looked tappable but weren't.

## Rules
1. **Everything on Home is tappable.** No decorative boxes, no labels that look like buttons. Every card, tile and row opens something.
2. **One main action**, the big accent card at the top.
3. **Few things.** Header, main card, 4 tiles, 2 recent rows, bottom bar. Nothing else.
4. **Black and white + one accent.** The accent is lime `#C6F432`, used only as a background fill behind black text (never lime text on white, which has too little contrast). Keep the existing meaning colours (green check for done sets, amber for safety).
5. Must work in dark mode (inverted black/white; the lime card stays lime with black text).
6. Touch targets are at least 44 px.

## Layout (top to bottom)
| Part | With a plan | No plan yet |
|---|---|---|
| Header | Date (small, grey) + "Hi <name>" (bold). Round Settings button on the right. | same |
| Main card (lime, radius 24, ~168 px) | `TODAY · DAY 2` / day name, e.g. "Lower body" / "7 exercises · ~70 min" / black **Start** pill → starts today's workout. Underlined "Short version" link. | `NO PLAN YET` / "Build your plan" / "Pick exercises, sets and rest for each day" / black **Build** pill → plan editor. Underlined "or copy an example" → beginner example plans. |
| Main card, special cases | Rest day → shows the next training day. Unfinished workout → "Continue workout". 45 min with no ticked set → "Still training? · Finish at <time>". | – |
| 2×2 tiles (white, 1 px #E5E5E5 border, radius 20, icon + title + grey line) | Free workout (Add exercises as you go) · Timer (Countdown · stopwatch) · Intervals (Tabata · EMOM · AMRAP) · Exercises (Find a guide) | same |
| Recent | "Recent" + "See all" (→ History). Last 2 workouts/timers, each a full-width row with "Repeat ›" | same (shows quick workouts) |
| Bottom bar | Today · Exercises · **( + )** · Plans · History | same |

## The "+" and the Start now sheet (kept)
- Round black "+" in the middle of the bottom bar, raised. It turns into "×" (rotates 45°) while the sheet is open.
- The sheet slides up above the bottom bar, with a dim background (tap it to close).
- Contents: title "Start now" + black **Timer** pill on the right; **Today's plan** row (lime, only if a plan exists); **Free workout** row; "INTERVAL TIMERS" label; 3×2 grid: Tabata, AMRAP, EMOM, For time, Mix, Saved.

## Type and tokens used in the mockup
- Headings: Space Grotesk 700 (name 28 px, card title 32 px, sheet title 24 px). Body: Inter 400/500/600.
- Text #111, secondary #666, borders #E5E5E5 / #EEEEEE, background #FFF.
- If the app already uses other fonts, keep the app's fonts. The layout and rules matter more than the exact fonts.
