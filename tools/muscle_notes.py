"""For the 30 "Start with these" exercises (START): one sentence per main muscle, shown in "Muscles worked" (Farid's idea 7, field `does`,
same order as the main muscles), and one line on where to feel it, shown first in Safety (idea 35, field `feel`).
Each text is (English, Farsi, Italian). START is also the order of the "Start with these" list in Exercises (field `start`: 1 to 30).

Used by tools/build_data.py (through apply) and by: python3 tools/muscle_notes.py  (updates data/exercises.json
and tools/i18n/text_<lang>_22.json; then run python3 tools/i18n/build.py)
"""
import json, os

def feel(en, fa, it, pen, pfa, pit):
    """where it should work, and where pain means stop"""
    return (f'You should feel it in {en}. Pain in {pen}? Stop.', f'باید در {fa} حسش کنید. {pfa} درد گرفت؟ حرکت را قطع کنید.', f'Devi sentirlo {it}. Dolore {pit}? Fermati.')

KNEE = ('your knees', 'زانوهایتان', 'alle ginocchia')
KNEEBACK = ('your knees or lower back', 'زانو یا پایین کمرتان', 'alle ginocchia o alla parte bassa della schiena')
BACK = ('your lower back', 'پایین کمرتان', 'alla parte bassa della schiena')
SHOULDER = ('your shoulders', 'شانه‌هایتان', 'alle spalle')
ELBOW = ('your elbows or wrists', 'آرنج یا مچتان', 'ai gomiti o ai polsi')
CHEST = ('your chest and the back of your arms', 'سینه و پشت بازوهایتان', 'nel petto e dietro le braccia')
THIGHS = ('the front of your thighs and your glutes', 'جلوی ران و باسنتان', 'davanti alle cosce e nei glutei')
MIDBACK = ('your back, not only your arms', 'پشتتان، نه فقط بازوهایتان', 'nella schiena, non solo nelle braccia')

PUSH_CHEST = ('Chest: brings your upper arms forward to push the weight away.', 'سینه: بازوهایتان را جلو می‌آورد تا وزنه را دور کند.', 'Petto: porta le braccia in avanti per spingere via il peso.')
PUSHUP_CHEST = ('Chest: brings your upper arms forward to push your body up.', 'سینه: بازوهایتان را جلو می‌آورد تا بدنتان را بالا ببرد.', 'Petto: porta le braccia in avanti per spingere su il corpo.')
QUAD_UP = ('Quads: straighten your knees on the way up.', 'چهارسر ران: در مسیر بالا زانوهایتان را صاف می‌کند.', 'Quadricipiti: raddrizzano le ginocchia mentre sali.')
GLUTE_UP = ('Glutes: straighten your hips on the way up.', 'باسن: در مسیر بالا لگنتان را صاف می‌کند.', 'Glutei: raddrizzano le anche mentre sali.')
PRESS_DELT = ('Front of the shoulder: lifts your upper arms overhead.', 'جلوی شانه: بازوهایتان را بالای سر می‌برد.', 'Davanti alla spalla: porta le braccia sopra la testa.')
BICEPS = ('Biceps: bends your elbow to lift the weight, and slows it on the way down.', 'جلو بازو: آرنج را خم می‌کند تا وزنه بالا بیاید و در پایین آمدن سرعتش را می‌گیرد.', 'Bicipiti: piega il gomito per alzare il peso e lo frena mentre scende.')

NOTES = {
 'Leg_Press': ([('Quads: straighten your knees to push the platform away.', 'چهارسر ران: زانوهایتان را صاف می‌کند تا صفحه را دور کند.', 'Quadricipiti: raddrizzano le ginocchia per spingere via la pedana.')], feel(*THIGHS, *KNEEBACK)),
 'Bodyweight_Squat': ([QUAD_UP, GLUTE_UP], feel(*THIGHS, *KNEEBACK)),
 'Goblet_Squat': ([QUAD_UP, GLUTE_UP], feel(*THIGHS, *KNEEBACK)),
 'Bodyweight_Walking_Lunge': ([('Quads: straighten the front knee to push you up.', 'چهارسر ران: زانوی جلو را صاف می‌کند تا بالا بیایید.', 'Quadricipiti: raddrizzano il ginocchio davanti per farti salire.'),
   ('Glutes: straighten the hip of the front leg.', 'باسن: لگن پای جلو را صاف می‌کند.', "Glutei: raddrizzano l'anca della gamba davanti.")], feel(*THIGHS, *KNEE)),
 'Leg_Extensions': ([('Quads: straighten your knees to lift the pad.', 'چهارسر ران: زانوهایتان را صاف می‌کند تا پد بالا برود.', 'Quadricipiti: raddrizzano le ginocchia per alzare il cuscinetto.')], feel('the front of your thighs', 'جلوی رانتان', 'davanti alle cosce', *KNEE)),
 'Seated_Leg_Curl': ([('Hamstrings: bend your knees to pull the pad down.', 'پشت ران: زانوهایتان را خم می‌کند تا پد پایین برود.', 'Femorali: piegano le ginocchia per tirare giù il cuscinetto.')], feel('the back of your thighs', 'پشت رانتان', 'dietro le cosce', *KNEE)),
 'Stiff-Legged_Dumbbell_Deadlift': ([('Hamstrings: stretch on the way down, then help pull your hips forward.', 'پشت ران: در پایین رفتن کش می‌آید و بعد کمک می‌کند لگنتان جلو بیاید.', 'Femorali: si allungano mentre scendi, poi aiutano a portare le anche in avanti.'),
   ('Glutes: push your hips forward to stand up.', 'باسن: لگنتان را جلو می‌برد تا بایستید.', 'Glutei: spingono le anche in avanti per tornare in piedi.')], feel('the back of your thighs and your glutes', 'پشت ران و باسنتان', 'dietro le cosce e nei glutei', *BACK)),
 'Butt_Lift_Bridge': ([('Glutes: push your hips up and hold them there.', 'باسن: لگنتان را بالا می‌برد و همان‌جا نگه می‌دارد.', 'Glutei: spingono su il bacino e lo tengono in alto.')], feel('your glutes', 'باسنتان', 'nei glutei', *BACK)),
 'Thigh_Abductor': ([('Side of the glutes: moves your legs apart.', 'کنار باسن: پاهایتان را از هم باز می‌کند.', 'Lato dei glutei: allontana le gambe.'), ('Outer hips: help open the legs and slow them on the way back.', 'بیرون لگن: به باز شدن پاها کمک می‌کند و در برگشت سرعتشان را می‌گیرد.', 'Esterno delle anche: aiuta ad aprire le gambe e le frena al ritorno.')], feel('the sides of your hips', 'کنارهٔ لگنتان', 'ai lati delle anche', 'your hips or knees', 'مفصل لگن یا زانویتان', 'alle anche o alle ginocchia')),
 'Thigh_Adductor': ([('Inner thigh: brings your legs together.', 'داخل ران: پاهایتان را به هم نزدیک می‌کند.', 'Interno coscia: avvicina le gambe.')], feel('your inner thighs', 'داخل رانتان', "nell'interno coscia", 'your groin', 'کشالهٔ رانتان', "all'inguine")),
 'Standing_Calf_Raises': ([('Calves: lift your heels, and slow you on the way down.', 'ساق پا: پاشنه‌هایتان را بالا می‌برد و در پایین آمدن سرعتتان را می‌گیرد.', 'Polpacci: alzano i talloni e ti frenano mentre scendi.')], feel('your calves', 'ساق پایتان', 'nei polpacci', 'your heel or ankle', 'پاشنه یا مچ پایتان', 'al tallone o alla caviglia')),
 'Machine_Bench_Press': ([PUSH_CHEST], feel(*CHEST, *SHOULDER)),
 'Dumbbell_Bench_Press': ([PUSH_CHEST], feel(*CHEST, *SHOULDER)),
 'Knee_Push-Up': ([PUSHUP_CHEST], feel(*CHEST, 'your shoulders or wrists', 'شانه یا مچتان', 'alle spalle o ai polsi')),
 'Incline_Push-Up': ([PUSHUP_CHEST], feel(*CHEST, 'your shoulders or wrists', 'شانه یا مچتان', 'alle spalle o ai polsi')),
 'Butterfly': ([('Chest: brings your arms together in front of you.', 'سینه: دست‌هایتان را جلوی بدن به هم نزدیک می‌کند.', 'Petto: avvicina le braccia davanti a te.')], feel('your chest', 'سینه‌تان', 'nel petto', *SHOULDER)),
 'Wide-Grip_Lat_Pulldown': ([('Lats: pull your upper arms down to your sides.', 'زیربغل: بازوهایتان را به طرف پهلوها پایین می‌کشد.', 'Dorsali: tirano le braccia giù verso i fianchi.')], feel('the sides of your back', 'کناره‌های پشتتان', 'ai lati della schiena', *SHOULDER)),
 'Seated_Cable_Rows': ([('Mid back: pulls your shoulder blades together.', 'میانهٔ پشت: کتف‌هایتان را به هم نزدیک می‌کند.', 'Centro della schiena: avvicina le scapole.')], feel(*MIDBACK, *BACK)),
 'One-Arm_Dumbbell_Row': ([('Lats: pull your upper arm back, toward your hip.', 'زیربغل: بازویتان را عقب، به طرف لگن می‌کشد.', "Dorsali: tirano il braccio indietro, verso l'anca."), ('Mid back: pulls the shoulder blade back.', 'میانهٔ پشت: کتف را عقب می‌کشد.', 'Centro della schiena: tira indietro la scapola.')], feel(*MIDBACK, *BACK)),
 'Machine_Shoulder_Military_Press': ([PRESS_DELT], feel('your shoulders and the back of your arms', 'شانه‌ها و پشت بازوهایتان', 'nelle spalle e dietro le braccia', 'your neck, or a pinch in the shoulder', 'گردنتان، یا مفصل شانه‌تان', "al collo, o una fitta alla spalla")),
 'Seated_Dumbbell_Press': ([PRESS_DELT], feel('your shoulders and the back of your arms', 'شانه‌ها و پشت بازوهایتان', 'nelle spalle e dietro le braccia', 'your neck, or a pinch in the shoulder', 'گردنتان، یا مفصل شانه‌تان', "al collo, o una fitta alla spalla")),
 'Side_Lateral_Raise': ([('Side of the shoulder: lifts your arms out to the sides.', 'کنار شانه: دست‌هایتان را به دو طرف بالا می‌برد.', 'Lato della spalla: alza le braccia di lato.')], feel('the sides of your shoulders', 'کنار شانه‌هایتان', 'ai lati delle spalle', 'your neck, or a pinch in the shoulder', 'گردنتان، یا مفصل شانه‌تان', "al collo, o una fitta alla spalla")),
 'Face_Pull': ([('Back of the shoulder: pulls your upper arms back.', 'پشت شانه: بازوهایتان را عقب می‌کشد.', 'Dietro la spalla: tira indietro le braccia.')], feel('the back of your shoulders and your upper back', 'پشت شانه‌ها و بالای پشتتان', 'dietro le spalle e nella parte alta della schiena', *SHOULDER)),
 'Dumbbell_Bicep_Curl': ([BICEPS], feel('the front of your upper arms', 'جلوی بازوهایتان', 'davanti alle braccia', *ELBOW)),
 'Hammer_Curls': ([BICEPS], feel('the front of your upper arms and your forearms', 'جلوی بازو و ساعدهایتان', 'davanti alle braccia e negli avambracci', *ELBOW)),
 'Triceps_Pushdown_-_Rope_Attachment': ([('Triceps: straightens your elbows to push the rope down.', 'پشت بازو: آرنج‌هایتان را صاف می‌کند تا طناب پایین برود.', 'Tricipiti: raddrizzano i gomiti per spingere giù la corda.')], feel('the back of your upper arms', 'پشت بازوهایتان', 'dietro le braccia', *ELBOW)),
 'Plank': ([('Abs: stop your lower back from sagging.', 'شکم: نمی‌گذارد پایین کمرتان پایین بیفتد.', 'Addominali: non lasciano cedere la parte bassa della schiena.')], feel('your belly', 'شکمتان', "nell'addome", *BACK)),
 'Dead_Bug': ([('Abs: keep your lower back on the floor while your arm and leg move.', 'شکم: وقتی دست و پایتان حرکت می‌کند، پایین کمرتان را روی زمین نگه می‌دارد.', 'Addominali: tengono la parte bassa della schiena a terra mentre muovi braccio e gamba.')], feel('your belly', 'شکمتان', "nell'addome", *BACK)),
 'Bird_Dog': ([('Lower back: keeps your spine still while your arm and leg reach out.', 'پایین کمر: وقتی دست و پایتان دراز می‌شود، ستون فقراتتان را ثابت نگه می‌دارد.', 'Parte bassa della schiena: tiene ferma la colonna mentre allunghi braccio e gamba.')], feel('your belly, back and glutes, working gently', 'شکم، کمر و باسنتان، به‌آرامی', "nell'addome, nella schiena e nei glutei, senza sforzo eccessivo", 'your back or shoulder', 'کمر یا شانه‌تان', 'alla schiena o alla spalla')),
 'Crunches': ([('Abs: curl your upper body up from the floor.', 'شکم: بالاتنه‌تان را از زمین جمع می‌کند و بالا می‌آورد.', 'Addominali: arrotolano la parte alta del corpo su da terra.')], feel('your belly', 'شکمتان', "nell'addome", 'your neck or lower back', 'گردن یا پایین کمرتان', 'al collo o alla parte bassa della schiena')),
}
START = list(NOTES)   # legs, chest, back, shoulders, arms, core

def apply(exercises):
    by = {x['id']: x for x in exercises}
    for n, i in enumerate(START, 1):
        x = by.get(i)
        if not x: raise SystemExit('muscle_notes: unknown id ' + i)
        does, fl = NOTES[i]
        if len(does) != sum(m[1] == 'M' for m in x['muscles']): raise SystemExit('muscle_notes: one sentence per main muscle, please: ' + i)
        x['start'], x['does'], x['feel'] = n, [t[0] for t in does], [fl[0]]

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    p = os.path.join(root, 'data', 'exercises.json')
    ex = json.load(open(p, encoding='utf-8')); apply(ex)
    json.dump(ex, open(p, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    for k, l in ((1, 'fa'), (2, 'it')):
        json.dump({i: {'does': [t[k] for t in d], 'feel': [f[k]]} for i, (d, f) in NOTES.items()}, open(os.path.join(root, 'tools', 'i18n', f'text_{l}_22.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(START), 'exercises with muscle sentences')
