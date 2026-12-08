# GymPal design system

## Principles
1. One main action per screen (the lime hero card OR one black button).
2. Fill = tappable. Tappable tiles/rows/set rows have a grey fill (+ chevron where it opens something). Information is plain text with no box, border or chevron. Never put a box around something that can't be tapped.
3. Built for the gym: one hand, sweaty fingers. 48 px minimum targets, 56 px for anything used mid-set, ≥ 8 px between targets.
4. Same thing, same look everywhere: only use the tokens and components below. If something new is needed, add it here first.

## Tokens (CSS custom properties; dark values under prefers-color-scheme: dark)
Colour            light     dark      use
--bg              #ffffff   #0b0b0b   page background (layer 0)
--surface-tap     #f2f2f2   #1c1c1c   fill of tappable tiles, list groups, set rows (layer 1)
--surface-pressed #e3e3e3   #2a2a2a   pressed state
--surface-elevated #ffffff  #1a1a1a   sheets (lighter than bg in dark mode)
--ink             #111111   #f5f5f5   text, primary button fill
--on-ink          #ffffff   #111111   text on ink
--muted           #5e5e5e   #a3a3a3   secondary text
--line            #e3e3e3   #2e2e2e   decorative dividers only
--control-border  #8a8a8a   #7a7a7a   input borders (3:1)
--accent          #c6f432   #c6f432   lime: hero card, active-tab pill, Undo. Always with black text; never lime text on white
--on-accent       #111111   #111111
--success         #1f8a4c   #4cc97a   done sets only (check icon inside uses --bg)
--warning         #b25e00   #ffb547   safety notes and pain flag only
--scrim           rgba(0,0,0,.4) rgba(0,0,0,.6)
Shadow: --shadow-float 0 6px 20px rgba(0,0,0,.18) (dark .6) for the Start button and toasts only; --shadow-sheet 0 -8px 32px rgba(0,0,0,.16) (dark .6) for sheets only. No other shadows or gradients.
Space: --space-1 4px, -2 8px, -3 12px, -4 16px, -5 20px (page margins, card padding), -6 24px (between sections), -8 32px.
Radius: --radius-sm 12px (inputs, set rows), --radius-md 16px (tiles, list groups), --radius-lg 24px (hero card, sheet top), --radius-full 999px (all buttons).
Size: --target-min 48px, --target-gym 56px, --tabbar-height 64px (+ env(safe-area-inset-bottom)), icons 24px / 1.8 stroke, outlined (filled only for the active tab).
Type: Space Grotesk 700 for numeric-xl 56/60 (timers, current weight), title-lg 28/34 (one per screen), title-md 20/26 (card/sheet titles, weight & reps). Inter for body 15/22 400, body-strong 15/22 600, label 13/18 600, caption 12/16 400 (muted). Numbers always font-variant-numeric: tabular-nums. Nothing below 12px.

## Layers
0 page (--bg) → 1 tappable content (--surface-tap) → 2 floating: Start button, toasts (--shadow-float) → 3 sheet over --scrim (--shadow-sheet).

## Components
- Button: primary = --ink pill with --on-ink label (max ONE per screen); secondary = --surface-tap pill; text = underlined. Height 48 (56 in workouts). Labels start with a verb. Destructive actions are text buttons with an icon, never primary. Every button: pressed state (scale .97 + darker fill) and a 2px --ink focus ring.
- [2] StartButton: the "+" is a floating button, NOT part of the tab bar: --ink, 56px tall, --shadow-float, 16px above the tab bar and 16px from the right. On Home it reads "+ Start", elsewhere just "+". Tap opens the Start now sheet; the icon rotates 45° into × while open. Hidden during an active workout; then a round Timer button (same size and place) opens the general timer sheet instead, except on the workout page, which has a "Timer" button in its header.
- [2] TabBar: 4 tabs only: Today · Exercises · Plans · History. (If [2] is not used, keep the "+" in the middle of the bar but apply all the other tab rules.)
- TabBar rules: 64px + safe area, top 1px --line. Every tab = icon + one-word label. Active: filled icon on a 56×30 --accent pill, bold --ink label. Inactive: outlined icon, --muted label. Tapping the active tab scrolls to top. Never hide or disable tabs.
- TapCard (Home hero): --accent, --radius-lg, padding 20, min 176px tall; eyebrow (12px caps), title-lg, one meta line, black Start pill bottom right; the whole card is one link. One per screen.
- Tile: --surface-tap fill, NO border, --radius-md, padding 16, min 108px, icon top-left, small --muted chevron top-right, title body-strong, subline caption. Pressed: --surface-pressed. Grids of 2 or 4.
- ListRow: rows inside one --surface-tap group (--radius-md), 1px --line dividers inset 16px, min 56px, trailing chevron = opens; trailing word ("Repeat ›") = says what happens.
- Sheet: --surface-elevated, top corners --radius-lg, grabber AND a visible 48px round × close button top right. Back button/gesture, swipe down and tapping the scrim all close it. Only one sheet at a time: an option that opens something else (Timer, interval setup) closes the sheet first, then opens a full screen. Long/multi-step tasks are full screens, not sheets. At most one lime row.
- Toast: above the tab bar, --ink background, --on-ink text, --radius-sm, --shadow-float, role="status". With an action: 10 seconds, the action is a small --accent pill with one verb ("Undo"). Without: 4 seconds. One at a time (a new one replaces the old). Errors that need fixing are shown inline, not as toasts.
- SetRow: --surface-tap row, --radius-sm: set number · weight with −/+ · reps with −/+ · tick. All controls 56px tall. Numbers title-md, tabular. Current set: 2px --ink outline. Done: tick filled --success with a --bg-coloured check. Ticking = instant colour change + navigator.vibrate(15), no animation. Swipe gestures are shortcuts only; the tick button and a ··· menu always do the same.

## Motion
~200ms for the sheet and the +→× rotation; nothing on frequent actions (ticking sets). Respect prefers-reduced-motion (replace scale/rotate with colour/opacity changes). Never make anyone wait for an animation.

## Writing
Sentence case; buttons start with a verb; toasts say what happened ("Set deleted") + one verb ("Undo"); empty screens say what will appear and offer the next step.
