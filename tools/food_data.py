#!/usr/bin/env python3
"""Makes data/foods.json for the food diary: about 340 everyday foods and 22 Iranian dishes.

  python3 tools/food_data.py <SR Legacy json> <Foundation json>

Numbers per 100 g come from USDA FoodData Central (public domain), https://fdc.nal.usda.gov/download-datasets :
"SR Legacy" (April 2018, JSON) and "Foundation Foods" (December 2025, JSON). Which food is which, the Farsi names and
the household measures are in tools/food_list.txt.

The Iranian dishes are not in the USDA list. They are worked out here from the ingredients of ONE portion, each with a
small and a large amount, so the app shows a range. The amounts are our own estimate of home cooking.
"""
import json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
KCAL, PROTEIN, CARBS, FAT = '208', '203', '205', '204'

# id, English, Farsi, what one portion is, [(food id from food_list.txt, small g, large g)], search words
# Meat is weighed cooked and without bone. The Persian stews are WITHOUT the rice, so rice is added on its own.
DISHES = [
    ('ghormeh-sabzi', 'Ghormeh sabzi, without rice', 'قورمه‌سبزی، بدون برنج', 'portion',
     [('lamb-stew', 50, 90), ('kidney-beans', 30, 50), ('spinach', 50, 80), ('herbs', 20, 30), ('onion-cooked', 15, 25), ('sunflower-oil', 12, 22)], 'gormeh herb stew'),
    ('gheymeh', 'Gheymeh, without rice', 'قیمه، بدون برنج', 'portion',
     [('lamb-stew', 40, 80), ('split-peas', 30, 50), ('tomato-paste', 10, 15), ('onion-cooked', 15, 25), ('fries', 20, 40), ('sunflower-oil', 10, 18)], 'qeymeh split pea stew'),
    ('fesenjan', 'Fesenjan with chicken, without rice', 'فسنجان با مرغ، بدون برنج', 'portion',
     [('chicken-stewed', 70, 110), ('walnuts', 35, 55), ('onion-cooked', 15, 25), ('sugar', 8, 18), ('sunflower-oil', 2, 8)], 'fesenjoon walnut stew'),
    ('khoresh-bademjan', 'Khoresh bademjan, without rice', 'خورش بادمجان، بدون برنج', 'portion',
     [('lamb-stew', 40, 80), ('eggplant', 120, 180), ('tomato-paste', 10, 15), ('onion-cooked', 15, 25), ('sunflower-oil', 14, 26)], 'aubergine eggplant stew'),
    ('abgoosht', 'Abgoosht (dizi), without bread', 'آبگوشت (دیزی)، بدون نان', 'portion',
     [('lamb-stew', 60, 100), ('chickpeas', 30, 50), ('white-beans', 30, 50), ('potato', 70, 120), ('tomato-paste', 5, 12), ('ghee', 5, 15)], 'dizi'),
    ('koobideh', 'Kebab koobideh', 'کباب کوبیده', 'skewer',
     [('beef-mince20', 70, 100), ('onion-cooked', 8, 15)], 'kabab kubideh'),
    ('joojeh', 'Joojeh kebab (chicken)', 'جوجه‌کباب', 'skewer',
     [('chicken-breast', 100, 150), ('sunflower-oil', 3, 8)], 'jujeh kabab'),
    ('barg', 'Kebab barg', 'کباب برگ', 'skewer',
     [('beef-fillet', 90, 130), ('sunflower-oil', 3, 8)], 'kabab steak'),
    ('zereshk-polo', 'Zereshk polo with chicken', 'زرشک‌پلو با مرغ', 'plate',
     [('rice', 200, 250), ('chicken-stewed', 100, 150), ('sugar', 3, 6), ('sunflower-oil', 10, 18)], 'barberry rice'),
    ('baghali-polo', 'Baghali polo with lamb shank', 'باقالی‌پلو با ماهیچه', 'plate',
     [('rice', 180, 230), ('fava-green', 50, 80), ('lamb-shank', 110, 160), ('sunflower-oil', 8, 16)], 'mahicheh broad bean rice'),
    ('loobia-polo', 'Loobia polo', 'لوبیاپلو', 'plate',
     [('rice', 180, 230), ('green-beans', 40, 60), ('lamb-stew', 30, 60), ('tomato-paste', 8, 14), ('sunflower-oil', 10, 18)], 'lubia green bean rice'),
    ('adas-polo', 'Adas polo, without meat', 'عدس‌پلو، بدون گوشت', 'plate',
     [('rice', 180, 230), ('lentils', 60, 90), ('raisins', 10, 20), ('sunflower-oil', 8, 16)], 'lentil rice'),
    ('tahchin', 'Tahchin with chicken', 'ته‌چین مرغ', 'piece',
     [('rice', 150, 200), ('chicken-stewed', 40, 70), ('yogurt-whole', 20, 30), ('egg', 12, 25), ('sunflower-oil', 10, 18)], 'saffron rice cake'),
    ('ash-reshteh', 'Ash reshteh', 'آش رشته', 'bowl',
     [('flour', 20, 30), ('chickpeas', 20, 30), ('kidney-beans', 20, 30), ('lentils', 15, 25), ('spinach', 40, 60), ('yogurt-greek', 15, 30), ('onion-cooked', 10, 20), ('sunflower-oil', 6, 14)], 'aash noodle soup kashk'),
    ('adasi', 'Adasi (lentil soup)', 'عدسی', 'bowl',
     [('lentils', 150, 200), ('potato', 20, 40), ('onion-cooked', 10, 20), ('sunflower-oil', 3, 8)], 'lentil breakfast'),
    ('kashk-bademjan', 'Kashk-e bademjan, without bread', 'کشک بادمجان، بدون نان', 'portion',
     [('eggplant', 150, 200), ('yogurt-greek', 25, 50), ('walnuts', 5, 10), ('onion-cooked', 15, 25), ('sunflower-oil', 14, 26)], 'aubergine eggplant dip'),
    ('mirza-ghasemi', 'Mirza ghasemi, without bread', 'میرزاقاسمی، بدون نان', 'portion',
     [('eggplant', 130, 170), ('tomato', 60, 90), ('egg', 30, 50), ('garlic', 4, 9), ('sunflower-oil', 12, 20)], 'aubergine eggplant egg'),
    ('kookoo-sabzi', 'Kookoo sabzi', 'کوکو سبزی', 'slice',
     [('egg', 45, 70), ('herbs', 40, 60), ('walnuts', 3, 6), ('sunflower-oil', 6, 12)], 'kuku herb omelette'),
    ('kotlet', 'Kotlet', 'کتلت', 'piece',
     [('beef-mince20', 20, 32), ('potato', 20, 35), ('egg', 4, 8), ('sunflower-oil', 3, 7)], 'cutlet meat patty'),
    ('olivieh', 'Salad olivieh', 'سالاد الویه', 'bowl',
     [('chicken-stewed', 30, 50), ('potato', 60, 90), ('egg', 20, 35), ('peas', 10, 20), ('pickles', 15, 25), ('mayonnaise', 18, 32)], 'olivier chicken potato salad'),
    ('doogh', 'Doogh', 'دوغ', 'glass (200 ml)',
     [('yogurt-whole', 60, 100)], 'yogurt drink ayran'),
    ('flatbread', 'Sangak, barbari or lavash bread', 'نان سنگک، بربری یا لواش', 'palm-size piece (30 g)',
     [('flour', 20, 24)], 'flat bread nan'),
]


def main(paths):
    usda = {}
    for path in paths:
        for foods in json.load(open(path)).values():
            for x in foods:
                usda[x['fdcId']] = {a['nutrient']['number']: a.get('amount') for a in reversed(x.get('foodNutrients', []))}
    groups, foods, by_id = [], [], {}
    for line in open(os.path.join(HERE, 'food_list.txt'), encoding='utf-8'):
        line = line.strip()
        if not line or line[0] == '#':
            continue
        if line[0] == '=':
            groups.append(line[1:].strip()); continue
        part = [p.strip() for p in line.split('|')] + ['']
        n = usda[int(part[3])]
        kcal = n.get(KCAL) or n.get('957') or n.get('958')
        v = [round(kcal)] + [max(0, round(n[k], 1)) for k in (PROTEIN, CARBS, FAT)]
        f = {'id': part[0], 'n': part[1], 'fa': part[2], 'g': len(groups) - 1, 'v': v,
             'm': [[a, float(b) if '.' in b else int(b)] for a, b in (m.rsplit('=', 1) for m in part[4].split(';'))]}
        if part[5]:
            f['s'] = part[5]
        assert f['id'] not in by_id, 'twice: ' + f['id']
        by_id[f['id']] = f; foods.append(f)
    groups.insert(0, 'Iranian dishes')
    for f in foods:
        f['g'] += 1
    dishes = []
    for did, en, fa, unit, parts, words in DISHES:
        assert did not in by_id, 'twice: ' + did
        total = lambda col: [sum(by_id[i]['v'][n] * p[col] / 100 for i, *p in parts) for n in range(4)]
        lo, hi = total(0), total(1)
        ten = lambda x, fn: fn(x / 10) * 10
        dishes.append({'id': did, 'n': en, 'fa': fa, 'g': 0, 'u': unit,
                       'lo': [ten(lo[0], math.floor)] + [math.floor(x) for x in lo[1:]],
                       'hi': [ten(hi[0], math.ceil)] + [math.ceil(x) for x in hi[1:]], 's': words})
    out = {'source': 'USDA FoodData Central, SR Legacy 2018 and Foundation Foods 2025', 'groups': groups, 'foods': dishes + foods}
    with open(os.path.join(HERE, '..', 'data', 'foods.json'), 'w', encoding='utf-8') as fh:
        dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
        fh.write('{"source":%s,\n"groups":%s,\n"foods":[\n%s\n]}\n' % (dump(out['source']), dump(groups), ',\n'.join(map(dump, out['foods']))))
    print(len(foods), 'foods,', len(dishes), 'dishes')
    for d in dishes:
        print(d['n'], '|', d['u'], '| protein', d['lo'][1], 'to', d['hi'][1], '| kcal', d['lo'][0], 'to', d['hi'][0])


main(sys.argv[1:])
