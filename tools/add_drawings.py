#!/usr/bin/env python3
"""Make GymPal photos from Workout Guide line drawings (CC BY-SA 4.0). Run from the repo root:

    git clone --depth 1 https://github.com/bryllim/workout-guide /tmp/workout-guide
    python3 tools/add_drawings.py /tmp/workout-guide

For every exercise in tools/curated_batch2.py DRAW and tools/drawings_swap.py DRAW_SWAP it writes img/ex/<id>/0.jpg (and 1.jpg):
the white-on-transparent drawing is turned into black lines on white, fitted into the same
400 x 267 frame as the photos, and saved as a small JPEG. It also writes img/ex/DRAWINGS.md
(the attribution the CC BY-SA licence asks for), including GymPal's own drawings from tools/own_drawings.py. Needs ImageMagick (`convert`).
"""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from curated_batch2 import DRAW as DRAW_B2
from drawings_swap import DRAW_SWAP
from own_drawings import OWN
DRAW = {**DRAW_B2, **DRAW_SWAP}

src = sys.argv[1] if len(sys.argv) > 1 else 'workout-guide'
pkg = os.path.join(src, 'packages', 'workout-guide')
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
manifest = {m['slug']: m for m in json.load(open(os.path.join(pkg, 'manifest.json')))}

rows = []
for ex_id, (slug, frames) in sorted(DRAW.items()):
    if slug not in manifest:
        raise SystemExit('Workout Guide has no folder ' + slug)
    out_dir = os.path.join(root, 'img', 'ex', ex_id)
    os.makedirs(out_dir, exist_ok=True)
    for i, f in enumerate(frames):
        png = os.path.join(pkg, 'assets', slug, 'frame-%d.png' % f)
        out = os.path.join(out_dir, '%d.jpg' % i)
        subprocess.run(['convert', png,
                        '-channel', 'RGB', '-negate', '+channel',  # white lines -> black lines (keep transparency)
                        '-background', 'white', '-alpha', 'remove', '-alpha', 'off',  # then put them on white
                        '-resize', '400x253', '-gravity', 'center', '-extent', '400x267',
                        '-strip', '-quality', '80', '-interlace', 'Plane', out], check=True)
    for f in frames:
        fr = next(x for x in manifest[slug]['frames'] if x['index'] == f)
        a = fr.get('attribution', {})
        up = a.get('source', {})
        rows.append('| %s | %s frame %d | %s%s |' % (ex_id, slug, f, a.get('creator', 'Bryl Lim'),
                    ' (based on Everkinetic)' if up.get('name') == 'Everkinetic' else ''))

with open(os.path.join(root, 'img', 'ex', 'DRAWINGS.md'), 'w') as fh:
    fh.write('# Line drawings\n\n'
             'The pictures for the exercises below are line drawings from **Workout Guide** by Bryl Lim '
             '(https://github.com/bryllim/workout-guide), which builds on pose artwork from **Everkinetic** '
             '(https://github.com/everkinetic/data). Licence: **CC BY-SA 4.0** '
             '(https://creativecommons.org/licenses/by-sa/4.0/).\n\n'
             'Changes made for GymPal: colours inverted (black lines on white), resized and placed on a '
             '400 x 267 white background, saved as JPEG. These adapted pictures are shared under the same '
             'licence, CC BY-SA 4.0.\n\n'
             '| GymPal exercise | Workout Guide drawing | Artist |\n|---|---|---|\n' + '\n'.join(rows) + '\n\n'
             '## Drawn for GymPal\n\n'
             'Where Workout Guide has no drawing of the right pose, GymPal uses its own simple drawings '
             '(made by `tools/own_drawings.py` from `tools/drawings/poses.mjs`). They are shared under the same '
             'licence, CC BY-SA 4.0. Legs up the wall is the Workout Guide drawing "lying-leg-raise" frame 1 '
             'by Bryl Lim with a wall added.\n\n'
             '| GymPal exercise | Pictures | What it shows |\n|---|---|---|\n' +
             '\n'.join('| %s | %d | %s |' % (k, n, what) for k, (n, what) in sorted(OWN.items())) + '\n')
print('drawings written for', len(DRAW), 'exercises')
