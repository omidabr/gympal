# Exercise batch 2: brief for Claude Code (Nov 30, 2026)

Omid asked for more exercises with full details, and for the moves that had no photo to get one.
The research, choices and writing are done. This brief says what is already in this branch and what is left for you.
Follow `CLAUDE.md` and `DESIGN.md` as usual. One pull request, titled **"Exercise library: 82 new full guides + drawings for moves without photos"**.

## Already done in this branch (please review, do not rewrite)

| File | What changed |
|---|---|
| `tools/curated_batch2.py` (new) | Full guides for **82 exercises**: 70 that were in free-exercise-db without guides + 12 new ones. It also holds `STEPS` (steps for 3 database moves that had none), `ALT` (new alternative lists for 35 existing guides, so the new moves show up when swiping) and `DRAW` (which drawing frames to use). |
| `tools/build_data.py` | Loads the batch. Curated entries may now set `steps`, `level` and `eq` (overriding the database). Exercises in `DRAW` get their photo count from the drawings and are skipped by the photo copier. |
| `tools/add_drawings.py` (new) | Makes `img/ex/<id>/0.jpg` and `1.jpg` from Workout Guide drawings: inverts white lines to black, fits the drawing into the same 400 × 267 frame as the photos, saves a ~6 KB JPEG, writes `img/ex/DRAWINGS.md` (attribution). |
| `img/ex/…` | Drawings for 24 exercises (12 that had no photo + 12 new ones). |
| `data/exercises.json` | Rebuilt: 901 exercises, **171 with full guides** (was 89). |
| `data/synonyms.json` | 26 new everyday phrases (and 2 widened) ("gravitron", "captain's chair", "hex bar", "glute machine", "reverse pec deck", "warm up", …). |
| `data/old-app-map.json` | Omid's Day 3 assisted chin-up (`d3e2`, `tg-vertical-traction`) → `Assisted_Chinup_Machine`; `tg-glute` → `Machine_Glute_Kickback`; `db-hip-thrust` → `Dumbbell_Hip_Thrust`; `cable-neutral-pulldown` → `Close-Grip_Front_Lat_Pulldown` (`V-Bar_Pulldown` was the same move). |
| `docs/CONTENT_REVIEW.md` | Regenerated, so Omid can read all 171 guides in one place. |

Checks already passed: the build runs and validates every alternative id and muscle word; no existing guide changed except its alternatives (35) and the steps of Face pull and Side plank; no existing photo was touched; all synonym and old-app-map ids exist. Not done: a browser check (the session that wrote this could not run a local server).

## Your tasks

1. **Re-run the pipeline once to confirm it reproduces.** Clone `yuhonas/free-exercise-db` and `bryllim/workout-guide` to `/tmp`, then run `python3 tools/build_data.py /tmp/free-exercise-db` and `python3 tools/add_drawings.py /tmp/workout-guide` (needs ImageMagick). `git status` should then show no changes. If ImageMagick is missing and cannot be installed, skip `add_drawings.py`; the drawings are already committed.
2. **Credits (required by the drawings' licence, CC BY-SA 4.0).** In Settings, add a small collapsed "Credits" section, in the same quiet style as the rest:
   - Exercise text and most photos: free-exercise-db (public domain text; photo origin unknown).
   - Line drawings: Workout Guide by Bryl Lim, based on Everkinetic, licence CC BY-SA 4.0, with links to both repos and to https://creativecommons.org/licenses/by-sa/4.0/. Say "colours inverted and resized for GymPal".
   - One line: "Exercise guides written for GymPal."
3. **Assisted log type.** The two new assisted machines use `log: 'assist'`. Today the workout page treats that like weight × reps. In the set row, label the weight field **"Help kg"** (instead of "kg") when `log === 'assist'`, and show one grey hint under the first set: "Less help = stronger." Keep the same data field (`kg`), so nothing else changes.
4. **Bump the service-worker cache** (add one to the number in `sw.js`, e.g. `gympal-v20` → `gympal-v21`), because `data/*.json` changed.
5. **Update the docs in the same pull request:**
   - `DESIGN.md`: in "Exercise data source found", replace "~150" with "171 (batch 2 on Nov 30)", and add one line about the drawings: "Moves missing from free-exercise-db use line drawings from Workout Guide (CC BY-SA 4.0, credited in Settings). They are black-and-white and properly licensed, so they could later replace all photos before a public release." Replace the "Photos for the hand-written ones still need to be made or found" sentence with "Done Nov 30 (drawings), except Swimming and three kettlebell moves (no drawing exists)."
   - `CLAUDE.md` → "Exercise content": add "Drawings: `tools/add_drawings.py` (Workout Guide, CC BY-SA 4.0). Any new drawing must be listed in `img/ex/DRAWINGS.md` and keeps the same licence."
   - `data/README.md`: mention `curated_batch2.py` and `add_drawings.py`.
6. **Check in a browser at 390 px wide, light and dark** (local server):
   - Library: search "assisted", "captain", "skull", "hex bar", "warm up": the new moves come up with a drawing as the thumbnail.
   - Exercise pages: Assisted chin-up (machine), Dumbbell skull crusher, Dead bug, Wall sit, Kettlebell swing. Each shows two pictures, 3 key cues, all sections, and swiping shows the alternatives with tags.
   - Swipe from Lat pulldown: Assisted pull-up (machine) appears; from Dumbbell lateral raise: Lateral raise machine appears.
   - A workout with an assisted move: the field says "Help kg".
   - Offline after one visit still works.
7. **In the pull request text**, tell Omid what to check on his phone (the items above, short), and list the open questions below.

## The 82 new full guides

- **Chest (10):** Cable chest press, Incline cable chest press, Cable crossover (high to low), Low-to-high cable fly, Incline dumbbell fly, Incline chest press machine, Push-up, Push-up hands raised, Push-up on knees*, Smith machine bench press.
- **Back (15):** Pull-up, Assisted chin-up (machine)*, Assisted pull-up (machine)*, One-arm lat pulldown, Straight-arm pulldown, Machine row, One-arm cable row, Chest-supported T-bar row, T-bar row (landmine), Inverted row, Deadlift (barbell), Trap bar deadlift, Superman, Dumbbell shrug, Barbell shrug.
- **Shoulders (5):** Standing dumbbell shoulder press, Front raise, Bent-over reverse fly, Rear delt fly machine, Lateral raise machine*.
- **Arms (15):** Dumbbell curl, Barbell curl, Concentration curl, Preacher curl, Preacher curl machine, Reverse curl, Dumbbell overhead triceps extension, Dumbbell skull crusher, Triceps extension machine, Triceps pushdown (bar), Triceps kickback, Dip (parallel bars), Seated dip machine, Bench dip, Close-grip bench press.
- **Legs and glutes (17):** Bodyweight squat, Goblet squat, Hack squat machine, Smith machine squat, Forward lunge, Walking lunge, Sumo squat, Lying leg curl, Standing leg curl, Single-leg glute bridge, Hip thrust (dumbbell)*, Single-leg Romanian deadlift*, Glute kickback machine*, Cable glute kickback, Cable hip abduction*, Calf press on the leg press, Calf press machine. (* = new move, not in free-exercise-db.)
- **Core (12):** Dead bug, Captain's chair knee raise, Hanging knee raise*, Hanging leg raise, Crunch, Ab wheel rollout, Russian twist, Lying leg raise, Cable woodchop, Mountain climber, Flutter kicks, Copenhagen plank*.
- **Full body (2):** Farmer's walk, Kettlebell swing*.
- **Warm-up and mobility (6):** Cat-cow, World's greatest stretch, Kneeling hip flexor stretch, Arm circles, Calf stretch (wall), Leg swings*.

## How the list was chosen

- **Omid's own plan first:** six moves he does had no guide: DB overhead triceps extension (Day 1), DB skull crusher, dead bug, captain's chair knee raise, assisted chin-up (Day 3), lying leg curl. Also his Technogym machines from the old app: arm extension, glute machine, rotary calf, assisted Vertical Traction.
- **What people log most:** StrengthLog's top 25 (millions of logged sets) and Fitbod's top 10. Everything in those lists now has a full guide (deadlift, barbell curl, dumbbell curl, pull-up, bar pushdown, cable fly, lying leg curl and dumbbell skull crusher were missing).
- **Common gym equipment beginners meet:** assisted machine, Smith machine, hack squat, row machine, lateral raise machine, captain's chair, trap bar; plus easier steps for beginners (push-up on knees, hands-raised push-up).
- **Warm-up moves** for the warm-up checklist.
- **Left out on purpose:** advanced or niche lifts (Olympic lifts, Nordic curl, good morning), duplicates (V-bar pulldown = close-grip lat pulldown), and the "calf raise on a dumbbell" entry (its photo shows standing on a dumbbell handle).

## Pictures

- New moves and moves without photos use **line drawings from Workout Guide** (github.com/bryllim/workout-guide, 302 exercises), which builds on **Everkinetic**. Licence CC BY-SA 4.0: free to use and adapt, including commercially, with credit and the same licence for adapted pictures. That is clearer than the free-exercise-db photos, whose origin is unknown.
- Each frame was checked by eye and the best start/end pair picked (see `DRAW`).
- **Still without a picture (4):** Swimming (the only drawing shows a dry-land swim machine, which would mislead), Kettlebell halo, Kettlebell halo with overhead extension, Kettlebell overhead triceps extension. The app shows its grey square for these.
- **Assisted dip was not added:** the "assisted dip" drawing actually shows a seated dip machine. The Seated dip machine and Bench dip cover beginners for now.

## Open questions for Omid (put these in the PR)

1. **Swap all photos for drawings?** Workout Guide has drawings for most of the common guided moves (count them before deciding). Using them everywhere would give one consistent black-and-white look and remove the "photo origin unknown" problem before any public release. Not done in this PR; a separate PR if Omid wants it.
2. **Old-app import:** Day 3 "assisted chin-up" now imports as `Assisted_Chinup_Machine` (log type "assist"). Check how the old app stored those sets: if they hold the assistance weight, they carry over as "Help kg"; if not, ask Omid before importing them.
3. **Iron cross (dumbbell)** in the database still has no steps. It was not guessed, because the exact movement is unclear.
