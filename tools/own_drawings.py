#!/usr/bin/env python3
"""GymPal's own line drawings, for moves where Workout Guide has no drawing of the right pose (Dec 13, 2026).
Run from the repo root (needs Node with Playwright, ImageMagick and Pillow):

    git clone --depth 1 https://github.com/bryllim/workout-guide /tmp/workout-guide
    python3 tools/own_drawings.py /tmp/workout-guide

The figures are drawn by tools/drawings/poses.mjs (simple outlined figures, black on white).
Legs up the wall is the Workout Guide "lying-leg-raise" frame 1 with a wall added.
Each exercise's frames are cropped the same way, fitted into the 400 x 267 frame and saved as img/ex/<id>/<n>.jpg.
These drawings are shared under CC BY-SA 4.0, like the Workout Guide ones (listed in img/ex/DRAWINGS.md).
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw

# id -> (number of frames, what the picture shows)
OWN = {
    'Single_Leg_Calf_Raise_Step': (2, 'on the edge of a step, heel low, then high on the ball of the foot; hand on a rail, dumbbell in the other hand'),
    'Half_Kneeling_Band_Pulldown': (2, 'half-kneeling facing a door with the band anchored at the top: arms up, then elbows down to the ribs'),
    'Supported_Bridge': (1, 'lying on the back, knees bent, hips resting on a firm pillow'),
    'Reclined_Butterfly': (1, 'seen from above: lying on the back, soles together, a pillow under each knee'),
    'Belly_Breathing': (1, 'lying on the back, knees bent, one hand on the belly and one on the chest'),
    'Relaxation_Breathing': (1, 'lying on the back, legs straight, arms a little away from the body'),
    'Thread_The_Needle': (1, 'from hands and knees: one arm slid under the body, that shoulder and the head on the mat'),
    'Half_Kneeling_Ankle_Rock': (2, 'half-kneeling, front heel down: shin upright, then the knee rocked forward past the toes'),
    'Hip_90_90_Switch': (2, 'seen from above: sitting with both knees at 90 degrees, then the knees turned to the other side'),
    'Legs_Up_The_Wall': (1, 'Workout Guide lying-leg-raise frame 1 (Bryl Lim) with a wall added behind the legs'),
    # Dec 23, 2026: the dumbbell moves of a circuit (Workout Guide only has them with a barbell, or not at all) and two warm-ups
    'Devil_Press': (2, 'chest on the floor with both hands on the dumbbells, then standing with both dumbbells overhead'),
    'Dumbbell_Thruster': (2, 'deep squat with the dumbbells on the shoulders, then standing with both overhead'),
    'Push_Up_On_Dumbbells': (2, 'push-up position with the hands on two dumbbells: arms straight, then chest low'),
    'Dumbbell_Snatch': (2, 'squatting down with one hand on a dumbbell on the floor, then standing with that arm straight overhead'),
    'Dumbbell_Push_Press': (2, 'small knee dip with the dumbbells on the shoulders, then standing with both overhead'),
    'Dumbbell_Front_Squat': (2, 'standing with the dumbbells on the shoulders, then in a deep squat'),
    'Dumbbell_Deadlift': (2, 'hips back, knees bent, flat back, dumbbells beside the shins, then standing tall'),
    'Overhead_March': (2, 'dumbbells overhead, one knee lifted, then the other'),
    'Squat_To_Stand': (2, 'deep squat holding the toes, chest up, then hips up and legs long, still holding the toes'),
    'Wall_Angel': (2, 'seen from the front: back and arms on a wall, elbows bent, then the arms slid up'),
}
WG_WALL = ('lying-leg-raise', 1)


def filled_figure(png):
    """Workout Guide frame (white lines on transparent) -> black lines, white inside the body, transparent outside."""
    im = Image.open(png).convert('RGBA')
    a = im.getchannel('A')
    w, h = im.size
    lines = a.point(lambda v: 255 if v > 40 else 0).convert('L')
    pad = Image.new('L', (w + 4, h + 4), 0)
    pad.paste(lines, (2, 2))
    ImageDraw.floodfill(pad, (0, 0), 128)
    outside = pad.crop((2, 2, w + 2, h + 2)).load()
    ap = a.load()
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    px = out.load()
    for y in range(h):
        for x in range(w):
            al = ap[x, y]
            px[x, y] = (0, 0, 0, al) if outside[x, y] == 128 else (255 - al, 255 - al, 255 - al, 255)
    return out


def legs_up_the_wall(wg_root, dest):
    fig = filled_figure(os.path.join(wg_root, 'packages', 'workout-guide', 'assets', WG_WALL[0], 'frame-%d.png' % WG_WALL[1]))
    S, W, H, wx, floor = 4, 560, 512, 372, 434  # drawn 4x larger, then scaled down (smooth lines)
    big = Image.new('RGBA', (W * S, H * S), (255, 255, 255, 255))
    d = ImageDraw.Draw(big)
    for y in range(-20, floor, 16):  # hatching = the wall
        d.line([((wx + 2) * S, (y + 26) * S), ((wx + 22) * S, (y + 6) * S)], fill=(0, 0, 0, 255), width=int(2.6 * S))
    d.rectangle([wx * S, 0, W * S, 10 * S], fill=(255, 255, 255, 255))
    d.rectangle([(wx + 22) * S, 0, W * S, H * S], fill=(255, 255, 255, 255))
    d.rectangle([0, (floor + 2) * S, W * S, H * S], fill=(255, 255, 255, 255))
    d.line([(wx * S, 10 * S), (wx * S, floor * S)], fill=(0, 0, 0, 255), width=int(4.5 * S))
    d.line([(30 * S, floor * S), ((wx + 22) * S, floor * S)], fill=(0, 0, 0, 255), width=int(3.5 * S))
    img = big.resize((W, H), Image.LANCZOS)
    img.alpha_composite(fig, (0, 0))
    img.convert('RGB').save(dest)


def ink_box(png):
    g = Image.open(png).convert('L').point(lambda v: 255 if v < 200 else 0)
    return g.getbbox()


def main():
    wg_root = sys.argv[1] if len(sys.argv) > 1 else 'workout-guide'
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    tmp = tempfile.mkdtemp(prefix='gympal-draw-')
    subprocess.run(['node', os.path.join(root, 'tools', 'drawings', 'poses.mjs'), tmp], check=True)
    legs_up_the_wall(wg_root, os.path.join(tmp, 'Legs_Up_The_Wall_0.png'))
    for ex_id, (n, _) in OWN.items():
        frames = [os.path.join(tmp, '%s_%d.png' % (ex_id, i)) for i in range(n)]
        boxes = [ink_box(f) for f in frames]
        m = 14  # same crop for every frame of one exercise, so the figure doesn't jump
        w, h = Image.open(frames[0]).size
        box = (max(0, min(b[0] for b in boxes) - m), max(0, min(b[1] for b in boxes) - m),
               min(w, max(b[2] for b in boxes) + m), min(h, max(b[3] for b in boxes) + m))
        out_dir = os.path.join(root, 'img', 'ex', ex_id)
        os.makedirs(out_dir, exist_ok=True)
        for old in os.listdir(out_dir):
            if old.endswith('.jpg') and int(old[:-4]) >= n:
                os.remove(os.path.join(out_dir, old))
        for i, f in enumerate(frames):
            crop = os.path.join(tmp, 'crop_%s_%d.png' % (ex_id, i))
            Image.open(f).convert('RGB').crop(box).save(crop)
            subprocess.run(['convert', crop, '-resize', '384x253', '-gravity', 'center', '-background', 'white',
                            '-extent', '400x267', '-strip', '-quality', '80', '-interlace', 'Plane',
                            os.path.join(out_dir, '%d.jpg' % i)], check=True)
    print('own drawings written for', len(OWN), 'exercises')


if __name__ == '__main__':
    main()
