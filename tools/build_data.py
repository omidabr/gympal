#!/usr/bin/env python3
"""Build GymPal's data files and photos. Run once from the repo root:

    python3 tools/build_data.py /path/to/free-exercise-db

(clone it first: git clone --depth 1 https://github.com/yuhonas/free-exercise-db)
Writes data/exercises.json, data/example-plans.json, img/ex/<id>/0.jpg and 1.jpg (400 px wide).
Drawings for the exercises in curated_batch2.DRAW and drawings_swap.DRAW_SWAP are made separately by tools/add_drawings.py,
and GymPal's own drawings (own_drawings.OWN) by tools/own_drawings.py.
The app itself never needs this script.
"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from curated_src import C, PLANS, EXTRA
import curated_batch2 as B2  # batch 2 (Nov 30, 2026): adds to C and EXTRA, plus STEPS, ALT, DRAW
from drawings_swap import DRAW_SWAP  # Nov 30, 2026: guided moves that use a drawing instead of their photo
DRAW = {**B2.DRAW, **DRAW_SWAP}
from own_drawings import OWN  # Dec 13, 2026: GymPal's own drawings (tools/own_drawings.py)
for _i, _alt in B2.ALT.items():
    C[_i]['alt'] = _alt

src = sys.argv[1] if len(sys.argv) > 1 else 'free-exercise-db'
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
db = json.load(open(os.path.join(src, 'dist', 'exercises.json')))
# exercises that are not in free-exercise-db (written by hand, no photos yet)
for i, k in EXTRA.items():
    db.append({'id': i, 'name': k['n'], 'equipment': k['eq'], 'level': k['level'], 'category': k['cat'], 'mechanic': k['mech'],
               'force': None, 'primaryMuscles': [], 'secondaryMuscles': [], 'instructions': k['steps'], 'images': []})
byid = {e['id']: e for e in db}

EQ = {'barbell': 'Barbell', 'dumbbell': 'Dumbbell', 'cable': 'Cable', 'machine': 'Machine',
      'body only': 'Bodyweight', None: 'Bodyweight', 'e-z curl bar': 'Barbell'}
LEVEL = {'beginner': 'Beginner', 'intermediate': 'Intermediate', 'expert': 'Expert'}
MUSCLE = {  # database tag -> (label, group)
    'shoulders': ('Shoulders', 'shoulders'), 'lats': ('Back (lats)', 'back'),
    'middle back': ('Back (mid back)', 'back'), 'lower back': ('Back (lower)', 'back'),
    'traps': ('Back (traps)', 'back'), 'quadriceps': ('Quads', 'quads'),
    'hamstrings': ('Hamstrings', 'hamstrings'), 'glutes': ('Glutes', 'glutes'),
    'calves': ('Calves', 'calves'), 'abdominals': ('Abs', 'abs'), 'chest': ('Chest', 'chest'),
    'biceps': ('Biceps', 'biceps'), 'triceps': ('Triceps', 'triceps'), 'forearms': ('Forearms', 'forearms'),
    'adductors': ('Inner thigh (adductors)', 'inner'), 'abductors': ('Hips (outer)', 'hips'),
    'neck': ('Neck', 'neck')}
GROUP_BY_WORD = {'Chest': 'chest', 'Shoulders': 'shoulders', 'Back': 'back', 'Biceps': 'biceps',
    'Triceps': 'triceps', 'Forearms': 'forearms', 'Abs': 'abs', 'Obliques': 'abs', 'Hip flexors': 'hips',
    'Glutes': 'glutes', 'Quads': 'quads', 'Hamstrings': 'hamstrings', 'Calves': 'calves',
    'Inner thigh': 'inner', 'Hips': 'hips', 'Neck': 'neck'}
LVL = {'M': 'Main', 'S': 'Secondary', 'm': 'Minor'}

def clean_name(n):
    return re.sub(r'\s+', ' ', n).strip()

def parse_mu(s):
    out = []
    for part in s.split(';'):
        label, lvl = part.strip().rsplit(':', 1)
        word = re.split(r' \(', label)[0]
        if word not in GROUP_BY_WORD:
            raise SystemExit('unknown muscle word: ' + label)
        out.append([label, lvl, GROUP_BY_WORD[word]])
    return out

def db_muscles(e):
    out = []
    for lvl, tags in (('M', e['primaryMuscles']), ('S', e['secondaryMuscles'])):
        for t in tags:
            label, g = MUSCLE[t]
            out.append([label, lvl, g])
    return out

exercises = []
for e in db:
    c = C.get(e['id'])
    x = {
        'id': e['id'],
        'name': (c or {}).get('n') or clean_name(e['name']),
        'eq': EQ.get((c or {}).get('eq') or e['equipment'], 'Other'),
        'level': LEVEL.get((c or {}).get('level') or e['level'], 'Beginner'),
        'cat': e['category'],
        'mech': e['mechanic'],
        'muscles': parse_mu(c['mu']) if c else db_muscles(e),
        'steps': (c or {}).get('steps') or B2.STEPS.get(e['id']) or e['instructions'],
        'photos': OWN[e['id']][0] if e['id'] in OWN else len(DRAW[e['id']][1]) if e['id'] in DRAW else len(e.get('images', [])),
    }
    if e['equipment'] == 'machine' and 'machine' not in x['name'].lower():
        pass
    gear = []
    if c and c.get('bench'): gear.append('Bench')
    if gear: x['gear'] = gear
    if c:
        x['curated'] = 1
        x['log'] = c.get('log', 'wr')
        if c.get('bar'): x['bar'] = 1
        x['cues'] = c['cues']; x['mistakes'] = c['mist']; x['safety'] = c['safe']; x['setup'] = c['setup']
        x['syn'] = c.get('syn', [])
        if c.get('searchName'): x['searchName'] = c['searchName']  # for the Learn more links, when the real name searches badly
        x['alt'] = [[a, t] for a, t in c['alt']]
        if c.get('rv'): x['review'] = c['rv']
    else:
        x['log'] = 'time' if e['category'] == 'stretching' and False else 'wr'
    exercises.append(x)

# auto alternatives for the rest: same main muscle, same movement type, other equipment first
ids_ok = {x['id'] for x in exercises}
for x in exercises:
    if x.get('curated'):
        for a, _ in x['alt']:
            if a not in ids_ok: raise SystemExit('bad alt id %s in %s' % (a, x['id']))
        continue
    e = byid[x['id']]
    if not e['primaryMuscles']: x['alt'] = []; continue
    cand = [y for y in db if y['id'] != x['id'] and y['primaryMuscles'][:1] == e['primaryMuscles'][:1]
            and y['mechanic'] == e['mechanic'] and y['force'] == e['force'] and y['category'] == e['category']
            and y['level'] == 'beginner']
    cand.sort(key=lambda y: (y['equipment'] == e['equipment'], y['id']))
    x['alt'] = [[y['id'], ''] for y in cand[:3]]

import safety_notes   # short safety notes by family for exercises that are not hand-written yet
safety_notes.apply(exercises)
import muscle_notes   # the 30 "Start with these" exercises: a sentence per main muscle, where to feel it
muscle_notes.apply(exercises)
json.dump(exercises, open(os.path.join(root, 'data', 'exercises.json'), 'w'), separators=(',', ':'), ensure_ascii=False)

plans = []
for p in PLANS:
    q = dict(id=p['id'], name=p['name'], note=p['note'], days=[])
    if p.get('home'): q['home'] = True   # trained at home: less setup time per exercise in the time guess
    if p.get('add'): q['add'] = p['add']   # 'list': its link only adds it to My plans, the plan in use stays
    if p.get('code'): q['code'] = p['code']   # a plan sent by link (#/get/<code>): hidden from Examples until added
    for d in p['days']:
        items = []
        # a circuit day (js/circuit.js): its items are made from the circuit, the same way as toItems() there
        c = d.get('circuit')
        if c:
            for m in c['moves'] + [c[k] for k in ('start', 'finish') if c.get(k)]:
                if m['id'] not in ids_ok: raise SystemExit('bad circuit id ' + m['id'])
            run = lambda r: [{'id': r['id'], 'sets': 1, 'reps': r['amount']}] if r else []
            items = run(c.get('start')) + [{'id': m['id'], 'sets': len(c['reps']), 'reps': ', '.join(map(str, c['reps'])), **({'note': m['note']} if m.get('note') else {})}
                                           for m in c['moves']] + run(c.get('finish'))
        for t in d.get('items', []):
            i, s, r = t[:3]
            if i not in ids_ok: raise SystemExit('bad plan id ' + i)
            it = {'id': i, 'sets': s, 'reps': r}
            if len(t) > 3 and t[3]: it['rest'] = t[3]
            if len(t) > 4 and t[4]: it['note'] = t[4]
            if len(t) > 5 and t[5] is not None: it['short'] = t[5]   # sets in the short version (0 = left out)
            if len(t) > 6 and t[6]: it['ss'] = True   # back to back with the next item (superset); rest only after the group
            items.append(it)
        day = {'name': d['name'], 'items': items}
        if c: day['circuit'] = c
        if d.get('extra'): day['extra'] = True   # not in the up-next order (e.g. yoga on rest days)
        # optional warm-up checklist: (exercise id or None, amount, short cue, own name or None); ticked, never logged
        if d.get('warmup'):
            day['warmup'] = []
            for t in d['warmup']:
                i, amount, cue = t[:3]
                if i and i not in ids_ok: raise SystemExit('bad warm-up id ' + i)
                w = {}
                if i: w['ex'] = i
                if len(t) > 3 and t[3]: w['name'] = t[3]
                w['amount'] = amount
                if cue: w['cue'] = cue
                if len(t) > 4 and t[4]: w['rounds'] = t[4]   # done this many times, together with its neighbours
                day['warmup'].append(w)
        # optional timer blocks after the exercises (finishers): dict(name, type, cfg, short); cfg = the interval timer's setup
        if d.get('timers'):
            day['timers'] = []
            for t in d['timers']:
                if t['type'] not in ('tabata', 'emom', 'amrap'): raise SystemExit('bad timer type ' + t['type'])
                tb = {'name': t['name'], 'type': t['type'], 'cfg': t['cfg']}
                if t.get('short'): tb['short'] = True
                day['timers'].append(tb)
        q['days'].append(day)
    plans.append(q)
json.dump(plans, open(os.path.join(root, 'data', 'example-plans.json'), 'w'), indent=1)

# photos: 400 px wide, stripped, progressive
n = 0
for e in db:
    if e['id'] in DRAW or e['id'] in OWN: continue  # drawings come from tools/add_drawings.py and tools/own_drawings.py
    for i, rel in enumerate(e.get('images', [])):
        out = os.path.join(root, 'img', 'ex', e['id'], '%d.jpg' % i)
        if os.path.exists(out): continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(['convert', os.path.join(src, 'exercises', rel), '-resize', '400x', '-strip',
                        '-quality', '70', '-interlace', 'Plane', out], check=True)
        n += 1
print('exercises', len(exercises), 'curated', sum(1 for x in exercises if x.get('curated')), 'photos written', n)
