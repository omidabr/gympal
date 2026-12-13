# data/

- `exercises.json`: 918 exercises: all 876 from free-exercise-db (public domain text) plus 42 written by hand, with the hand-written content added for the curated ones (`"curated":1`): 3 cues, mistakes, safety, setup, muscle levels (Main / Secondary / Minor), alternatives with tags, search words.
- `synonyms.json`: everyday words for search ("butt", "pull-down thing").
- `example-plans.json`: Omid's 3-day plan, the two beginner example plans, and Pegah's home plan with its yoga extra day (Dec 12–13). A day can have an optional `warmup` checklist: `[{ex, name, amount, cue}]`.  An item can have `short`: its sets in the day's short version (0 = left out), and `ss: true`: done back to back with the next item (superset; the group rests after its last item). A day can have `extra: true` (not in Home's up-next order) and `timers`: `[{name, type: tabata|emom|amrap, cfg, short?}]` after the exercises; `cfg` is the interval timer's setup (moves, note).
- Made by `tools/build_data.py` from `tools/curated_src.py` and `tools/curated_batch2.py` (batch 2, Nov 30: 82 guides, steps, new alternatives, which drawings to use). Edit those, not the JSON.
- Photos are in `img/ex/<id>/0.jpg` and `1.jpg` (400 px). Photo origin is unknown (see CLAUDE.md): fine for friends, must be replaced before any public release.
- Line drawings (for moves with no photo, and since Nov 30 for most guided moves instead of their photo, see `tools/drawings_swap.py`) are made by `tools/add_drawings.py` from Workout Guide (CC BY-SA 4.0); every one is listed in `img/ex/DRAWINGS.md`.
