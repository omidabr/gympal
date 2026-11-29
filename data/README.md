# data/

- `exercises.json`: all 876 exercises from free-exercise-db (public domain text), with the hand-written content added for the curated ones (`"curated":1`): 3 cues, mistakes, safety, setup, muscle levels (Main / Secondary / Minor), alternatives with tags, search words.
- `synonyms.json`: everyday words for search ("butt", "pull-down thing").
- `example-plans.json`: the two beginner example plans (used in a later step).
- Made by `tools/build_data.py` from `tools/curated_src.py`. Edit `tools/curated_src.py`, not the JSON.
- Photos are in `img/ex/<id>/0.jpg` and `1.jpg` (400 px). Photo origin is unknown (see CLAUDE.md): fine for friends, must be replaced before any public release.
