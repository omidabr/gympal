"""Build data/i18n/<lang>.json (names, muscles, equipment, labels, search words) and
data/i18n/<lang>-text.json (steps, cues, mistakes, safety, setup) for Farsi (fa) and Italian (it).

Sources, all in this folder (edit these, not the JSON in data/i18n):
- names.txt          English name | Farsi name | Italian name   (one line per exercise)
- plans_<lang>.json  example plans (name, note, day names, item notes, warm-up names, amounts and cues)
- terms_<lang>.json  labels on the exercise page, muscles, equipment, level, type, search words, timer moves
- text_<lang>_*.json {exercise id: {"cues": [...], "mistakes": [...], "safety": [...], "setup": [...], "steps": [...]}}
  Each list must have the same number of lines as the English one.

Run: python3 tools/i18n/build.py   (prints what is still missing)
"""
import json, glob, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
LANGS = ['fa', 'it']
FIELDS = ['cues', 'mistakes', 'safety', 'setup', 'steps', 'does', 'feel']

ex = json.load(open(os.path.join(ROOT, 'data', 'exercises.json'), encoding='utf-8'))
by_name = {e['name']: e for e in ex}
by_id = {e['id']: e for e in ex}

names = {l: {} for l in LANGS}
for n, line in enumerate(open(os.path.join(HERE, 'names.txt'), encoding='utf-8'), 1):
    line = line.rstrip('\n')
    if not line.strip() or line.startswith('#'):
        continue
    parts = line.split(' | ')
    if len(parts) != 3:
        sys.exit(f'names.txt line {n}: needs 3 columns, has {len(parts)}: {line!r}')
    en, fa, it = (p.strip() for p in parts)
    e = by_name.get(en)
    if not e:
        sys.exit(f'names.txt line {n}: no exercise called {en!r}')
    if fa: names['fa'][e['id']] = fa
    if it: names['it'][e['id']] = it

problems = 0
os.makedirs(os.path.join(ROOT, 'data', 'i18n'), exist_ok=True)
for l in LANGS:
    terms = json.load(open(os.path.join(HERE, f'terms_{l}.json'), encoding='utf-8'))
    text = {}
    for f in sorted(glob.glob(os.path.join(HERE, f'text_{l}_*.json'))):
        for i, t in json.load(open(f, encoding='utf-8')).items():
            e = by_id.get(i)
            if not e:
                print(f'{os.path.basename(f)}: unknown id {i}'); problems += 1; continue
            for k, v in t.items():
                if k not in FIELDS:
                    print(f'{os.path.basename(f)} {i}: unknown field {k}'); problems += 1
                elif len(v) != len(e.get(k) or []):
                    print(f'{os.path.basename(f)} {i}.{k}: {len(v)} lines, English has {len(e.get(k) or [])}'); problems += 1
            text.setdefault(i, {}).update({k: v for k, v in t.items() if k in FIELDS})
    out = {'names': {i: names[l][i] for i in sorted(names[l])}, **terms}
    # example plans: name, note, day names and short day titles, and the short notes on plan items
    pt = json.load(open(os.path.join(HERE, f'plans_{l}.json'), encoding='utf-8'))
    ex_plans = {p['id']: p for p in json.load(open(os.path.join(ROOT, 'data', 'example-plans.json'), encoding='utf-8'))}
    for pid, t in pt['plans'].items():
        p = ex_plans.get(pid)
        if not p:
            print(f'plans_{l}.json: unknown plan {pid}'); problems += 1; continue
        for k in ('days', 'titles'):
            if len(t.get(k, [])) != len(p['days']):
                print(f'plans_{l}.json {pid}.{k}: {len(t.get(k, []))} days, the plan has {len(p["days"])}'); problems += 1
    item_notes = {i['note'] for p in ex_plans.values() for d in p['days'] for i in d['items'] if i.get('note')}
    # warm-up items: own name, amount and cue are translated the same way as item notes
    item_notes |= {w[k] for p in ex_plans.values() for d in p['days'] for w in d.get('warmup', []) for k in ('name', 'amount', 'cue') if w.get(k)}
    # circuit days: the amounts of start and finish (the moves' notes are on the items)
    item_notes |= {d['circuit'][k]['amount'] for p in ex_plans.values() for d in p['days'] if d.get('circuit') for k in ('start', 'finish') if d['circuit'].get(k)}
    # timer blocks: name, moves and note
    for p in ex_plans.values():
        for d in p['days']:
            for t in d.get('timers', []):
                item_notes |= {x for x in [t.get('name'), t['cfg'].get('note')] + t['cfg'].get('moves', []) if x}
    for nt in sorted(item_notes - set(pt['planNotes'])):
        print(f'plans_{l}.json: no translation for item note "{nt}"'); problems += 1
    out['plans'], out['planNotes'] = pt['plans'], pt['planNotes']
    # English day name -> translated, for the workout header (workouts are saved under the English name)
    out['planDays'] = {d['name']: t['days'][i] for pid, t in pt['plans'].items() if pid in ex_plans for i, d in enumerate(ex_plans[pid]['days']) if i < len(t.get('days', []))}
    json.dump(out, open(os.path.join(ROOT, 'data', 'i18n', f'{l}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    json.dump({i: text[i] for i in sorted(text)}, open(os.path.join(ROOT, 'data', 'i18n', f'{l}-text.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    muscles = {m[0] for e in ex for m in e['muscles']}
    miss_m = sorted(muscles - set(terms.get('muscles', {})))
    no_name = [e['name'] for e in ex if e['id'] not in names[l]]
    cur = [e for e in ex if e.get('curated')]
    no_guide = [e['id'] for e in cur if not all(k in text.get(e['id'], {}) for k in FIELDS if e.get(k))]
    no_steps = [e['id'] for e in ex if not e.get('curated') and e.get('steps') and 'steps' in text.get(e['id'], {})]
    print(f'{l}: names {len(ex) - len(no_name)}/{len(ex)}, full guides {len(cur) - len(no_guide)}/{len(cur)}, '
          f'database steps {len(no_steps)}/{len([e for e in ex if not e.get("curated") and e.get("steps")])}, muscles missing {miss_m or "none"}')
    if '-v' in sys.argv:
        print('  no name:', no_name[:20], '…' if len(no_name) > 20 else '')
        print('  no full guide:', no_guide[:20], '…' if len(no_guide) > 20 else '')
sys.exit(1 if problems else 0)
