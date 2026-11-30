# GymPal – improvements batch (Nov 30)

## General rules (apply to every feature)
- Black and white + one accent (lime #C6F432, only as a fill behind black text). Amber only for safety/pain notes.
- Everything that looks tappable is tappable. Touch targets ≥ 44 px (≥ 48 px for gym controls).
- Never show prompts, banners or popups during an active workout.
- Local-first: no server, no accounts, no tracking. Works offline except where a feature obviously needs internet.
- Guide, not coach: show real data, never diagnoses, scores or automatic weights.

## 1. "New version ready" line
- When the service worker has installed a new version that is waiting, show one quiet line at the top of Home: "New version ready · Refresh".
- Tap → activate the waiting service worker (skipWaiting) and reload. Workout progress is already saved after every set, so nothing is lost.
- Don't show it while a workout is in progress; show it after the workout is finished.
- Also show the app version number in Settings (one constant, bumped with each release).

## 2. "Report a problem" (Settings)
- Settings row "Report a problem" → small sheet with two buttons: WhatsApp and Email.
- WhatsApp: https://wa.me/<OMID_WHATSAPP>?text=<encoded message>. Email: mailto:<OMID_EMAIL>?subject=GymPal%20problem&body=<encoded message>. Keep both in one config constant (placeholders for now).
- The message starts with an empty "What happened:" line for the user, then: app version, device/browser (user agent), screen size, installed or in browser, and the last 5 errors.
- Capture errors with window.onerror and unhandledrejection; keep only the last 20 locally (message + time + file/line). Never include workout data, plans or names.
- The user sees and can edit the full text in WhatsApp/email before sending.

## 3. Undo instead of "Are you sure?"
- Deleting a set, an exercise from today's workout, a plan item, or a workout in History happens at once, then a toast for 6 s: "Deleted · Undo". Undo restores it exactly, in the same position.
- Keep a real confirmation dialog ONLY for: deleting a whole plan, restoring a backup, erasing all data.
- One toast at a time; a new action replaces the old toast (the old delete becomes final).

## 4. Android home-screen shortcuts
- Add "shortcuts" to the web app manifest: "Start today" (?action=start-today), "Free workout" (?action=free), "Timer" (?action=timer). Simple monochrome 96×96 icons.
- On load, read ?action and open that screen. If "Start today" is used with no plan or on a rest day, open Home instead.
- iPhone ignores shortcuts; that's fine.

## 5. Add training days to the calendar
- In Plans, on a plan: "Add to calendar". A small form: for each plan day choose a weekday, start time and length (default 75 min); a reminder (default 30 min before).
- Generate an .ics file: one weekly repeating event (RRULE:FREQ=WEEKLY) per plan day, title "GymPal · Day 2 · Lower body", description listing the exercises, a VALARM reminder. Use stable UIDs so importing again updates rather than duplicates where possible.
- Download it, or use the share sheet (navigator.share with files) if available. One grey line explains: "Open the file to add the events to Google Calendar or your phone's calendar."

## 6. "Felt pain" flag
- In an open exercise box on the workout page: a small text button "Felt pain?" under the sets. Tap → choose an area (Knee, Lower back, Upper back, Shoulder, Elbow, Wrist, Hip, Neck, Other) + optional short note. Saved on that exercise in today's workout.
- Next time the same exercise appears (workout box and exercise page), show one grey line with an amber icon: "Last time: knee discomfort · See alternatives". "See alternatives" opens the swipe-to-alternatives view. The line disappears after a session of that exercise without a flag.
- History shows a small amber dot on workouts with a flag.
- Show once, the first time someone uses the flag: "This is just a note for you. If pain keeps coming back, talk to a doctor or physiotherapist."
- Never block an exercise, never suggest a cause or diagnosis.

## 7. Weekly summary (top of History)
- A card for the current week (Monday–Sunday); swipe or arrows to go to earlier weeks.
- Shows: workouts done, total time, total sets, and sets per muscle group, counted with the existing rule (Main = 1 set, Secondary = ½, Minor = 0), labelled "estimate".
- Muscle groups as a simple list of rows with a thin bar (black), sorted by sets. Tap a muscle → the exercises that counted toward it that week.
- No scores, percentages of recovery, or comparisons with other people.

## 8. One-hand logging
- On set rows: big − and + buttons (≥ 48 px) on both sides of weight and reps. Tapping the number still opens the number pad.
- Weight step per exercise, remembered: default 2.5 kg for barbell, 1 kg for dumbbell, 1 "step" for machine/cable (machines show kg; step default 2.5 kg). Long-press the + or − to change the step for that exercise.
- Swipe a set row right → tick it (same as the tick button, starts the rest timer). Swipe left → delete the set (with the undo toast from feature 3). The tick button stays for people who don't swipe.
- Haptic tick on Android when a set is ticked (navigator.vibrate(15)); silent no-op on iPhone.

## 9. Import from Strong / Hevy
- Settings → "Import from another app" → pick a CSV file exported from Strong or Hevy.
- Detect the app by the header row and map columns by name (handle small header variations). Strong exports include columns like Date, Workout Name, Exercise Name, Set Order, Weight, Reps, Seconds, Distance, Notes; Hevy exports include columns like title, start_time, end_time, exercise_title, set_index, set_type, weight_kg, reps, duration_seconds, distance_km. If the file doesn't match, show "This file doesn't look like a Strong or Hevy export".
- Match exercise names to the GymPal library (case-insensitive, fuzzy). Show a review screen: matched names (changeable) and unmatched names, where each can be matched by hand or kept as a custom exercise.
- Before importing, show a preview: number of workouts, sets, date range. Import adds workouts to History (warm-up sets marked as warm-up, not counted). Nothing existing is overwritten.
- Imported workouts are tagged, with one "Undo import" button in Settings.
- Units: if weights are in lb, convert to kg.

## 10. Progress line on each exercise
- In "My history" on the exercise page: a simple line chart of the best set per session over time. Best set = heaviest weight; ties → most reps. Show weight on the line, reps in the tooltip/tap.
- Reps-only exercises chart reps; timed exercises chart seconds; assisted exercises chart the assistance weight with the label "lower = stronger".
- Under the chart: the last 5 sessions as rows (date · sets as "60×8, 60×8, 60×7"). Tap a row → that workout in History.
- Plain inline SVG, black line, grey grid, no chart library needed. No estimated 1RM or any calculated "strength" number.
- Empty state: "Do this exercise twice to see your progress."
