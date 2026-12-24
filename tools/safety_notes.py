"""Short safety notes for exercises that are not hand-written yet, by family, riskiest first (Farid's idea 110).
Batch 1 (Dec 24): Olympic lifts, deadlifts, good mornings, barbell squats, barbell presses, strongman, behind the neck,
kettlebells overhead, upside down and neck work. Next: jumps, dips, upright rows, the rest.

Written from: American Family Physician "Weight Training" (aafp.org, 2003;67:371: learn from a trained person, spotters for the
big barbell lifts, clips, stop with pain), UC Santa Barbara Olympic lifting area manual (no spotting, clear area, know how to miss),
Healthline / ACE on the behind-the-neck press, Glaucoma Research Foundation (head-down positions raise eye pressure).
General and careful on purpose. Nothing here replaces a trainer.

FAMILIES: key -> [(English, Farsi, Italian), ...]. IDS: exercise id -> list of family keys.
Used by tools/build_data.py (through apply) and by: python3 tools/safety_notes.py  (updates data/exercises.json
and tools/i18n/text_<lang>_21.json; then run python3 tools/i18n/build.py)
"""
import json, os

FAMILIES = {
 'drop': [
  ('Learn this lift with a trainer first, using a stick or an empty bar.', 'اول این حرکت را با مربی یاد بگیرید، با چوب یا هالتر خالی.', 'Impara prima questo esercizio con un istruttore, con un bastone o il bilanciere vuoto.'),
  ('Do it only where the bar may be dropped, with a clear floor around you. Nobody should try to catch the bar for you.', 'فقط جایی انجامش دهید که انداختن هالتر مجاز است و دورتان خالی است. هیچ‌کس نباید سعی کند هالتر را برایتان بگیرد.', 'Fallo solo dove si può lasciar cadere il bilanciere, con spazio libero intorno. Nessuno deve provare ad afferrarlo per te.')],
 'pull': [
  ('Learn it with a light weight first, ideally with a trainer watching.', 'اول با وزنهٔ سبک یاد بگیرید، بهتر است مربی نگاهتان کند.', 'Impara prima con un peso leggero, meglio se con un istruttore che ti guarda.'),
  ('End the set if your back starts to round. Stop if you feel sharp back pain.', 'اگر کمرتان شروع به گرد شدن کرد، ست را تمام کنید. اگر درد تیز در کمر حس کردید، حرکت را قطع کنید.', 'Finisci la serie se la schiena inizia a curvarsi. Fermati se senti un dolore acuto alla schiena.')],
 'morning': [
  ('Start with a stick or an empty bar: this puts a lot of load on the lower back.', 'با چوب یا هالتر خالی شروع کنید: این حرکت فشار زیادی به پایین کمر می‌آورد.', 'Inizia con un bastone o il bilanciere vuoto: carica molto la parte bassa della schiena.'),
  ('Keep your back flat. Stop if it hurts or starts to round. Skip this one if your back is sore.', 'کمرتان را صاف نگه دارید. اگر درد گرفت یا گرد شد، قطع کنید. اگر کمرتان درد می‌کند، این حرکت را انجام ندهید.', 'Tieni la schiena piatta. Fermati se fa male o si curva. Salta questo esercizio se hai mal di schiena.')],
 'squat': [
  ('Use a squat rack with the safety arms just below your lowest point.', 'از رک اسکوات استفاده کنید و بازوهای ایمنی را کمی پایین‌تر از پایین‌ترین نقطهٔ حرکتتان بگذارید.', 'Usa un rack con i fermi di sicurezza appena sotto il tuo punto più basso.'),
  ('Learn it with an empty bar first. Stop if your knees or lower back hurt.', 'اول با هالتر خالی یاد بگیرید. اگر زانو یا پایین کمرتان درد گرفت، حرکت را قطع کنید.', 'Impara prima con il bilanciere vuoto. Fermati se fanno male le ginocchia o la parte bassa della schiena.')],
 'press': [
  ('Use safety arms or a spotter: a heavy bar can pin you.', 'از بازوهای ایمنی یا یک کمک استفاده کنید: هالتر سنگین می‌تواند رویتان گیر کند.', 'Usa i fermi di sicurezza o qualcuno che ti assiste: un bilanciere pesante può bloccarti sotto.'),
  ('Start light. Stop if your shoulders hurt.', 'سبک شروع کنید. اگر شانه‌هایتان درد گرفت، حرکت را قطع کنید.', 'Inizia leggero. Fermati se fanno male le spalle.')],
 'neckpress': [
  ('The bar comes down toward your neck. Never do this alone; a normal bench press is the safer choice.', 'هالتر به طرف گردنتان پایین می‌آید. هرگز تنها انجامش ندهید؛ پرس سینهٔ معمولی انتخاب امن‌تری است.', 'Il bilanciere scende verso il collo. Non farlo mai da solo; la panca normale è la scelta più sicura.'),
  ('Use safety arms set above neck height, a spotter and a light weight.', 'بازوهای ایمنی را بالاتر از ارتفاع گردن بگذارید، کمک داشته باشید و وزنهٔ سبک بردارید.', 'Usa i fermi di sicurezza più in alto del collo, qualcuno che ti assiste e un peso leggero.')],
 'bands': [
  ('Bands and chains are for people with a lot of experience. Check that they are fixed well before every set: a band that slips can hit you.', 'کش و زنجیر برای افراد باتجربه است. قبل از هر ست ببینید محکم وصل باشند: کشی که در برود می‌تواند به شما بخورد.', 'Elastici e catene sono per chi ha molta esperienza. Controlla che siano fissati bene prima di ogni serie: un elastico che scappa può colpirti.')],
 'load': [
  ('Learn it with a trainer and a light load first.', 'اول با مربی و بار سبک یاد بگیرید.', 'Impara prima con un istruttore e un carico leggero.'),
  ('Keep your feet clear of the load. Stop if your back hurts.', 'پاهایتان را از زیر بار دور نگه دارید. اگر کمرتان درد گرفت، حرکت را قطع کنید.', 'Tieni i piedi lontani dal carico. Fermati se fa male la schiena.')],
 'carry': [
  ('Start light, on a short, flat and clear path.', 'سبک شروع کنید، در مسیری کوتاه، صاف و خالی.', 'Inizia leggero, su un percorso corto, piano e libero.'),
  ('Put the weight down before your grip or your back gives up.', 'قبل از اینکه دست یا کمرتان کم بیاورد، وزنه را زمین بگذارید.', 'Appoggia il peso prima che cedano la presa o la schiena.')],
 'sled': [
  ('Use a flat, clear path and shoes that grip.', 'مسیر صاف و خالی انتخاب کنید و کفشی بپوشید که لیز نخورد.', 'Usa un percorso piano e libero e scarpe che non scivolano.'),
  ('Start light. Stop if your back or knees hurt.', 'سبک شروع کنید. اگر کمر یا زانوهایتان درد گرفت، حرکت را قطع کنید.', 'Inizia leggero. Fermati se fanno male la schiena o le ginocchia.')],
 'overhead': [
  ('Learn it with a trainer and a light weight first.', 'اول با مربی و وزنهٔ سبک یاد بگیرید.', 'Impara prima con un istruttore e un peso leggero.'),
  ('Keep the space around you clear. Stop if your shoulder pinches or your lower back arches a lot.', 'دورتان را خالی نگه دارید. اگر شانه‌تان تیر کشید یا کمرتان زیاد قوس گرفت، حرکت را قطع کنید.', 'Tieni libero lo spazio intorno. Fermati se la spalla pizzica o la schiena si inarca molto.')],
 'behind': [
  ('This puts a lot of stress on the shoulders. For most people the version in front of the head is the safer choice.', 'این حرکت فشار زیادی به شانه‌ها می‌آورد. برای بیشتر افراد، انجام آن از جلوی سر امن‌تر است.', 'Mette molto stress sulle spalle. Per la maggior parte delle persone la versione davanti alla testa è più sicura.'),
  ('Do not do it with sore or stiff shoulders, or after a shoulder injury.', 'اگر شانه‌تان درد می‌کند یا خشک است، یا قبلاً آسیب دیده، این حرکت را انجام ندهید.', 'Non farlo con spalle doloranti o rigide, o dopo un infortunio alla spalla.')],
 'upside': [
  ('Only when you can already hold a steady handstand against a wall. Keep the space clear and use a mat.', 'فقط وقتی انجامش دهید که بتوانید کنار دیوار محکم روی دست بایستید. دورتان را خالی کنید و از تشک استفاده کنید.', 'Solo se sai già tenere bene la verticale contro un muro. Tieni libero lo spazio e usa un tappetino.'),
  ('Glaucoma? Ask your doctor first: being upside down raises the pressure in the eyes.', 'آب‌سیاه (گلوکوم) دارید؟ اول از پزشکتان بپرسید: وارونه بودن فشار چشم را بالا می‌برد.', 'Glaucoma? Chiedi prima al medico: stare a testa in giù alza la pressione negli occhi.')],
 'neck': [
  ('The neck is easy to hurt. Let a trainer show you first, and use very little weight.', 'گردن راحت آسیب می‌بیند. اول بگذارید مربی نشانتان بدهد و وزنهٔ خیلی کم بردارید.', 'Il collo si fa male facilmente. Fatti mostrare prima da un istruttore e usa pochissimo peso.'),
  ('Move slowly. Stop at once if you feel pain, dizziness or tingling in the arms.', 'آهسته حرکت کنید. اگر درد، سرگیجه یا گزگز در دست‌ها حس کردید، فوراً قطع کنید.', 'Muoviti lentamente. Fermati subito se senti dolore, vertigini o formicolio alle braccia.')],
}

def _f(keys, ids):
    return {i: keys.split() for i in ids.split()}

IDS = {
 **_f('drop', '''Clean Clean_and_Jerk Clean_from_Blocks Hang_Clean Hang_Clean_-_Below_the_Knees Hang_Snatch Hang_Snatch_-_Below_Knees
   Heaving_Snatch_Balance Jerk_Balance Muscle_Snatch Overhead_Squat Power_Clean_from_Blocks Power_Jerk Power_Snatch Power_Snatch_from_Blocks
   Push_Press Rack_Delivery Snatch Snatch_Balance Snatch_from_Blocks Split_Clean Split_Jerk Split_Snatch Squat_Jerk'''),
 **_f('pull', '''Axle_Deadlift Clean_Deadlift Clean_Pull Clean_Shrug Deficit_Deadlift One-Arm_Side_Deadlift Rack_Pulls Rickshaw_Deadlift Car_Deadlift
   Romanian_Deadlift_from_Deficit Snatch_Deadlift Snatch_Shrug Stiff-Legged_Barbell_Deadlift Sumo_Deadlift Wide_Stance_Stiff_Legs'''),
 **_f('pull bands', '''Deadlift_with_Bands Deadlift_with_Chains Rack_Pull_with_Bands Reverse_Band_Deadlift Reverse_Band_Sumo_Deadlift
   Sumo_Deadlift_with_Bands Sumo_Deadlift_with_Chains'''),
 **_f('morning', 'Good_Morning Good_Morning_off_Pins Hanging_Bar_Good_Morning Seated_Good_Mornings Stiff_Leg_Barbell_Good_Morning'),
 **_f('squat', '''Barbell_Full_Squat Barbell_Side_Split_Squat Barbell_Squat_To_A_Bench Box_Squat Frankenstein_Squat Front_Barbell_Squat
   Front_Barbell_Squat_To_A_Bench Front_Squat_Clean_Grip Jerk_Dip_Squat Kneeling_Jump_Squat Kneeling_Squat Olympic_Squat One_Leg_Barbell_Squat
   Speed_Box_Squat Speed_Squats Wide_Stance_Barbell_Squat Zercher_Squats'''),
 **_f('squat bands', '''Box_Squat_with_Bands Box_Squat_with_Chains Reverse_Band_Box_Squat Reverse_Band_Power_Squat Squat_with_Bands Squat_with_Chains'''),
 **_f('press', 'Bench_Press_-_Powerlifting Board_Press Floor_Press Pin_Presses'),
 **_f('press bands', 'Bench_Press_with_Chains Floor_Press_with_Chains Reverse_Band_Bench_Press'),
 **_f('neckpress', 'Barbell_Guillotine_Bench_Press Neck_Press'),
 **_f('load', 'Atlas_Stones Atlas_Stone_Trainer Keg_Load Power_Stairs Sandbag_Load Tire_Flip'),
 **_f('carry', 'Conans_Wheel Rickshaw_Carry Yoke_Walk'),
 **_f('sled', 'Backward_Drag Bear_Crawl_Sled_Drags Forward_Drag_with_Press Sled_Drag_-_Harness Sled_Push'),
 **_f('overhead', '''Advanced_Kettlebell_Windmill Bent_Press Circus_Bell Double_Kettlebell_Snatch Double_Kettlebell_Windmill Kettlebell_Turkish_Get-Up_Lunge_style
   Kettlebell_Turkish_Get-Up_Squat_style Kettlebell_Windmill Log_Lift One-Arm_Kettlebell_Snatch One-Arm_Kettlebell_Split_Snatch
   One-Arm_Overhead_Kettlebell_Squats'''),
 **_f('behind', 'Push_Press_-_Behind_the_Neck Standing_Barbell_Press_Behind_Neck Wide-Grip_Pulldown_Behind_The_Neck'),
 **_f('upside', 'Handstand_Push-Ups'),
 **_f('neck', 'Lying_Face_Down_Plate_Neck_Resistance Lying_Face_Up_Plate_Neck_Resistance Seated_Head_Harness_Neck_Resistance'),
}
lines = lambda i, k: [t[k] for f in IDS[i] for t in FAMILIES[f]]

def apply(exercises):
    by = {x['id']: x for x in exercises}
    for i in IDS:
        if i not in by: raise SystemExit('safety_notes: unknown id ' + i)
        if by[i].get('curated'): raise SystemExit('safety_notes: already hand-written: ' + i)
        by[i]['safety'] = lines(i, 0)

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    p = os.path.join(root, 'data', 'exercises.json')
    ex = json.load(open(p, encoding='utf-8')); apply(ex)
    json.dump(ex, open(p, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    for k, l in ((1, 'fa'), (2, 'it')):
        json.dump({i: {'safety': lines(i, k)} for i in sorted(IDS)}, open(os.path.join(root, 'tools', 'i18n', f'text_{l}_21.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(IDS), 'exercises with a safety note from a family')
