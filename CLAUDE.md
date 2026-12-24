# GymPal — instructions for Claude Code

GymPal is a free gym companion web app (PWA) for Omid and his friends, mostly beginners.
It is a **guide, not a coach**: it never suggests weights or builds plans automatically.
The full design and every decision are in `DESIGN.md`. **`DESIGN.md` is the source of truth.**

## Golden rules
1. **Never touch the repo `omidabr/gym-plan`.** It is Omid's live personal app (omidabr.github.io/gym-plan) and stays in use until GymPal v1 works. You may *read* it (it is public) to reuse exercises, photos and alternatives, but never push to it.
2. **Follow `DESIGN.md`.** If something in it is unclear, or you think a decision is wrong, ask Omid before changing it. When a decision changes, update `DESIGN.md` in the same commit.
3. **Plain files, no build step.** HTML, CSS and vanilla JavaScript (ES modules are fine). No npm build, no framework, no bundler. Omid sometimes edits files directly on the GitHub website, so everything must work as committed.
4. **Free forever:** no ads, no paywall, no tracking, no analytics, no accounts.
5. **Small steps.** One build step (or one part of it) per pull request. For Farid's ideas Omid chose batches of about 10 ideas per pull request, one commit per idea (Dec 24). GitHub Pages deploys from `main`, so a change goes live only after Omid merges the pull request. Never merge or push to `main` yourself unless Omid says so. With each pull request, tell Omid what to check on his phone after merging.

## Hosting
- Repo: `omidabr/gympal` → GitHub Pages from branch `main`, folder `/ (root)`.
- Live URL: https://omidabr.github.io/gympal/
- Use relative paths everywhere (`./`), because the app lives under `/gympal/`.

## Data and storage
- Local-first: all user data stays on the phone. Build the data layer so sync could be added later (plain objects, ids, `updatedAt` timestamps).
- Use **IndexedDB** with the database name **`gympal`**.
- **Both apps share the same origin (omidabr.github.io).** Never read-write or delete `localStorage` keys that start with `omid` (gym-plan uses `omidgt:*`, `omidlog:*`, `omidlogpre:*`, `omidopt:*`). Later (build step 6) GymPal may **read** them once to import Omid's plan and logs; never modify them.
- Call `navigator.storage.persist()` on first use.
- Save workout progress after every ticked set.

## Offline (service worker)
- `sw.js` caches the app files and exercise data, plus photos of exercises in the user's plans and recently used ones (the "light" offline version, see DESIGN.md Additions 1).
- Bump the cache name (`gympal-v1`, `gympal-v2`, …) on every release that changes cached files.
- Keep the photos small (about 400 px wide, compressed) and host them in this repo.

## Look and feel
- Black and white, minimal: white surfaces, thin grey borders, black text and black primary buttons, grey secondary text. Colour only where it carries meaning (green check = done set, amber = safety). Dark mode = inverted.
- On every screen, only the most important things are visible; everything else is one tap away (collapsed sections, sheets). Nothing ever blocks the user.
- Big tap targets (one-handed use in the gym). Mobile first; check at 360–430 px wide.
- App text in English. Persian menus are a translation, off by default: with every new or changed English text, also update its line in `data/i18n/ui-fa.txt`, and mirror new left/right rules of `css/app.css` in `css/rtl.css` (DESIGN.md "Persian menus and calendar"). Exercise names and guides also in Farsi and Italian (`tools/i18n/`, see DESIGN.md "Exercise languages"). Plain, short words — users are beginners.

## Phone limits to respect
- iPhone web apps **cannot vibrate** and lose sound when locked or in the background. Timers run on end times (not counting ticks); on iPhone a phase change = full-screen flash + beep. Unlock audio on the first tap on Start. Screen Wake Lock on iPhone needs iOS 18.4+.
- No push notifications (there is no server).

## Exercise content
- Base data: free-exercise-db (github.com/yuhonas/free-exercise-db). Text is public domain; photo origin is unknown ("use at your own risk") — fine for a private group of friends, must be replaced before any public release.
- Muscle involvement: **never percentages**. Three levels only: Main / Secondary / Minor, shown as "Shoulders (side delt)".
- Curated text (3 key cues, common mistakes, safety, setup tips, alternatives order, Easier/Harder tags, search synonyms) is written in batches. Start from the ~50 exercises in gym-plan (`exercise-library.js`, `ALTERNATIVES.md`, `img/`).
- Drawings: `tools/add_drawings.py` (Workout Guide, CC BY-SA 4.0); which exercise uses which drawing is in `tools/curated_batch2.py` (`DRAW`) and `tools/drawings_swap.py` (`DRAW_SWAP`). Any new drawing must be listed in `img/ex/DRAWINGS.md` and keeps the same licence.
- Safety text must be accurate and conservative. If unsure about a fitness claim, say so to Omid instead of guessing.

## Testing before each pull request
- Run a local server (e.g. `python3 -m http.server`) and check the changed screens in a browser at phone width, light and dark.
- Check that it still installs and opens offline.
- In the pull request, tell Omid what to check on his Android phone after merging, and what an iPhone tester should check when timers or storage changed.

## Commits
- Clear, short commit messages saying what changed for the user.
