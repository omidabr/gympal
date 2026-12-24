"""Short safety notes for exercises that are not hand-written yet, by family, riskiest first (Farid's idea 110).
Batch 1 (Dec 24): Olympic lifts, deadlifts, good mornings, barbell squats, barbell presses, strongman, behind the neck,
kettlebells overhead, upside down and neck work.
Batch 2 (Dec 24): jumps, throws and slams, dips and muscle-ups, upright rows, kettlebell swings and cleans,
bars over the face, decline benches, the last barbell lifts. Next: sit-ups with weight or a twist, Smith machine, pulls and rows, the rest.

Written from: American Family Physician "Weight Training" (aafp.org, 2003;67:371: learn from a trained person, spotters for the
big barbell lifts, clips, stop with pain), UC Santa Barbara Olympic lifting area manual (no spotting, clear area, know how to miss),
Healthline / ACE on the behind-the-neck press, Glaucoma Research Foundation (head-down positions raise eye pressure).
Batch 2: Human Kinetics "Fundamentals of plyometric training" (soft ground, stable shoes, soft landing, not with bone or joint problems),
HSS beginner plyometrics (quiet landing, 8 to 12 inch box for depth drops), Mayo Clinic osteoporosis page (no jumping), ACE (kettlebell
swing: hinge first, straight back; medicine balls: light ball, room for the rebound), PMC9603242 on dips (deep shoulder position,
bar before rings), Schoenfeld et al. on the upright row (elbows just below shoulder height), Healthline on muscle-ups, skull crushers
and decline bench. No source, so held back (HELD): plyo push-ups, rope climbing, sledgehammer, barbell lunges, hand-on-head neck work.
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
 'jump': [
  ('Land softly and quietly, with bent knees in line with your feet. Use ground with some give, not concrete, and stable shoes.', 'نرم و بی‌صدا فرود بیایید، با زانوهای خم و هم‌راستا با پاها. روی زمین کمی نرم تمرین کنید، نه بتن، و کفش محکم بپوشید.', 'Atterra morbido e senza rumore, con le ginocchia piegate e in linea con i piedi. Usa un suolo un po’ morbido, non il cemento, e scarpe stabili.'),
  ('Joint problems or weak bones (osteoporosis)? Choose an exercise without jumps.', 'مشکل مفصل یا پوکی استخوان دارید؟ حرکتی بدون پرش انتخاب کنید.', 'Problemi alle articolazioni o ossa fragili (osteoporosi)? Scegli un esercizio senza salti.')],
 'box': [
  ('Use a low box first, one that cannot slide or tip over.', 'اول از جعبهٔ کوتاه استفاده کنید، جعبه‌ای که سر نخورد و نیفتد.', 'Usa prima un box basso, che non possa scivolare o ribaltarsi.')],
 'depth': [
  ('Only when normal jumps feel easy. Start from a box of 20 to 30 cm that cannot slide or tip over.', 'فقط وقتی پرش‌های معمولی برایتان آسان است. با جعبه‌ای ۲۰ تا ۳۰ سانتی شروع کنید که سر نخورد و نیفتد.', 'Solo quando i salti normali ti sembrano facili. Parti da un box di 20-30 cm che non possa scivolare o ribaltarsi.')],
 'jumpload': [
  ('Learn the jump without weight first, then add very little.', 'اول پرش را بدون وزنه یاد بگیرید، بعد وزنهٔ خیلی کمی اضافه کنید.', 'Impara prima il salto senza peso, poi aggiungine pochissimo.')],
 'plyopush': [
  ('Only when normal push-ups are easy for you. Land with soft, slightly bent elbows.', 'فقط وقتی شنای معمولی برایتان آسان است. با آرنج‌های نرم و کمی خم فرود بیایید.', 'Solo quando i piegamenti normali ti sembrano facili. Atterra con i gomiti morbidi e un po’ piegati.'),
  ('Stop if your wrists, elbows or shoulders hurt.', 'اگر مچ، آرنج یا شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Fermati se fanno male polsi, gomiti o spalle.')],
 'throw': [
  ('Start with a light ball. Leave plenty of room and check that nobody is in the way: the ball can bounce back.', 'با توپ سبک شروع کنید. جای کافی بگذارید و ببینید کسی سر راه نباشد: توپ ممکن است برگردد.', 'Inizia con una palla leggera. Lascia molto spazio e controlla che non ci sia nessuno davanti: la palla può rimbalzare indietro.'),
  ('Stop the set when your throws get slow or messy, or if your back or shoulders hurt.', 'وقتی پرتاب‌ها کند یا نامرتب شد، یا کمر یا شانه‌تان درد گرفت، ست را تمام کنید.', 'Finisci la serie quando i lanci diventano lenti o imprecisi, o se fanno male schiena o spalle.')],
 'throwup': [
  ('Use a light ball: it can come down on your face. Keep your eyes on it and your hands ready.', 'توپ سبک بردارید: ممکن است روی صورتتان بیفتد. چشمتان به توپ باشد و دست‌هایتان آماده.', 'Usa una palla leggera: può caderti sul viso. Tieni gli occhi sulla palla e le mani pronte.')],
 'slam': [
  ('Best with a slam ball that does not bounce. A ball that bounces can come up into your face.', 'بهتر است از توپ اسلم استفاده کنید که برنمی‌گردد. توپی که بالا می‌پرد ممکن است به صورتتان بخورد.', 'Meglio una slam ball, che non rimbalza. Una palla che rimbalza può arrivarti in faccia.'),
  ('Bend from the hips with a flat back. Stop if your back or shoulders hurt.', 'از لگن خم شوید و کمرتان را صاف نگه دارید. اگر کمر یا شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Piegati dalle anche con la schiena piatta. Fermati se fanno male schiena o spalle.')],
 'hammer': [
  ('Check that the hammer head is tight and nobody is near you. Hold on firmly: the hammer jumps back from the tire.', 'ببینید سر پتک محکم باشد و کسی نزدیکتان نباشد. محکم نگهش دارید: پتک از روی لاستیک برمی‌گردد.', 'Controlla che la testa della mazza sia ben fissata e che non ci sia nessuno vicino. Tienila forte: rimbalza sullo pneumatico.'),
  ('Start with a light hammer. Stop if your back or shoulders hurt.', 'با پتک سبک شروع کنید. اگر کمر یا شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Inizia con una mazza leggera. Fermati se fanno male schiena o spalle.')],
 'dip': [
  ('Deep dips put a lot of stress on the front of the shoulder. Go only as low as feels comfortable.', 'دیپ عمیق فشار زیادی به جلوی شانه می‌آورد. فقط تا جایی پایین بروید که راحت هستید.', 'I dip profondi mettono molto stress sulla parte davanti della spalla. Scendi solo finché ti senti a tuo agio.'),
  ('Too hard? Use the assisted or the seated dip machine first.', 'خیلی سخت است؟ اول از دستگاه دیپ کمکی یا نشسته استفاده کنید.', 'Troppo difficile? Usa prima la macchina per dip assistita o quella da seduti.')],
 'rings': [
  ('Rings move under you. Learn normal bar dips first, and stop before you get tired and shaky.', 'حلقه‌ها زیر دستتان تکان می‌خورند. اول دیپ معمولی روی میله را یاد بگیرید و قبل از اینکه خسته و لرزان شوید، تمام کنید.', 'Gli anelli si muovono. Impara prima i dip normali alle parallele e fermati prima di essere stanco e instabile.')],
 'benchdip': [
  ('This position strains the front of the shoulder, and extra weight adds to it. For most people a dip machine or triceps pushdowns are the safer choice.', 'این حالت به جلوی شانه فشار می‌آورد و وزنهٔ اضافه بیشترش می‌کند. برای بیشتر افراد، دستگاه دیپ یا پشت‌بازو با کابل امن‌تر است.', 'Questa posizione carica la parte davanti della spalla, e il peso in più aumenta lo sforzo. Per la maggior parte delle persone la macchina per dip o i pushdown per i tricipiti sono più sicuri.'),
  ('Do not go lower than a 90° elbow bend. Stop if your shoulders hurt.', 'پایین‌تر از زاویهٔ ۹۰ درجهٔ آرنج نروید. اگر شانه‌هایتان درد گرفت، حرکت را قطع کنید.', 'Non scendere oltre i 90° di piega dei gomiti. Fermati se fanno male le spalle.')],
 'muscleup': [
  ('Hard on the shoulders and wrists. First be able to do about 10 pull-ups and 10 dips, and learn it with a trainer.', 'به شانه و مچ فشار زیادی می‌آورد. اول باید بتوانید حدود ۱۰ بارفیکس و ۱۰ دیپ بزنید؛ با مربی یاد بگیرید.', 'Impegna molto spalle e polsi. Prima devi riuscire a fare circa 10 trazioni e 10 dip; imparalo con un istruttore.'),
  ('Skip it if you have shoulder or wrist problems.', 'اگر مشکل شانه یا مچ دارید، این حرکت را انجام ندهید.', 'Saltalo se hai problemi alle spalle o ai polsi.')],
 'climb': [
  ('Check that the rope is fixed well and put a mat under it.', 'ببینید طناب محکم وصل باشد و زیرش تشک بگذارید.', 'Controlla che la corda sia fissata bene e metti un tappeto sotto.'),
  ('Go only as high as you can come down slowly. Never slide down or let go.', 'فقط تا جایی بالا بروید که بتوانید آهسته پایین بیایید. هرگز سر نخورید و طناب را رها نکنید.', 'Sali solo fin dove riesci a scendere piano. Non scivolare giù e non lasciare la presa.')],
 'upright': [
  ('Stop with your elbows just below shoulder height. Higher can pinch the shoulder.', 'وقتی آرنج‌ها کمی پایین‌تر از شانه رسید، بایستید. بالاتر رفتن می‌تواند به شانه فشار بیاورد.', 'Fermati con i gomiti appena sotto l’altezza delle spalle. Più in alto la spalla può pizzicare.'),
  ('Use a light weight. If your shoulder hurts, skip this one.', 'وزنهٔ سبک بردارید. اگر شانه‌تان درد می‌گیرد، این حرکت را انجام ندهید.', 'Usa un peso leggero. Se ti fa male la spalla, salta questo esercizio.')],
 'swing': [
  ('Learn to bend from the hips with a straight back first. The power comes from the hips, not the arms or the back.', 'اول یاد بگیرید با کمر صاف از لگن خم شوید. نیرو از لگن می‌آید، نه از دست‌ها یا کمر.', 'Impara prima a piegarti dalle anche con la schiena dritta. La forza viene dalle anche, non dalle braccia o dalla schiena.'),
  ('Hold on firmly and make sure nobody is in front of or behind you.', 'محکم نگهش دارید و مطمئن شوید کسی جلو یا پشت سرتان نیست.', 'Tieni forte la presa e controlla che non ci sia nessuno davanti o dietro di te.')],
 'bell': [
  ('Learn it with a light weight first, ideally with a trainer: the weight can hit your forearm or shoulder.', 'اول با وزنهٔ سبک یاد بگیرید، بهتر است با مربی: وزنه ممکن است به ساعد یا شانه‌تان بخورد.', 'Impara prima con un peso leggero, meglio con un istruttore: il peso può colpirti l’avambraccio o la spalla.'),
  ('Keep the space around you clear. Stop if your wrist, shoulder or back hurts.', 'دورتان را خالی نگه دارید. اگر مچ، شانه یا کمرتان درد گرفت، حرکت را قطع کنید.', 'Tieni libero lo spazio intorno. Fermati se fanno male polso, spalla o schiena.')],
 'lunge': [
  ('Learn it without weight first, then with an empty bar. A bar on your back makes it harder to keep your balance.', 'اول بدون وزنه یاد بگیرید، بعد با هالتر خالی. هالتر روی پشت، حفظ تعادل را سخت‌تر می‌کند.', 'Impara prima senza peso, poi con il bilanciere vuoto. Il bilanciere sulla schiena rende più difficile restare in equilibrio.'),
  ('Keep the floor around you clear. Stop if your knee hurts.', 'زمین دورتان را خالی نگه دارید. اگر زانویتان درد گرفت، حرکت را قطع کنید.', 'Tieni libero il pavimento intorno. Fermati se fa male il ginocchio.')],
 'overface': [
  ('The weight moves over your face or neck. Start light, lower it slowly, and ask someone to spot you when you go heavier.', 'وزنه از بالای صورت یا گردنتان می‌گذرد. سبک شروع کنید، آهسته پایین بیاورید و برای وزنهٔ سنگین‌تر از کسی کمک بگیرید.', 'Il peso passa sopra il viso o il collo. Inizia leggero, abbassalo piano e fatti assistere quando aumenti il peso.'),
  ('Stop if you feel sharp pain in your elbows or shoulders.', 'اگر در آرنج یا شانه درد تیز حس کردید، حرکت را قطع کنید.', 'Fermati se senti un dolore acuto ai gomiti o alle spalle.')],
 'decline': [
  ('Lock your feet in first. Start lighter than on a flat bench and have a spotter.', 'اول پاهایتان را محکم قفل کنید. سبک‌تر از نیمکت صاف شروع کنید و کمک داشته باشید.', 'Blocca prima i piedi. Inizia più leggero che sulla panca piana e fatti assistere.'),
  ('Glaucoma? Ask your doctor first: lying head down raises the pressure in the eyes.', 'آب‌سیاه (گلوکوم) دارید؟ اول از پزشکتان بپرسید: دراز کشیدن با سر رو به پایین فشار چشم را بالا می‌برد.', 'Glaucoma? Chiedi prima al medico: stare sdraiati a testa in giù alza la pressione negli occhi.')],
 'neckhold': [
  ('Push gently and keep breathing. Stop at once if you feel pain, dizziness or tingling in the arms.', 'آرام فشار دهید و نفس بکشید. اگر درد، سرگیجه یا گزگز در دست‌ها حس کردید، فوراً قطع کنید.', 'Spingi piano e continua a respirare. Fermati subito se senti dolore, vertigini o formicolio alle braccia.')],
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
 # Batch 2
 **_f('jump', '''Alternate_Leg_Diagonal_Bound Double_Leg_Butt_Kick Fast_Skipping Freehand_Jump_Squat Frog_Hops Front_Cone_Hops_or_hurdle_hops Hurdle_Hops
   Knee_Tuck_Jump Lateral_Bound Lateral_Cone_Hops Rocket_Jump Scissors_Jump Side_Hop-Sprint Side_Standing_Long_Jump Single-Leg_Hop_Progression
   Single-Leg_Lateral_Hop Single-Leg_Stride_Jump Single_Leg_Butt_Kick Split_Jump Standing_Long_Jump Star_Jump Stride_Jump_Crossover'''),
 **_f('box jump', '''Bench_Jump Bench_Sprint Box_Jump_Multiple_Response Box_Skip Front_Box_Jump Lateral_Box_Jump Quick_Leap Side_to_Side_Box_Shuffle
   Single_Leg_Push-off'''),
 **_f('depth jump', 'Depth_Jump_Leap Linear_Depth_Jump'),
 **_f('jumpload jump', 'Lunge_Sprint Dumbbell_Seated_Box_Jump Weighted_Jump_Squat'),
 **_f('throw', '''Backward_Medicine_Ball_Throw Catch_and_Overhead_Throw Chest_Push_from_3_point_stance Chest_Push_multiple_response
   Chest_Push_single_response Chest_Push_with_Run_Release Medicine_Ball_Chest_Pass Medicine_Ball_Scoop_Throw Return_Push_from_Stance
   Standing_Two-Arm_Overhead_Throw Supine_One-Arm_Overhead_Throw Supine_Two-Arm_Overhead_Throw'''),
 **_f('throwup', 'Supine_Chest_Throw'),
 **_f('slam', 'One-Arm_Medicine_Ball_Slam Overhead_Slam'),
 **_f('dip', 'Dips_-_Chest_Version Parallel_Bar_Dip'),
 **_f('rings dip', 'Ring_Dips'),
 **_f('benchdip', 'Weighted_Bench_Dip'),
 **_f('muscleup', 'Kipping_Muscle_Up Muscle_Up'),
 **_f('upright', '''Dumbbell_One-Arm_Upright_Row Kettlebell_Sumo_High_Pull Smith_Machine_One-Arm_Upright_Row Smith_Machine_Upright_Row
   Standing_Dumbbell_Upright_Row Upright_Barbell_Row Upright_Cable_Row Upright_Row_-_With_Bands'''),
 **_f('swing', 'Kettlebell_Pirate_Ships One-Arm_Kettlebell_Swings Vertical_Swing'),
 **_f('bell', '''Alternating_Hang_Clean Bottoms-Up_Clean_From_The_Hang_Position Double_Kettlebell_Alternating_Hang_Clean Double_Kettlebell_Jerk
   Double_Kettlebell_Push_Press Dumbbell_Clean Kettlebell_Dead_Clean Kettlebell_Hang_Clean Kettlebell_Thruster One-Arm_Kettlebell_Clean
   One-Arm_Kettlebell_Clean_and_Jerk One-Arm_Kettlebell_Jerk One-Arm_Kettlebell_Push_Press One-Arm_Kettlebell_Split_Jerk
   One-Arm_Open_Palm_Kettlebell_Clean Open_Palm_Kettlebell_Clean Two-Arm_Kettlebell_Clean Two-Arm_Kettlebell_Jerk'''),
 **_f('overface', '''Bent-Arm_Barbell_Pullover Front_Raise_And_Pullover JM_Press Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head
   Lying_Close-Grip_Barbell_Triceps_Press_To_Chin Lying_Triceps_Press Straight-Arm_Dumbbell_Pullover Tate_Press'''),
 **_f('decline', 'Decline_Barbell_Bench_Press Decline_Dumbbell_Bench_Press Decline_Dumbbell_Flyes Decline_Smith_Press Press_Sit-Up Smith_Machine_Decline_Press Wide-Grip_Decline_Barbell_Bench_Press'),
 **_f('decline overface', '''Decline_Close-Grip_Bench_To_Skull_Crusher Decline_Dumbbell_Triceps_Extension Decline_EZ_Bar_Triceps_Extension
   Wide-Grip_Decline_Barbell_Pullover'''),
 **_f('drop', 'Clean_and_Press Power_Clean'),
 **_f('pull', 'Barbell_Hack_Squat Jefferson_Squats Smith_Machine_Hang_Power_Clean Smith_Machine_Stiff-Legged_Deadlift Snatch_Pull'),
 **_f('squat', 'Narrow_Stance_Squats Squat_with_Plate_Movers'),
 **_f('press', 'Barbell_Shoulder_Press Close-Grip_EZ-Bar_Press Reverse_Triceps_Bench_Press Seated_Barbell_Military_Press Wide-Grip_Barbell_Bench_Press'),
 **_f('sled', 'Prowler_Sprint'),
 **_f('behind', 'Bradford_Rocky_Presses Rocky_Pull-Ups_Pulldowns Standing_Bradford_Press Wide-Grip_Rear_Pull-Up'),
}
# Written, but no source found: not in the app until a trainer has read them (Omid, Dec 24). Then move the lines to IDS.
HELD = {
 **_f('plyopush', 'Drop_Push Incline_Push-Up_Depth_Jump Plyo_Kettlebell_Pushups Plyo_Push-up'),
 **_f('climb', 'London_Bridges Rope_Climb'),
 **_f('hammer', 'Sledgehammer_Swings'),
 **_f('lunge', 'Barbell_Lunge Barbell_Step_Ups Barbell_Walking_Lunge Elevated_Back_Lunge'),
 **_f('neckhold', 'Isometric_Neck_Exercise_-_Front_And_Back Isometric_Neck_Exercise_-_Sides'),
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
