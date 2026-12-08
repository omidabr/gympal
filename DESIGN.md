# GymPal — design and decisions

Copied from the claude.ai "Exercise" project doc (`claude/app-for-friends.md`, Nov 29, 2026). **From now on this file in the repo is the master copy.** Decisions made elsewhere get pasted in here.

## Build setup (decided Nov 29)
- App name on the Home Screen: **GymPal**
- New repo **`omidabr/gympal`**, GitHub Pages → https://omidabr.github.io/gympal/
- Omid's old app `omidabr/gym-plan` stays untouched and in use until GymPal v1 works
- Plain HTML/JS/CSS files, no build step (Omid edits on the GitHub website)
- Data in IndexedDB named `gympal`; never touch gym-plan's `omid…` localStorage keys (same origin); later read them once to import Omid's plan and logs
- First push = preview for Omid only: build steps 1–3; then a version for friends
- Rules for working in the repo: see `CLAUDE.md`

## Purpose
Not a suggestion/coach app. A gym companion that works two ways, equally well:
1. For people who have a plan: build it in the app and follow it in the gym.
2. For people who decide on the spot: open the app, pick what to do right now (free workout or a timer like Tabata), add exercises, start. No plan needed.
Mostly for beginners. Every exercise comes with a guide, muscles worked, alternatives, safety notes and other useful info.

## Visual style (chosen Nov 29)
Black and white, minimal — like the sketches: white surfaces, thin grey borders, black text and black primary button, grey for secondary text. Colour only where it carries meaning (green check for done sets, amber for safety warnings). Must work in dark mode too (inverted).

## Navigation (Nov 29)
Bottom bar for everyone: Today · Exercises · ( + ) · Plans · History.
- The "+" is a round black button in the middle, slightly bigger and raised; it's the main action and reachable from every screen. It rotates to "×" while the sheet is open.
- Tap "+" → "Start now" sheet slides up. Header: "Start now" title on the left, a big black "Timer" button (alarm icon) on the right — opens the general timer in one tap. Below: Today's plan (only if the user has a plan) · Free workout · Interval timers grid (Tabata, AMRAP, EMOM, For time, Mix, Saved).
- No separate Timers tab and no Quick start button on Home (replaced by the "+").

## Design principle
Clean, not messy, and never restrictive (nothing blocks the user from seeing or doing anything). On each screen only the most important things are visible; everything else is one tap away (collapsible sections, sheets) or further down the page.
- Home, first time (proposed): short welcome line + choices (Start a workout now / Create your plan / Import a friend's plan) + small "Just browse exercises" link.
- **Home (rebuilt Nov 30 from `docs/design/HOME-DESIGN.md`, visual reference `docs/design/home-mockup.html`; replaces the older Home described before):** header (date, "Hi <name>", round Settings button), one lime main card, 4 tiles (Free workout, Timer, Intervals, Exercises), 2 recent rows with "Repeat ›", bottom bar. Everything is tappable; nothing else is shown. Main card: with a plan `TODAY · DAY n` / day name / exercises and minutes / **Start** (whole card starts today's workout) / "Short version" (see below); after a workout finished today the label is `NEXT · DAY n` (rest day shows the next training day); unfinished workout → "Continue workout", or "Still training? Finish at <time>" after 45 minutes; a running interval timer → "Timer running"; no plan → "Build your plan" (creates an empty plan, opens the editor) and "or copy an example". Lime `#C6F432` is only ever a fill behind black text. The name is set in Settings ("Your name", stays on the phone); without one it says "Hi there". A due backup reminder is a small lime dot on the Settings button (the Backup card is in Settings). **Short version** (not defined before; chosen Nov 30, tell Omid): the first half of today's exercises, at least 3, with all their sets. The old week strip, number tiles, day chips, saved plans and saved exercises on Home are gone; other days are started from the Plans tab, saved plans and exercises are in the Plans and Exercises tabs. The Start now sheet (kept) gained a lime "Today's plan" row (only with a plan and no running workout) and a line under each timer type.
- Home without a plan: greeting + "What are you doing today?" pointing to the "+"; "Recent" list of the last few quick workouts/timers (tap to repeat); small "Make a plan" link.
- Exercise page (example built: Romanian deadlift, Nov 29): top bar (back · "1 of 4" · bookmark); start/end photos; dots; name; main muscles line; grey line with equipment · level · type; 3 key cues in a grey box; my note. Collapsed: Steps, Common mistakes, Safety (amber icon), Setup tips, Muscles worked (levels + body map), My history.
- Alternatives (corrected Nov 29): NO list of alternatives. The whole exercise page swipes sideways: swipe right → the full page of a similar exercise (e.g. Dumbbell lateral raise → Cable lateral raise → Machine lateral raise → Lean-away lateral raise). About 3 alternatives per exercise, ordered most similar first. Only small dots show that more pages exist.
- Plan editor: one line per item; "+ Add" offers Exercise / Timer / Warm-up item; tap a line to edit details; weekly sets panel collapsed.
- Library: search + a few filter chips; result = thumbnail, name, main muscle.
- Advanced fields hidden unless advanced mode is on.

## Muscle involvement (decided Nov 29)
- NO percentages. The % shares in Omid's old app were Claude's estimates, not measured values; there's no scientific way to split an exercise into exact muscle percentages (EMG measures electrical activity, not work or growth, and varies by study, technique, load, person).
- Instead 3 levels: Main (●●●, darkest on body map), Secondary (●●, medium), Minor (●, light). Example RDL: Main = Hamstrings, Glutes (max); Secondary = Back (lower); Minor = Forearms (grip).
- Body map: proper front + back outline, muscles shaded by level.
- Weekly sets per muscle (plan editor): Main = 1 set, Secondary = ½ set, Minor = not counted; labelled as an estimate.

## Start now sheet (from the "+")
- Header button "Timer" (next to the title) — general timer, not tied to any exercise: Countdown (set min:sec, ±30 s, beeps at zero) and Stopwatch (counts up, Lap button), switched with a toggle at the top. No setup, no logging.
- Today's plan — opens today's planned workout (only shown if a plan exists)
- Free workout — empty workout page; add exercises from the library as you go (same boxes, sets, alternatives, rest timer)
- Interval timers: Tabata / AMRAP / EMOM / For time / Mix — setup screen, add exercises from the library (optional), Start
- Saved — favourite setups, one tap to start
- Look (Nov 30, from docs/design/HOME-DESIGN.md): grabber bar, top corners 28 px, dim background 35 %, rows 64 px / radius 16, interval tiles 72 px; bottom bar 80 px, "+" 56 px raised 18 px.
After finishing (workouts and interval timers): saved to History; option "Save as favourite"; option "Add to a plan" later.

## Workout page (revised Nov 29 — replaces the step-by-step flow)
One page showing the whole day, nothing blocked:
- Top: day name, elapsed timer, "X of 8 done".
- Warm-up box first, marked "optional", collapsed; tap to open the checklist and tick items. Skipping it blocks nothing.
- Then one box per exercise, in plan order. Closed box = number, exercise name, target (sets × reps · rest) or "2 of 3 sets" while in progress; done = green check.
- Supersets: two separate boxes joined by a small bracket on the left (A1/A2 labels); after ticking a set in one, the other opens so the user alternates; rest timer runs after the pair.
- Tap a box → it opens in place (accordion, one open at a time). Open box: photo area that swipes sideways to alternatives (dots show position; the box title changes to the chosen alternative, for today only), "Last" line + Guide link, warm-up sets row (first exercise per muscle group), set rows pre-filled with last time's weight/reps, tick each set.
- Timed sets (e.g. plank): the set row has its own countdown (tap start, beeps at the end).
- Ticking a set starts a rest timer bar (Skip); when all sets of an exercise are ticked, the box closes and the next box opens automatically.
- Timer boxes (e.g. "Core finisher · Tabata 8 × 20/10") can sit between exercise boxes; open → shows the exercises inside + Start timer.
- Quiet "+ Add" line at the bottom: add an exercise or a timer for today only (plan unchanged).
- Any box can be opened in any order. Finish workout button at the bottom → finish screen (time, sets, records, improvements vs last time, skipped exercises, optional "How did it feel?", Save).
- Screen stays on; progress saved after every set; closing the app = "Continue workout" on Home.

## Interval timers (requested Nov 29, inspired by the smartwod Timer app)
- Types: AMRAP (minutes; optional multiple AMRAPs with rest between; tap counter for rounds), For time (count up, optional time cap, tap to finish), EMOM (every X min for N rounds), Tabata/intervals (rounds, work, rest, sets, rest between sets; total time shown), Mix (combine timers in a row). All free, no ads.
- The general Timer (countdown + stopwatch) is separate: its own button in the Start now sheet header.
- Extras over smartwod: timers can be blocks inside a plan day; optional exercises inside a timer (from the library) — running screen shows current exercise + "Next: …".
- Presets: save favourite timers; notes.
- Running screen: huge countdown; Work = black screen with white text, Rest = white screen (phase visible without colour); round/set counter; 3-2-1 beeps + vibration on Android (iPhone has no vibration — see "Timers on iPhone" below); Pause/End; screen stays on.
- Black-and-white style, not smartwod's colours.
- Where they live: the "+" button (spontaneous use, everyone); "+ Add → Timer" in the plan editor; "+ Add" at the bottom of any workout.

## Additions from the app review (decided Nov 29)
Compared with Hevy, Strong, Boostcamp, JEFIT, Fitbod and smartwod Timer. Kept:
1. Offline photos (light version): the app, exercise data and photos of exercises in the user's plans + recently used are saved on the phone so guides work with weak gym signal. Invisible; only a grey "Saved for offline" line in Settings. Ask the browser for persistent storage; on iPhone show a gentle one-line banner if the app is opened in a Safari tab instead of from the Home Screen (Home Screen apps escape Safari's 7-day data deletion).
2. Timers on iPhone (corrects the old "beeps + vibration" line): iPhone web apps can't vibrate and lose sound when locked or in the background. All timers (rest bar, interval, general) run on end times so they're correct after unlocking; on iPhone each phase change = full-screen flash (black/white invert) + beep; sound is unlocked by the first tap on Start; on iPhone one quiet line "Keep this screen open for beeps". Screen-on needs iOS 18.4+. No locked-phone "rest finished" alert (would need a push server).
3. "First time?" line: when an exercise has no history, the open workout box shows one grey line — "First time? Start light – stop with 3–4 reps still in the tank." — with a "What?" link explaining reps in reserve in plain words. No weight number given (stays a guide, not a coach). Disappears after the first logged set.
4. Easier/Harder tags: each alternative page shows a one-word tag beside the dots — Similar / Easier to learn / Harder / Machine (e.g. "EASIER TO LEARN · same main muscles"). Written for the 171 curated exercises; auto-generated alternatives show no tag.
5. Forgotten-workout guard + editing history: after 45 min with no ticked set, Home's card becomes "Still training? · Finish at <last set time>" (a suggestion, never an auto-close). Any workout in History can be edited (··· → Edit); "+ Log past workout" in History.
6. Plate helper: under barbell weights a grey line "= 60 kg with the bar · each side 20"; the plates the gym has are set in Settings (or in the "What are you using?" sheet). Barbell only. **Changed Dec 8:** the bar weight is picked on each exercise, see "Weight entry" below.
7. Beginner example plans: next to Omid's plan, two labelled examples to copy and edit — "Full body A/B · 2–3 days · ~45 min" and "Machines only · 2 days". Reached via first-time Home → Create your plan → Start from an example.
8. Beginner-word search: Library search understands everyday names ("pull-down thing", "pec machine", "butt", "abs"); one filter chip opens the body outline — tap a muscle to filter.
9. "My gym" equipment: optional list of the gym's equipment in Settings + a "My gym" chip in the Library. Available equipment is sorted first in alternatives and Library; the rest stays under "Show all" (never hidden for good).
10. Spoken cues: optional voice ("10 seconds", "Rest", "Next: jump squats") using the phone's built-in speech (works offline). ON by default for interval timers only; speaker toggle on the timer setup screen, choice remembered. The general Timer and the rest bar stay beeps only. Same iPhone background limits as point 2.

## Deliberately not doing (decided Nov 29)
- No social feed or public profiles (Hevy) — sharing stays plans-by-link with friends.
- No recovery percentages or "strength scores" (Fitbod, Boostcamp Pro) — false precision, same reason as no muscle percentages.
- No automatic weights or AI-built plans (Fitbod, Hevy Trainer) — the app is a guide, not a coach.
- No large program library or tab-heavy navigation (JEFIT, Boostcamp) — a few trusted examples only.
- No caps, ads or upsell prompts (Strong, Hevy, JEFIT, smartwod) — never limit the number of plans; never show any prompt (not even "rate us") during a workout.

## Decisions
- App in English; exercise names and guides also in Farsi and Italian (see "Exercise languages" below)
- Data: local-first (stored on each phone), built so sync can be added later
- Users: mostly beginners; guided by default, "advanced" switch hides hints
- Phones: Android + iPhone (iPhone users told to Add to Home Screen)
- Start: the "+" button, blank plan, or edit an example plan (Omid's plan becomes the first one; plus two beginner examples, see Additions 7); no onboarding questionnaire
- Exercise library: as many exercises as possible, with full details; photos are the hard part, so find a token-efficient source
- Plan entry: simple sets (sets x rep range, rest, RIR, notes) + supersets in v1; per-set variations later
- Warm-up: both a general checklist (optional) and auto-calculated warm-up sets (first exercise per muscle group; ticked, not logged)
- Progression: show last time's numbers only (no weight suggestions)
- Sharing: link/QR, shared as a copy, plans only
- Backup: one-tap backup/restore file + reminder every 2 weeks
- Omid's current app stays until v1 works; then import his plan and logs
- Logging per set: 4 types — weight x reps, reps only (bodyweight), assisted weight x reps, time (+ cardio: minutes, distance/level); optional RIR and note, hidden by default
- Muscles shown as group with the exact part in parentheses, e.g. "Shoulders (side delt)", "Chest (upper)"; involvement shown as 3 levels (see above), never percentages
- Exercise page content: photos, muscle map, steps, 3 key form cues, common mistakes, safety notes (how it can cause harm / what to avoid), setup tips, level, equipment
- Personal notes per exercise (e.g. machine settings): yes
- Custom exercises: yes, kept simple for now (no own photos yet)

## Exercise data source found
- free-exercise-db (github.com/yuhonas/free-exercise-db): 876 exercises, JSON with instructions, primary/secondary muscles, equipment, level, mechanic, force; 873 have start + end photos (850x567). Downloadable straight from GitHub into the workspace (tested Nov 29). Photos also load via cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/<id>/0.jpg and 1.jpg.
- Text data is Unlicense (public domain). Image origin is unknown per the maintainer — "use at your own risk". OK-ish for a small private group of friends; replace before any public/commercial release.
- The database's primary/secondary muscle tags map to Main/Secondary; Minor and exact parts added by hand for the 171 (batch 2 on Nov 30) common exercises.
- Muscle maps: generate from muscle tags with one body SVG (no per-exercise images).
- Extra content (cues, mistakes, safety, setup, exact muscle parts, muscle levels, alternative order, Easier/Harder tags, search synonyms) written for 171 (batch 2 on Nov 30) of the most common gym exercises, in batches; the rest keep the database instructions and auto-generated alternatives.
- Added Nov 29 (Omid: "no treadmill or wall squat, review common exercises"): 13 exercises written by hand because the database lacks them (`EXTRA` in `tools/curated_src.py`; no photos yet, the app shows an empty grey square): wall sit (also found as "wall squat"), Bulgarian split squat, bird dog, burpee, jumping jacks, high knees, bicycle crunch, side lunge, dead hang, swimming, clamshell, hollow hold, incline treadmill walk. Cardio machines (treadmill walk/jog/run, bike, elliptical, stair climber, rower, jump rope) now have hand-written tips and log **minutes** (new log type `min`, field `min` on a set). Treadmill search also finds typos ("threadmill", "tredmill") and "running machine". Done Nov 30 (drawings), except Swimming and three kettlebell moves (no drawing exists).
- Moves missing from free-exercise-db use line drawings from Workout Guide (CC BY-SA 4.0, credited in Settings). They are black-and-white and properly licensed, so they could later replace all photos before a public release.
- Photos swapped for drawings (Nov 30, Omid: "yes"): 135 of the 171 guided exercises now show a drawing (`tools/drawings_swap.py`, each pair checked by eye). The other 36 guided exercises keep their photo because no drawing shows the same move (reasons in `SKIPPED` in that file); exercises without a guide keep their photos too. Those photos must still be replaced or removed before any public release.
- Omid's old app (omidabr/gym-plan, read only) already has ~50 exercises with photos (`img/`), `exercise-library.js` and `ALTERNATIVES.md` — start the curated content from these.

## Build order (v1)
(Numbers in brackets = items from "Additions from the app review".)
1. Exercise data pipeline + curated content
   - incl. Easier/Harder tags on alternatives [4], search synonyms [8], equipment tags tidied for "My gym" [9], the two beginner example plans written as data [7]
2. App shell (incl. bottom bar with "+") + Library + Exercise page
   - incl. offline saving of app, data and plan/recent photos + persistent storage + iPhone Safari-tab banner [1]
   - incl. beginner-word search + tap-a-muscle filter [8], "My gym" setting and Library chip [9], Easier/Harder tag shown beside the dots [4]
3. Workout page + logging (works for planned days and Free workout)
   - incl. rest bar on end times with iPhone flash + beep [2], "First time?" line [3], plate helper [6], forgotten-workout card on Home [5]
   - **→ first push (preview for Omid) after steps 1–3**
4. Start now sheet (incl. Timer button) + interval timers + general Timer
   - incl. end-time timers, iPhone flash, sound unlock and "Keep this screen open" line [2]; spoken cues, on by default for interval timers [10]
5. Plan editor
   - (Added Nov 29 at Omid's request, before the editor exists: a read-only **Plans** tab listing Omid's 3-day plan (sets, reps, rest only, no weights) and the two beginner examples, each day with "Start this day", which opens the workout page with that day's exercises, targets and rest times.)
   - incl. "Start from an example" with Omid's plan + the two beginner plans [7]
   - Built Nov 29 (first part): Plans tab shows "My plans" and "Examples"; "+ New plan", "Copy and edit" on an example; editor with days (reorder, rename, remove) and exercises (sets, reps text like 8-12, rest, note; move, remove); every change saved at once in IndexedDB store `plans` (DB version 2); "Use as my plan"; collapsed "Sets per muscle each week" panel (Main = 1, Secondary = ½, Minor not counted). Still to come: Timer and Warm-up items in a day, supersets, extra fields (RIR), per-set variations, Today's "Short version".
6. History, backup, sharing; import Omid's plan and logs
   - incl. edit past workouts and "+ Log past workout" [5]
   - Built Nov 29 (first part): the **History** tab lists finished workouts and interval timers by month; tap one to edit name, date, minutes, sets (weight/reps, counted or not), add/remove exercises and sets, how it felt, or delete it; "+ Log past workout" adds one by hand. Still to come: "Save as favourite".
   - Built Nov 29 (second part): **Backup** in Settings ("Back up now" saves one JSON file; "Restore" merges a file, newer records win, nothing is deleted); a Today card after 2 weeks without a backup ("Not now" snoozes 7 days); **Share this plan** in the plan editor makes a link with the whole plan inside it (no server); opening it shows a preview and "Add to my plans" (always a copy). No QR code yet (needs a library or extra code).
   - Built Nov 30: **Moves and a note for every timer**. Each setup (Tabata, EMOM, AMRAP, For time, and each block of a Mix) has an optional list of moves (typed, or picked from the exercise list) and a note. Tabata and EMOM: one move per round, in order, repeating; the running screen shows the current move big under the time (during rest "Next: ..."), the note, and the voice says the move. AMRAP and For time: the whole list of moves (e.g. "10 squats") stays visible on the screen, plus the note. Saved with the setup.
   - Built Nov 30: **Mix timer**. Tabata, EMOM and AMRAP blocks one after the other with a rest between (steppers per block, move up/down, remove, add up to 12); runs on the same end-time engine; the screen shows "Block 2 of 3"; a Mix can be saved like the other timers. For time is not allowed inside a Mix (it has no fixed length), and an AMRAP inside a Mix has no round counter.
   - Built Nov 30: **Saved timers**. On a Tabata / AMRAP / EMOM / For time setup screen, "Save this setup" (with an optional name) keeps it in the `savedTimers` setting; the "Saved" tile on the + sheet lists them (Start in one tap, Delete with two taps). Still not built: "Save as favourite" offered after a timer ends.
   - Built Nov 29 (third part): **Import from the old gym-plan app** (Settings). Reads (never writes) the old app's `omidlog:*` and `omidgt:sessions` from the same site address, or the old app's own backup file (`gym-log-backup-DATE.json`). One GymPal workout per logged date (id `old-DATE`, so running it again skips days already imported), named after the plan day, with the old workout timer's start/end when there is one (else noon, 60 min). The plan itself was already copied as an example. Old line keys map to GymPal exercises through `data/old-app-map.json`; sets logged with an alternative GymPal has no match for go under the line's main exercise and the person is told how many.

## "Learn more" links on every exercise (Nov 30, from docs/design/EXERCISE-LINKS.md)
- Every exercise page (and each alternative page) has a "Learn more" row under the 3 key cues: **YouTube Shorts** and **Google**, two plain links built from the exercise name (or the optional `searchName` in the curated data, for names that search badly). No hand-picked videos, no player, no API, no keys, no tracking. They open in a new tab.
- The YouTube filter is one constant, `SHORTS_FILTER` in `js/ui/links.js` (now "under 4 minutes", `EgIYAQ%3D%3D`; to be replaced with YouTube's Type → Shorts value).
- A grey note under the row says the videos are from YouTube creators and not checked by GymPal; follow the safety notes.
- The open exercise box on the workout page has a small "Video ›" link (YouTube only) next to "Guide ›".
- Offline: buttons stay visible and tappable; tapping shows a toast "Needs internet — try again when you're online".

## Improvements batch (Nov 30, from docs/design/IMPROVEMENTS.md)
- **1. New version ready:** the service worker no longer takes over by itself. A new version waits; Home shows one quiet line "New version ready · Refresh" (never during a workout). Tap = activate it and reload (progress is saved after every set). The app version is `APP_VERSION` in `js/version.js` (shown at the bottom of Settings); bump it with `CACHE` in `sw.js` on every release.
- **3. Undo instead of "Are you sure?":** deleting a set, an exercise from a workout (today's or in History), a plan day or plan exercise, a saved timer, a discarded workout or a workout in History happens at once, then a 6 s toast "Deleted · Undo" (`js/ui/undo.js`). One toast at a time: a new delete replaces it, and the older delete is final. Undo puts the thing back in the same place. A real confirmation dialog is kept only for deleting a whole plan and restoring a backup ("erase all data" does not exist in the app).
- **8. One-hand logging:** each set row on the workout page has big − / + buttons (48 px) on both sides of weight and of reps (the number still opens the number pad); time and minutes use steps of 5 s and 1 min. Weight step per exercise, remembered in the `weightSteps` setting: 2.5 kg, or 2 kg for dumbbells (1 kg before Dec 8; dumbbells are now entered as a total); long-press + or − to change it. An empty set starts from the set above it. Swipe a set right = tick (starts the rest timer); swipe left = delete that set with Undo (the last remaining set can't be swiped away). The tick button stays. Android vibrates 15 ms on a tick (nothing on iPhone). History's edit page keeps the plain rows.
- **4. Android home-screen shortcuts:** the manifest has three shortcuts (long-press the app icon): "Start today" (`?action=start-today`), "Free workout" (`?action=free`), "Timer" (`?action=timer`), with 96×96 black-and-white icons in `icons/shortcut-*.png`. On load `js/app.js` reads `?action`, removes it from the address (so a reload doesn't repeat it) and opens that screen. "Start today" goes to the running workout if there is one, and to Home when there is no plan, today is already trained, or the day is empty. iPhone ignores shortcuts.
- **2. Report a problem (Settings):** a card with a button; the sheet has WhatsApp and Email buttons that open a ready message ("What happened:" empty, then app version, device/browser, screen size, installed or in browser, the last 5 errors). The person can read the message in the sheet and edit it in WhatsApp/email before sending. Errors (`window.onerror`, unhandled promise rejections) are kept, last 20 only, as message + time + file/line, in the browser's `gympalErrors` key (`js/errlog.js`); no workout data, plans or names. **Placeholders:** `OMID_WHATSAPP` and `OMID_EMAIL` in `js/config.js` must be filled in; until then the buttons show a short "not set up yet" note.
- **10. Progress line (exercise page, "My history"):** plain SVG line of the best set of each workout (heaviest weight; ties = most reps; warm-up sets and unticked sets don't count). Reps-only exercises chart reps, timed ones seconds, minute-based ones minutes, assisted ones the help in kg with "lower = stronger". Weight is written on the line; tap a point to see the reps. Under it: the last 5 workouts as "date · 60×8, 60×8, 60×7", each opens that workout in History. Nothing is calculated (no 1RM). Fewer than 2 workouts: "Do this exercise twice to see your progress." Code: `js/ui/progress.js`. Sets may carry `warmup: true` (used by the Strong/Hevy import later).
- **7. Weekly summary (top of History):** a card for one week (Monday–Sunday; arrows or a sideways swipe go to earlier weeks, not into the future): workouts, total time, total sets (ticked sets, warm-ups not counted) and "Sets per muscle group · estimate" as rows with a thin black bar, biggest first. Counting rule as in the plan editor (Main = 1 set, Secondary = ½, Minor = 0; per exercise the highest level inside a muscle group counts once). Tap a muscle to see which exercises counted. No scores, no recovery percentages, no comparisons. Interval timers are not included. Code: `js/ui/weekly.js`.
- **6. "Felt pain?" note:** in an open exercise box a small text button "Felt pain?" opens a sheet: area (Knee, Lower back, Upper back, Shoulder, Elbow, Wrist, Hip, Neck, Other) + optional short note; saved as `pain: {area, note, at}` on that exercise in today's workout (old workouts simply don't have it, nothing to migrate). The first time, the sheet also says "This is just a note for you. If pain keeps coming back, talk to a doctor or physiotherapist." (`painNoteSeen` setting). Next time, if the most recent session of that exercise had a note, the workout box and the exercise page show one grey line with an amber icon, "Last time: knee discomfort · See alternatives" (opens `#/ex/<id>/alt`, the swipe view on the first alternative). The line is gone after a session of that exercise without a note. History shows a small amber dot on workouts with a note, and the note on the exercise inside the workout. Never blocks an exercise, never names a cause. Code: `js/ui/pain.js`.
- **5. Add training days to the calendar:** every plan card in Plans has an "Add to calendar" chip. The sheet lists the plan's days; for each pick a weekday (pre-filled from the day name, else spread over the week; "Don't add" skips a day), start time (18:00) and length (75 min), plus one reminder (default 30 min before; none, 10 min, 30 min, 1 h). It writes a `.ics` file with one weekly repeating event per day (`RRULE:FREQ=WEEKLY`), title "GymPal · Day 2 · Lower body", the exercises in the description, an alarm, and a stable UID (`gympal-<plan id>-day<n>@gympal`) so importing again updates instead of duplicating where the calendar app supports it. The file is shared through the phone's share sheet when it can share files, otherwise downloaded. The choices are remembered per plan (`calendar-<plan id>` setting). Code: `js/ics.js`, `js/ui/calendar.js`.
- **9. Import from Strong / Hevy (Settings → "Import from another app"):** pick a CSV file; the app is recognised from the header row (columns matched by name, small variations allowed: Strong `Date, Workout Name, Exercise Name, Set Order, Weight, Reps, Seconds…`; Hevy `title, start_time, end_time, exercise_title, set_index, set_type, weight_kg, reps, duration_seconds…`). A file that matches neither says "This file doesn't look like a Strong or Hevy export". The review screen (`#/importapp`) shows each exercise name in the file with the library exercise it matched (case-insensitive, fuzzy word match, "(Barbell)"-style endings understood; Change opens the exercise picker), and the unmatched ones, which can be matched by hand or kept as your own exercise (stored in the `customExercises` setting, shown in the library like any other, no photo). Then a preview (workouts, sets, date range, how many are already in History and skipped; re-importing the same file adds nothing). Warm-up sets (Strong `W`, Hevy `warmup`) are kept with `warmup: true` and never counted (History, weekly summary, progress, "last time"). Weights in lb are converted to kg (Hevy says which in the column name; for Strong the person picks kg or lb if the file doesn't say). Imported workouts carry `imported: {source, batch, at}`; Settings shows "Undo import" for the last import (removes its workouts and its own exercises; it has an Undo toast too). Existing workouts and plans are never changed. Code: `js/importcsv.js`, `js/screens/importapp.js`.

## Weight entry (Dec 8, Omid's decisions)
- Problem: people didn't know what number to type (one dumbbell or both? with or without the bar? bars differ).
- Every weight-and-reps exercise in a workout shows a chip above its sets, e.g. "Barbell · bar 20 kg ▾", and one plain line under it saying what to type. Tap the chip = "What are you using?" sheet: Barbell / Dumbbells / Machine / Cable / Bodyweight / Other. People often swap (barbell instead of dumbbells or the other way round), so the equipment is picked per exercise and the hint and maths follow it.
- **Dumbbells: type the total of the dumbbells you hold** (two 10 kg = 20; one dumbbell = its own weight), because some moves use one dumbbell.
- **Barbell: type the plates only** (all plates on the bar added up); the app adds the bar. The line under each set shows "= 60 kg with the bar · each side 20".
- **Bar weight is chosen on each exercise**: Standard bar 20 kg, Lighter bar 15 kg, EZ bar 10 kg, or Other (type it). Default 20 kg, 10 kg for EZ-bar and preacher curls. The sheet says bars differ (EZ bars about 7 to 12 kg) and to ask staff if unsure.
- Machine / Cable: the number on the stack or display. Bodyweight: only extra weight, empty if none. Other: the total weight lifted.
- The choice is saved on the exercise in that workout (`equip`, `bar`) and remembered per exercise (`exGear` setting), so the next workout starts the same way. Changing equipment or bar keeps the typed numbers on screen.
- Stored set weights (`kg`) stay the **total load including the bar**, so History, the progress line, the weekly summary, "Last" and the imports are unchanged. History's edit screen shows those totals. The "Last" line says "Last (with the bar)" for a barbell and names the equipment when last time was different, e.g. "Last (barbell): 50 × 10".
- Workouts logged before Dec 8 are not changed: dumbbell weights typed then may be one dumbbell.
- Code: `js/ui/gear.js`, `js/ui/plates.js`, `js/screens/workout.js`.

## Exercise languages (Nov 30, asked by Omid)
- Exercise names and exercise text come in **English, Farsi (فارسی) or Italian**. Everything else (menus, buttons, settings, the timer screens) stays English.
- One language at a time. When Farsi or Italian is chosen, all exercise text is in that language only; the English name is added under (or next to) the exercise name, small and grey. Untranslated text falls back to English and is shown left-to-right.
- The switch (EN · فا · IT) is in Settings ("Exercise language"), at the top of the Exercises list, on every exercise page, and on the Plans list and each plan page; the choice is the `exLang` setting.
- Plans (asked by Omid, Nov 30): the example plans (name, description, day names, short item notes like "per arm") are shown in the chosen language, also on Today. Plans people make or copy stay as typed. Workouts are still saved under the English day name, so the next-day choice and "Add to calendar" keep working.
- Farsi is right-to-left and uses Persian digits (۱۲۳) in the translated text.
- Names, muscle groups, equipment, level and type are translated for all exercises; the full guide (steps, 3 key cues, common mistakes, safety, setup tips) for the 171 exercises with GymPal's own text. The database steps of the other 729 exercises are translated too (done in alphabetical batches; all 729 done).
- Search finds an exercise by its English, Farsi or Italian name (and the search words), whatever language is chosen. People type their own plan names, notes and exercises in any language.
- Interval timer: moves are shown in the chosen language; the spoken cues stay English, and a move name is spoken in Farsi or Italian only if the phone has a voice for it.
- "Learn more" links (YouTube, Google) and imports keep searching with the English name.
- Translations live in `tools/i18n/` (`names.txt`, `terms_<lang>.json`, `text_<lang>_NN.json`); `python3 tools/i18n/build.py` writes `data/i18n/<lang>.json` (names, labels, search words, always loaded) and `data/i18n/<lang>-text.json` (guides, loaded only for the chosen language). Common names were checked against gym sites and Wikipedia; the rest are our own translations. Inches and pounds in the original text were changed to cm and kg.

## Design system (applied to the whole app)
The look and behaviour of every screen follow `docs/design/DESIGN-SYSTEM.md`. All colours, sizes and fonts are tokens in `css/tokens.css` (light and dark); `css/app.css` only uses them. Inter and Space Grotesk are hosted in `fonts/` (no Google Fonts, so it works offline and sends nothing). Floating Start button + 4 tabs (Today, Exercises, Plans, History). Every sheet gets a round close button, closes with swipe down, the scrim and the Back button (`js/ui/sheet.js`). One toast style (`js/ui/undo.js`): 10 s with an "Undo" pill, 4 s without. "Add to calendar" is a full screen. The big full-screen interval timer numbers stay larger than the spec's 56 px on purpose (readable from 2 m away).
- **Plans tab (simplified):** the list shows only each plan's name and one sentence (the first sentence of its note, else "3 days · 24 exercises") as tappable rows; "My plan" is shown on the one in use. Tapping a plan opens `#/plans/<id>`: full description, Use as my plan, Copy and edit (examples) or Edit plan (own plans), Add to calendar, and the days with their exercises and Start this day. `#/plans/<id>/<day number>` opens that day. Code: `js/screens/plans.js`.
- **Workout timer is optional, and stops at 3 hours:** a new workout (free, from a plan, or repeated) starts with the clock off ("Start timer" button at the bottom of the workout; ticking a set or finishing does not start it). A workout saved without the clock has `noTimer: true` and shows no time (History shows "3 sets", the weekly time ignores it; typing minutes in the History edit screen adds one). A running clock never counts past 3:00:00: it shows "The timer stopped after 3 hours", the screen is allowed to sleep again, and the saved length is at most 3 hours. Workouts already in progress keep their running clock. Code: `js/duration.js`, `js/screens/workout.js`.
- **Workout length estimate (Dec 8, Omid: "a 40 minute workout in the app takes at least 90"):** the "~80 min" on Home and in the Start sheet is no longer sets × (40 s + rest). The base guess is 5 min to get going + per exercise 3 min to walk over, wait and set up + per set 1 min of work (a timed set or cardio minutes count their own length; "per arm / per side / per leg" doubles it) + the planned rest between sets plus 30 s (people start a bit after the timer). Then it learns: after 2 or more timed workouts (clock on, at least 4 ticked sets, at least 10 min, not stopped by the 3 hour limit), the guess is multiplied by your own pace = median of actual time ÷ the same guess for what you did, over your last 5 (kept between 0.6× and 2.5×). Rounded to 5 min. Nothing else changes. Code: `js/estimate.js`.
- **Suggested timers:** the Saved timers screen starts with a "Suggested" list of ready-made timers (`SUGGESTED` in `js/screens/interval.js`), above "My timers". First one: **Tabata · 8 bodyweight moves** (burpee, push-up, crunch, squat, mountain climbers, jumping jack, lunge, plank; 8 rounds of 20 s work / 10 s rest, 8 sets with 90 s rest between sets; note "Warm up for 5 to 10 minutes first. Drink water. Keep good form."). Start runs it, "Edit a copy" opens it in the Tabata setup (setting `intervalDraft`, used once). The Tabata setup also has a "Use the 8-move example" chip. Suggested timers can't be deleted.
- **Timer from anywhere (Dec 8, asked by Omid):** the general Timer (Countdown + Stopwatch) also opens as a sheet over the current screen, so the page underneath stays as it is. On the workout page a "Timer" button sits at the top right, next to the workout name. On every other screen during a running workout (when the "+" is hidden), a round black Timer button takes the "+"'s place (it moves up while the rest bar shows; not on the Timer and interval screens). It is the same timer as the Timer page (one saved state): it keeps running when the sheet closes, and a countdown still beeps (and vibrates or flashes) at zero while the app is open. Code: `js/ui/timersheet.js`.
