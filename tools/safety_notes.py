"""Short safety notes for exercises that are not hand-written yet, by family, riskiest first (Farid's idea 110).
Batch 1 (Dec 24): Olympic lifts, deadlifts, good mornings, barbell squats, barbell presses, strongman, behind the neck,
kettlebells overhead, upside down and neck work.
Batch 2 (Dec 24): jumps, throws and slams, dips and muscle-ups, upright rows, kettlebell swings and cleans,
bars over the face, decline benches, the last barbell lifts.
Batch 3 (Dec 24): all the rest, except the 12 in NO_SOURCE.

Written from: American Family Physician "Weight Training" (aafp.org, 2003;67:371: learn from a trained person, spotters for the
big barbell lifts, clips, stop with pain), UC Santa Barbara Olympic lifting area manual (no spotting, clear area, know how to miss),
Healthline / ACE on the behind-the-neck press, Glaucoma Research Foundation (head-down positions raise eye pressure).
Batch 2: Human Kinetics "Fundamentals of plyometric training" (soft ground, stable shoes, soft landing, not with bone or joint problems),
HSS beginner plyometrics (quiet landing, 8 to 12 inch box for depth drops), Mayo Clinic osteoporosis page (no jumping), ACE (kettlebell
swing: hinge first, straight back; medicine balls: light ball, room for the rebound), PMC9603242 on dips (deep shoulder position,
bar before rings), Schoenfeld et al. on the upright row (elbows just below shoulder height), Healthline on muscle-ups, skull crushers
and decline bench. No source, so held back (HELD): plyo push-ups, rope climbing, sledgehammer, barbell lunges, hand-on-head neck work.
Batch 3: Mayo Clinic (stretching, osteoporosis: no bending or twisting at the waist, biceps curl, leg press, calf raise, push-up, weight training do's
and don'ts), Harvard Health (safe stretches, sit-ups and the back, foam roller), Cleveland Clinic (foam rolling, pull-ups, TRX, wrist exercises, stair climber),
Sharecare (no foam roller on neck and lower back), Cambridge University Hospitals (neck), AAFP (as above), ACE (shoulder press, chest fly), Human Kinetics
(dumbbell press spotting), UMass Memorial Health (raises to shoulder height), Healthline (rows, overhead triceps, single-leg squat, back extension, hip thrust,
battle ropes), TheraBand (bands), Basic-Fit (Smith machine, machines), WebMD (shrugs), NSCA (leg extension), Physiopedia (Nordic curl), West Bend (balls),
AAOS OrthoInfo (cycling, running, skating).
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

 # Batch 3
 'stretch': [
  ('Warm up for a few minutes first. Hold still, without bouncing, and keep breathing.', 'اول چند دقیقه بدنتان را گرم کنید. ثابت بمانید، بالا و پایین نپرید و نفس بکشید.', 'Prima scaldati per qualche minuto. Resta fermo, senza molleggiare, e continua a respirare.'),
  ('You should feel a gentle pull, not pain. If it hurts, ease off.', 'باید کشش ملایم حس کنید، نه درد. اگر درد گرفت، کمی رها کنید.', 'Devi sentire una leggera tensione, non dolore. Se fa male, allenta.')],
 'partner': [
  ('Tell your partner to stop as soon as it hurts.', 'به همراهتان بگویید به محض اینکه درد گرفت، دست نگه دارد.', 'Di’ al tuo compagno di fermarsi appena fa male.')],
 'loose': [
  ('Move slowly and smoothly. Stop if it hurts.', 'آهسته و نرم حرکت کنید. اگر درد گرفت، حرکت را قطع کنید.', 'Muoviti lentamente e in modo fluido. Fermati se fa male.')],
 'neckstretch': [
  ('Move slowly and gently, and do not pull hard on your head. Stop if it hurts or you feel dizzy.', 'آهسته و ملایم حرکت کنید و سرتان را محکم نکشید. اگر درد گرفت یا سرگیجه داشتید، قطع کنید.', 'Muoviti piano e con delicatezza, senza tirare forte la testa. Fermati se fa male o ti gira la testa.')],
 'bones': [
  ('Weak bones (osteoporosis)? Skip this one: bending forward or twisting at the waist can be risky.', 'پوکی استخوان دارید؟ این حرکت را انجام ندهید: خم شدن به جلو یا چرخاندن کمر می‌تواند خطرناک باشد.', 'Ossa fragili (osteoporosi)? Salta questo esercizio: piegarsi in avanti o ruotare il busto può essere rischioso.')],
 'roll': [
  ('Roll slowly over the muscle, not over bones or joints. Start with little pressure, one to two minutes per muscle.', 'آهسته روی عضله غلت بزنید، نه روی استخوان یا مفصل. با فشار کم شروع کنید، برای هر عضله یک تا دو دقیقه.', 'Rotola piano sul muscolo, non su ossa o articolazioni. Inizia con poca pressione, da uno a due minuti per muscolo.'),
  ('Broken bone, torn muscle, or pregnant? Ask your doctor first.', 'شکستگی استخوان یا پارگی عضله دارید، یا باردار هستید؟ اول از پزشکتان بپرسید.', 'Osso rotto, muscolo strappato o gravidanza? Chiedi prima al medico.')],
 'norollspot': [
  ('Rolling on the neck or the lower back is usually not advised. Ask a physiotherapist before you try this one.', 'غلت زدن روی گردن یا پایین کمر معمولاً توصیه نمی‌شود. قبل از انجام این حرکت از فیزیوتراپیست بپرسید.', 'Rotolare sul collo o sulla parte bassa della schiena di solito non è consigliato. Chiedi a un fisioterapista prima di provare.')],
 'situp': [
  ('Sit-ups are hard on the lower back. If your back hurts, do a plank instead.', 'درازنشست به پایین کمر فشار می‌آورد. اگر کمرتان درد می‌گیرد، به جایش پلانک بزنید.', 'I sit-up affaticano la parte bassa della schiena. Se ti fa male, fai invece il plank.')],
 'crunch': [
  ('Move slowly, without jerking. Stop if your back or neck hurts; a plank is gentler on the back.', 'آهسته و بدون تکان ناگهانی حرکت کنید. اگر کمر یا گردنتان درد گرفت، قطع کنید؛ پلانک برای کمر ملایم‌تر است.', 'Muoviti lentamente, senza strappi. Fermati se fanno male schiena o collo; il plank è più delicato per la schiena.')],
 'slowcore': [
  ('Move slowly, without swinging. Stop if your lower back hurts.', 'آهسته و بدون تاب خوردن حرکت کنید. اگر پایین کمرتان درد گرفت، قطع کنید.', 'Muoviti lentamente, senza slancio. Fermati se fa male la parte bassa della schiena.')],
 'twist': [
  ('Start light and move slowly, without swinging. Stop if your back hurts.', 'سبک شروع کنید و آهسته و بدون تاب دادن حرکت کنید. اگر کمرتان درد گرفت، قطع کنید.', 'Inizia leggero e muoviti lentamente, senza slancio. Fermati se fa male la schiena.')],
 'rollout': [
  ('Start with small movements. Go only as far as you can without your lower back sagging.', 'با حرکت‌های کوتاه شروع کنید. فقط تا جایی بروید که پایین کمرتان گود نشود.', 'Inizia con movimenti piccoli. Vai solo fin dove la parte bassa della schiena non cede.'),
  ('Stop if your back or shoulders hurt.', 'اگر کمر یا شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Fermati se fanno male schiena o spalle.')],
 'eyes': [
  ('Glaucoma? Ask your doctor first: having your head low raises the pressure in the eyes.', 'آب‌سیاه (گلوکوم) دارید؟ اول از پزشکتان بپرسید: پایین بودن سر فشار چشم را بالا می‌برد.', 'Glaucoma? Chiedi prima al medico: tenere la testa in basso alza la pressione negli occhi.')],
 'curl': [
  ('Do not swing the weight or arch your back. Keep your wrists straight.', 'وزنه را تاب ندهید و کمرتان را قوس ندهید. مچ‌ها را صاف نگه دارید.', 'Non dare slancio al peso e non inarcare la schiena. Tieni i polsi dritti.'),
  ('Start light. Stop if your elbow or wrist hurts.', 'سبک شروع کنید. اگر آرنج یا مچتان درد گرفت، حرکت را قطع کنید.', 'Inizia leggero. Fermati se fa male il gomito o il polso.')],
 'wrist': [
  ('Use a very light weight and move slowly. Stop if your wrist hurts.', 'وزنهٔ خیلی سبک بردارید و آهسته حرکت کنید. اگر مچتان درد گرفت، قطع کنید.', 'Usa un peso molto leggero e muoviti lentamente. Fermati se fa male il polso.')],
 'carpal': [
  ('Carpal tunnel syndrome? Skip this one: it presses on the nerve in the wrist.', 'سندرم تونل کارپال دارید؟ این حرکت را انجام ندهید: به عصب مچ فشار می‌آورد.', 'Sindrome del tunnel carpale? Salta questo esercizio: comprime il nervo del polso.')],
 'raise': [
  ('Do not swing the weight, and do not go above shoulder height.', 'وزنه را تاب ندهید و از ارتفاع شانه بالاتر نروید.', 'Non dare slancio al peso e non superare l’altezza delle spalle.'),
  ('Start light. Stop if your shoulder hurts.', 'سبک شروع کنید. اگر شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Inizia leggero. Fermati se fa male la spalla.')],
 'raiseover': [
  ('Use a light weight and do not swing it. The usual advice is to stop at shoulder height; go higher only if your shoulder feels fine.', 'وزنهٔ سبک بردارید و تابش ندهید. توصیهٔ معمول این است که در ارتفاع شانه بایستید؛ فقط اگر شانه‌تان راحت است بالاتر بروید.', 'Usa un peso leggero e non dargli slancio. Di solito si consiglia di fermarsi all’altezza delle spalle; vai più in alto solo se la spalla sta bene.')],
 'light': [
  ('Start light and move slowly, without swinging. Stop if it hurts.', 'سبک شروع کنید و آهسته و بدون تاب دادن حرکت کنید. اگر درد گرفت، قطع کنید.', 'Inizia leggero e muoviti lentamente, senza slancio. Fermati se fa male.')],
 'opress': [
  ('Keep your belly tight and do not arch your back. If you have to lean back, the weight is too heavy.', 'شکمتان را سفت نگه دارید و کمرتان را قوس ندهید. اگر مجبورید به عقب خم شوید، وزنه سنگین است.', 'Tieni la pancia contratta e non inarcare la schiena. Se devi piegarti indietro, il peso è troppo.'),
  ('Lower the weight slowly. Stop if your shoulder hurts.', 'وزنه را آهسته پایین بیاورید. اگر شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Abbassa il peso lentamente. Fermati se fa male la spalla.')],
 'dbench': [
  ('With heavy weights, ask someone to hand them to you and to take them back at the end.', 'برای وزنه‌های سنگین از کسی بخواهید آن‌ها را به دستتان بدهد و در پایان بگیرد.', 'Con pesi pesanti, chiedi a qualcuno di passarteli e di riprenderli alla fine.'),
  ('Lower them slowly. Stop if your shoulders hurt.', 'وزنه‌ها را آهسته پایین بیاورید. اگر شانه‌هایتان درد گرفت، حرکت را قطع کنید.', 'Abbassali lentamente. Fermati se fanno male le spalle.')],
 'fly': [
  ('Keep your elbows slightly bent and do not let your hands go lower than your chest.', 'آرنج‌ها را کمی خم نگه دارید و نگذارید دست‌ها از سینه پایین‌تر بروند.', 'Tieni i gomiti un po’ piegati e non far scendere le mani sotto il petto.'),
  ('Start light. Stop if your shoulders hurt.', 'سبک شروع کنید. اگر شانه‌هایتان درد گرفت، حرکت را قطع کنید.', 'Inizia leggero. Fermati se fanno male le spalle.')],
 'smith': [
  ('Set both safety stops to the same height, just below your lowest point.', 'هر دو ضامن ایمنی را هم‌ارتفاع بگذارید، کمی پایین‌تر از پایین‌ترین نقطهٔ حرکتتان.', 'Metti i due fermi di sicurezza alla stessa altezza, appena sotto il tuo punto più basso.'),
  ('Start light. Check that the bar is locked in its hooks before you let go.', 'سبک شروع کنید. قبل از رها کردن میله ببینید در قلاب‌ها قفل شده باشد.', 'Inizia leggero. Controlla che la barra sia agganciata prima di lasciarla.')],
 'machine': [
  ('Set the seat and pads first, and check that every pin is fully in.', 'اول صندلی و پدها را تنظیم کنید و ببینید همهٔ پین‌ها کامل جا رفته باشند.', 'Regola prima sedile e cuscinetti e controlla che ogni perno sia ben inserito.'),
  ('Start light and move slowly. Stop if it hurts.', 'سبک شروع کنید و آهسته حرکت کنید. اگر درد گرفت، قطع کنید.', 'Inizia leggero e muoviti lentamente. Fermati se fa male.')],
 'row': [
  ('Keep your back straight and your knees slightly bent. Start light.', 'کمرتان را صاف و زانوها را کمی خم نگه دارید. سبک شروع کنید.', 'Tieni la schiena dritta e le ginocchia un po’ piegate. Inizia leggero.'),
  ('Back pain, or your back does not stay straight? Do a row with your chest on a bench instead.', 'کمردرد دارید یا کمرتان صاف نمی‌ماند؟ به جایش زیربغل با سینهٔ تکیه‌داده به نیمکت بزنید.', 'Mal di schiena, o la schiena non resta dritta? Fai invece un rematore con il petto appoggiato a una panca.')],
 'band': [
  ('Check the band for tears before you start. If you fix it to something, make sure that cannot move.', 'قبل از شروع ببینید کش پارگی نداشته باشد. اگر به چیزی وصلش می‌کنید، مطمئن شوید آن چیز تکان نمی‌خورد.', 'Controlla che l’elastico non sia rovinato. Se lo fissi a qualcosa, assicurati che non possa muoversi.'),
  ('Do not stretch it to more than 3 times its length, and keep it from snapping toward your face.', 'بیشتر از ۳ برابر طولش نکشید و مراقب باشید به طرف صورتتان در نرود.', 'Non allungarlo oltre 3 volte la sua lunghezza e fai attenzione che non scatti verso il viso.')],
 'suspend': [
  ('Check before every use that the straps are fixed to something secure.', 'قبل از هر بار استفاده ببینید بندها به جای محکمی وصل باشند.', 'Prima di ogni uso controlla che le cinghie siano fissate a un punto sicuro.'),
  ('Move slowly and do not let your hips sag.', 'آهسته حرکت کنید و نگذارید لگنتان پایین بیفتد.', 'Muoviti lentamente e non lasciar cadere il bacino.')],
 'ball': [
  ('Use the ball on a clean, smooth floor and do not bounce: it is easy to fall. New to it? Put the ball against a wall.', 'توپ را روی زمین تمیز و صاف بگذارید و بالا و پایین نپرید: راحت می‌شود افتاد. تازه‌کار هستید؟ توپ را به دیوار تکیه دهید.', 'Usa la palla su un pavimento pulito e liscio e non molleggiare: è facile cadere. Sei alle prime armi? Appoggia la palla a un muro.')],
 'push': [
  ('Keep your back straight: do not let it sag or arch. Move slowly.', 'کمرتان را صاف نگه دارید: نه گود شود و نه قوس بگیرد. آهسته حرکت کنید.', 'Tieni la schiena dritta: non deve cedere né inarcarsi. Muoviti lentamente.'),
  ('Too hard? Do it on your knees or against a wall. Stop if it hurts.', 'سخت است؟ روی زانو یا رو به دیوار انجامش دهید. اگر درد گرفت، قطع کنید.', 'Troppo difficile? Fallo sulle ginocchia o contro un muro. Fermati se fa male.')],
 'pullup': [
  ('Do not swing. Move slowly and keep your shoulder blades pulled down.', 'تاب نخورید. آهسته حرکت کنید و کتف‌ها را پایین نگه دارید.', 'Non dondolare. Muoviti lentamente e tieni le scapole abbassate.'),
  ('Not strong enough yet? Start with rows and lat pulldowns. Stop if your shoulder pinches.', 'هنوز قدرتش را ندارید؟ با حرکت‌های زیربغل و لت شروع کنید. اگر شانه‌تان تیر کشید، قطع کنید.', 'Non hai ancora abbastanza forza? Inizia con rematori e lat machine. Fermati se la spalla pizzica.')],
 'ohtri': [
  ('Pick a weight you can bring over your head safely. Keep your belly tight and do not arch your back.', 'وزنه‌ای بردارید که بتوانید با خیال راحت بالای سر ببرید. شکم را سفت نگه دارید و کمر را قوس ندهید.', 'Scegli un peso che riesci a portare sopra la testa in sicurezza. Tieni la pancia contratta e non inarcare la schiena.'),
  ('Move slowly. Stop if your elbow or shoulder hurts.', 'آهسته حرکت کنید. اگر آرنج یا شانه‌تان درد گرفت، قطع کنید.', 'Muoviti lentamente. Fermati se fa male il gomito o la spalla.')],
 'onesquat': [
  ('Learn the normal squat on two legs first, and let a trainer watch your first tries.', 'اول اسکوات معمولی با دو پا را یاد بگیرید و بگذارید مربی بارهای اول نگاهتان کند.', 'Impara prima lo squat normale su due gambe e fatti guardare da un istruttore le prime volte.'),
  ('Skip it if it hurts or if you have an injury.', 'اگر درد دارد یا آسیب‌دیدگی دارید، این حرکت را انجام ندهید.', 'Saltalo se fa male o se hai un infortunio.')],
 'legpress': [
  ('Do not go too deep, and stop just before your knees are fully straight.', 'زیاد پایین نروید و کمی قبل از اینکه زانوها کاملاً صاف شوند، بایستید.', 'Non scendere troppo e fermati poco prima di stendere del tutto le ginocchia.'),
  ('Keep your knees in line with your feet; do not let them fall inward. Stop if they hurt.', 'زانوها را هم‌راستا با پاها نگه دارید؛ نگذارید به داخل بروند. اگر درد گرفتند، قطع کنید.', 'Tieni le ginocchia in linea con i piedi, senza farle cadere verso l’interno. Fermati se fanno male.')],
 'knee': [
  ('Knee problems? Ask a physiotherapist first how far to move and how much weight to use.', 'مشکل زانو دارید؟ اول از فیزیوتراپیست بپرسید تا کجا حرکت کنید و چقدر وزنه بگذارید.', 'Problemi alle ginocchia? Chiedi prima a un fisioterapista fin dove muoverti e quanto peso usare.')],
 'sq': [
  ('Keep your back straight and your knees in line with your feet. Stop if your knees or back hurt.', 'کمرتان را صاف و زانوها را هم‌راستا با پاها نگه دارید. اگر زانو یا کمرتان درد گرفت، قطع کنید.', 'Tieni la schiena dritta e le ginocchia in linea con i piedi. Fermati se fanno male ginocchia o schiena.')],
 'nordic': [
  ('This is very hard. Start with an easier version, for example with a band that helps you.', 'این حرکت خیلی سخت است. با نسخهٔ آسان‌تر شروع کنید، مثلاً با کشی که کمکتان کند.', 'È molto difficile. Inizia con una versione più facile, per esempio con un elastico che ti aiuta.'),
  ('Lower yourself slowly. Stop if the back of your thigh hurts.', 'آهسته پایین بروید. اگر پشت رانتان درد گرفت، حرکت را قطع کنید.', 'Scendi lentamente. Fermati se fa male la parte dietro della coscia.')],
 'backext': [
  ('Do not arch your back as far as you can: that strains the lower back.', 'کمرتان را تا آخرین حد قوس ندهید: به پایین کمر فشار می‌آورد.', 'Non inarcare la schiena al massimo: affatica la parte bassa della schiena.'),
  ('Back problems or a recent injury? Ask your doctor first.', 'مشکل کمر یا آسیب‌دیدگی تازه دارید؟ اول از پزشکتان بپرسید.', 'Problemi alla schiena o un infortunio recente? Chiedi prima al medico.')],
 'bridge': [
  ('Do not arch your lower back at the top. Stop if your back hurts.', 'در بالای حرکت پایین کمرتان را قوس ندهید. اگر کمرتان درد گرفت، قطع کنید.', 'Non inarcare la parte bassa della schiena in alto. Fermati se fa male la schiena.')],
 'barpad': [
  ('Learn it without weight first. Then put a pad between the bar and your hips.', 'اول بدون وزنه یاد بگیرید. بعد بین میله و لگنتان پد بگذارید.', 'Impara prima senza peso. Poi metti un cuscinetto tra la barra e il bacino.')],
 'calf': [
  ('Move slowly. Hold on to something if your balance is shaky.', 'آهسته حرکت کنید. اگر تعادلتان خوب نیست، چیزی را بگیرید.', 'Muoviti lentamente. Tieniti a qualcosa se l’equilibrio è incerto.')],
 'slowcalf': [
  ('Start light and move slowly. Stop if your calf or ankle hurts.', 'سبک شروع کنید و آهسته حرکت کنید. اگر ساق یا مچ پایتان درد گرفت، قطع کنید.', 'Inizia leggero e muoviti lentamente. Fermati se fa male il polpaccio o la caviglia.')],
 'shrug': [
  ('Start light. Lift your shoulders straight up, without rolling them.', 'سبک شروع کنید. شانه‌ها را صاف بالا ببرید، بدون چرخاندن.', 'Inizia leggero. Alza le spalle dritte in alto, senza ruotarle.'),
  ('Stop if your neck or shoulders hurt.', 'اگر گردن یا شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Fermati se fanno male il collo o le spalle.')],
 'hinge': [
  ('Bend from the hips and keep your back straight. Start light, and stop if your back hurts.', 'از لگن خم شوید و کمرتان را صاف نگه دارید. سبک شروع کنید و اگر کمرتان درد گرفت، قطع کنید.', 'Piegati dalle anche e tieni la schiena dritta. Inizia leggero e fermati se fa male la schiena.')],
 'warm': [
  ('Warm up for about 5 minutes first, and start slowly. Stop if it hurts.', 'اول حدود ۵ دقیقه بدنتان را گرم کنید و آهسته شروع کنید. اگر درد گرفت، قطع کنید.', 'Prima scaldati per circa 5 minuti e inizia piano. Fermati se fa male.')],
 'breath': [
  ('Keep breathing, do not hold your breath. Stop if it hurts.', 'نفس بکشید و نفستان را حبس نکنید. اگر درد گرفت، قطع کنید.', 'Continua a respirare, non trattenere il fiato. Fermati se fa male.')],
 'bike': [
  ('On the road: wear a helmet, use lights in the dark and leave the headphones at home.', 'در خیابان: کلاه ایمنی بگذارید، در تاریکی چراغ روشن کنید و هدفون نگذارید.', 'Su strada: metti il casco, usa le luci al buio e lascia a casa le cuffie.')],
 'run': [
  ('Warm up for about 5 minutes. Avoid running in the dark, and tell someone if you go alone.', 'حدود ۵ دقیقه بدنتان را گرم کنید. در تاریکی ندوید و اگر تنها می‌روید، به کسی بگویید.', 'Scaldati per circa 5 minuti. Evita di correre al buio e avvisa qualcuno se vai da solo.')],
 'skate': [
  ('Wear a helmet, wrist guards, and knee and elbow pads. Learn how to stop first.', 'کلاه ایمنی، مچ‌بند محافظ، زانوبند و آرنج‌بند بپوشید. اول ایستادن را یاد بگیرید.', 'Metti casco, polsiere, ginocchiere e gomitiere. Impara prima a fermarti.'),
  ('Do not skate on wet or icy ground.', 'روی زمین خیس یا یخ‌زده اسکیت نکنید.', 'Non pattinare su terreno bagnato o ghiacciato.')],
 'stairs': [
  ('Start slow and short, and hold the rail if you feel unsteady.', 'آهسته و کوتاه شروع کنید و اگر تعادل ندارید، میله را بگیرید.', 'Inizia piano e per poco tempo, e tieniti al corrimano se ti senti instabile.'),
  ('If your joints hurt now, choose another machine.', 'اگر الان مفصل‌هایتان درد می‌کند، دستگاه دیگری انتخاب کنید.', 'Se ora ti fanno male le articolazioni, scegli un’altra macchina.')],
 'ropes': [
  ('Learn the move slowly first. Keep your shoulders down and keep breathing.', 'اول حرکت را آهسته یاد بگیرید. شانه‌ها را پایین نگه دارید و نفس بکشید.', 'Impara prima il movimento lentamente. Tieni le spalle basse e continua a respirare.'),
  ('Stop if your back or shoulders hurt.', 'اگر کمر یا شانه‌تان درد گرفت، حرکت را قطع کنید.', 'Fermati se fanno male schiena o spalle.')],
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
 # Batch 3
 **_f('stretch', '''90_90_Hamstring Adductor_Groin All_Fours_Quad_Stretch Ankle_On_The_Knee Calf_Stretch_Elbows_Against_Wall Chair_Leg_Extended_Stretch
   Chair_Upper_Body_Stretch Chest_And_Front_Of_Shoulder_Stretch Hug_Knees_To_Chest IT_Band_and_Glute_Stretch Intermediate_Groin_Stretch
   Intermediate_Hip_Flexor_and_Quad_Stretch Kneeling_Forearm_Stretch Leg-Up_Hamstring_Stretch Looking_At_Ceiling Lying_Prone_Quadriceps
   Middle_Back_Stretch On-Your-Back_Quad_Stretch On_Your_Side_Quad_Stretch One_Arm_Against_Wall One_Handed_Hang One_Knee_To_Chest
   Overhead_Stretch Peroneals_Stretch Posterior_Tibialis_Stretch Quad_Stretch Round_The_World_Shoulder_Stretch Runners_Stretch
   Seated_Calf_Stretch Seated_Overhead_Stretch Shoulder_Stretch Side-Lying_Floor_Stretch Side_Lying_Groin_Stretch Side_Wrist_Pull
   Standing_Biceps_Stretch Standing_Elevated_Quad_Stretch Standing_Gastrocnemius_Calf_Stretch Standing_Hip_Flexors
   Standing_Lateral_Stretch Standing_Soleus_And_Achilles_Stretch Tricep_Side_Stretch Triceps_Stretch Upper_Back_Stretch Upward_Stretch
   Spinal_Stretch'''),
 **_f('stretch bones', '''Chair_Lower_Back_Stretch Dancers_Stretch Groin_and_Back_Stretch Iron_Crosses_stretch Seated_Floor_Hamstring_Stretch
   Seated_Hamstring_and_Calf_Stretch Standing_Hamstring_and_Calf_Stretch Standing_Toe_Touches The_Straddle Upper_Back-Leg_Grab'''),
 **_f('stretch partner', '''Behind_Head_Chest_Stretch Lying_Bent_Leg_Groin Lying_Crossover Lying_Glute Lying_Hamstring Overhead_Lat Overhead_Triceps Seated_Biceps
   Seated_Front_Deltoid Seated_Glute Seated_Hamstring'''),
 **_f('stretch ball', '''Chest_Stretch_on_Stability_Ball Hug_A_Ball'''),
 **_f('ball eyes', '''Pyramid Downward_Facing_Balance'''),
 **_f('loose', '''Ankle_Circles Dynamic_Back_Stretch Dynamic_Chest_Stretch Elbow_Circles Elbows_Back Front_Leg_Raises Groiners Hip_Circles_prone Inchworm
   Knee_Circles Pelvic_Tilt_Into_Bridge Rear_Leg_Raises Scissor_Kick Shoulder_Circles Shoulder_Raise Standing_Hip_Circles
   Standing_Pelvic_Tilt Wrist_Circles Leg_Lift Glute_Kickback Kneeling_Arm_Drill'''),
 **_f('loose bones', '''Toe_Touchers Torso_Rotation Windmills'''),
 **_f('neckstretch', '''Chin_To_Chest_Stretch Side_Neck_Stretch'''),
 **_f('roll', '''Adductor Anterior_Tibialis-SMR Brachialis-SMR Calves-SMR Foot-SMR Hamstring-SMR Iliotibial_Tract-SMR Latissimus_Dorsi-SMR Peroneals-SMR
   Piriformis-SMR Quadriceps-SMR Rhomboids-SMR'''),
 **_f('norollspot', '''Lower_Back-SMR Neck-SMR'''),
 **_f('backext', '''Lower_Back_Curl One_Half_Locust Hyperextensions_With_No_Hyperextension_Bench Reverse_Hyperextension'''),
 **_f('backext ball', '''Weighted_Ball_Hyperextension'''),
 **_f('sq', '''Crossover_Reverse_Lunge Sit_Squats Split_Squats Step-up_with_Knee_Raise Lunge_Pass_Through Dumbbell_Squat
   Front_Squats_With_Two_Kettlebells'''),
 **_f('situp bones', '''3_4_Sit-Up Frog_Sit-Ups Jackknife_Sit-Up Janda_Sit-Up Otis-Up Sit-Up'''),
 **_f('situp band bones', '''Weighted_Sit-Ups_-_With_Bands'''),
 **_f('crunch bones', '''Air_Bike Alternate_Heel_Touchers Cable_Seated_Crunch Cocoons Cross-Body_Crunch Crunch_-_Hands_Overhead Elbow_to_Knee
   Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists Oblique_Crunches Oblique_Crunches_-_On_The_Floor Rope_Crunch
   Standing_Rope_Crunch Tuck_Crunch Weighted_Crunches'''),
 **_f('crunch ball bones', '''Bosu_Ball_Cable_Crunch_With_Side_Bends Crunch_-_Legs_On_Exercise_Ball Exercise_Ball_Crunch'''),
 **_f('crunch eyes bones', '''Decline_Crunch Decline_Oblique_Crunch'''),
 **_f('slowcore', '''Bent-Knee_Hip_Raise Bottoms_Up Butt-Ups Cable_Reverse_Crunch Flat_Bench_Leg_Pull-In Gorilla_Chin_Crunch Hanging_Pike Leg_Pull-In
   Seated_Flat_Bench_Leg_Pull-In Seated_Leg_Tucks Side_Jackknife Spider_Crawl Wind_Sprints'''),
 **_f('slowcore eyes', '''Decline_Reverse_Crunch'''),
 **_f('slowcore ball', '''Exercise_Ball_Pull-In'''),
 **_f('twist bones', '''Barbell_Side_Bend Cable_Judo_Flip Cable_Russian_Twists Landmine_180s Medicine_Ball_Full_Twist One-Arm_High-Pulley_Cable_Side_Bends
   Plate_Twist Seated_Barbell_Twist Spell_Caster Standing_Cable_Lift Pallof_Press_With_Rotation'''),
 **_f('twist ball bones', '''Weighted_Ball_Side_Bend'''),
 **_f('rollout', '''Barbell_Ab_Rollout Barbell_Ab_Rollout_-_On_Knees Barbell_Rollout_from_Bench'''),
 **_f('suspend', '''Suspended_Fallout Suspended_Push-Up Suspended_Reverse_Crunch Suspended_Row Suspended_Split_Squat Inverted_Row_with_Straps'''),
 **_f('curl', '''Alternate_Hammer_Curl Alternate_Incline_Dumbbell_Curl Barbell_Curls_Lying_Against_An_Incline Cable_Preacher_Curl Close-Grip_EZ_Bar_Curl
   Close-Grip_Standing_Barbell_Curl Cross_Body_Hammer_Curl Drag_Curl Dumbbell_Alternate_Bicep_Curl Dumbbell_Prone_Incline_Curl
   Flexor_Incline_Dumbbell_Curls High_Cable_Curls Incline_Hammer_Curls Incline_Inner_Biceps_Curl Lying_Cable_Curl
   Lying_Close-Grip_Bar_Curl_On_High_Pulley Lying_High_Bench_Barbell_Curl Lying_Supine_Dumbbell_Curl Overhead_Cable_Curl
   Preacher_Hammer_Dumbbell_Curl Reverse_Barbell_Preacher_Curls Reverse_Cable_Curl Reverse_Plate_Curls
   Seated_Close-Grip_Concentration_Barbell_Curl Seated_Dumbbell_Curl Seated_Dumbbell_Inner_Biceps_Curl Spider_Curl
   Standing_Concentration_Curl Standing_Dumbbell_Reverse_Curl Standing_Inner-Biceps_Curl Standing_One-Arm_Cable_Curl
   Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench Two-Arm_Dumbbell_Preacher_Curl Wide-Grip_Standing_Barbell_Curl Zottman_Curl
   Zottman_Preacher_Curl'''),
 **_f('curl band', '''Close-Grip_EZ-Bar_Curl_with_Band'''),
 **_f('wrist', '''Dumbbell_Lying_Pronation Dumbbell_Lying_Supination Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench Palms-Down_Wrist_Curl_Over_A_Bench
   Seated_Dumbbell_Palms-Down_Wrist_Curl Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl Seated_Palms-Down_Barbell_Wrist_Curl
   Wrist_Rotations_with_Straight_Bar'''),
 **_f('wrist carpal', '''Cable_Wrist_Curl Finger_Curls Palms-Up_Barbell_Wrist_Curl_Over_A_Bench Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench
   Seated_Dumbbell_Palms-Up_Wrist_Curl Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl Seated_Palm-Up_Barbell_Wrist_Curl
   Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl Wrist_Roller'''),
 **_f('raise', '''Alternating_Deltoid_Raise Bent_Over_Low-Pulley_Side_Lateral Cable_Seated_Lateral_Raise Crucifix Dumbbell_Raise Dumbbell_Scaption
   Front_Cable_Raise Front_Incline_Dumbbell_Raise Front_Plate_Raise Front_Two-Dumbbell_Raise Iron_Cross One-Arm_Incline_Lateral_Raise
   One-Arm_Side_Laterals Power_Partials Side_Laterals_to_Front_Raise Single_Dumbbell_Raise Car_Drivers'''),
 **_f('raise band', '''Lateral_Raise_-_With_Bands'''),
 **_f('raiseover', '''Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head Standing_Front_Barbell_Raise_Over_Head'''),
 **_f('light', '''Barbell_Incline_Shoulder_Raise Cable_Internal_Rotation Cable_Rope_Rear-Delt_Rows Cuban_Press Dumbbell_Incline_Shoulder_Raise
   Dumbbell_Lying_One-Arm_Rear_Lateral_Raise Dumbbell_Lying_Rear_Lateral_Raise External_Rotation_with_Cable Kettlebell_Halo
   Kettlebell_Halo_With_Overhead_Extension Low_Pulley_Row_To_Neck Lying_One-Arm_Lateral_Raise Lying_Rear_Delt_Raise
   Reverse_Flyes_With_External_Rotation Seated_Bent-Over_Rear_Delt_Raise Straight_Raises_on_Incline_Bench Anti-Gravity_Press
   Standing_Cable_Chest_Press Svend_Press Incline_Bench_Pull Lying_Cambered_Barbell_Row Straight_Bar_Bench_Mid_Rows Middle_Back_Shrug
   Elevated_Cable_Rows Kneeling_High_Pulley_Row Kneeling_Single-Arm_High_Pulley_Row Rope_Straight-Arm_Pulldown Shotgun_Row
   V-Bar_Pulldown Full_Range-Of-Motion_Lat_Pulldown Cable_Incline_Pushdown Cable_One_Arm_Tricep_Extension Reverse_Grip_Triceps_Pushdown
   Triceps_Pushdown_-_V-Bar_Attachment Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension
   Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension
   Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension Cable_Lying_Triceps_Extension Low_Cable_Triceps_Extension
   Cable_Incline_Triceps_Extension Kneeling_Cable_Triceps_Extension'''),
 **_f('opress', '''Alternating_Cable_Shoulder_Press Alternating_Kettlebell_Press Cable_Shoulder_Press Dumbbell_One-Arm_Shoulder_Press
   Dumbbell_Shoulder_Press Kettlebell_Arnold_Press Kettlebell_Seated_Press Kettlebell_Seesaw_Press Landmine_Linear_Jammer
   One-Arm_Kettlebell_Military_Press_To_The_Side One-Arm_Kettlebell_Para_Press Seated_Cable_Shoulder_Press
   See-Saw_Press_Alternating_Side_Press Single-Arm_Linear_Jammer Standing_Alternating_Dumbbell_Press
   Standing_Palm-In_One-Arm_Dumbbell_Press Standing_Palms-In_Dumbbell_Press Two-Arm_Kettlebell_Military_Press'''),
 **_f('opress band', '''Shoulder_Press_-_With_Bands'''),
 **_f('opress smith', '''Smith_Machine_Overhead_Shoulder_Press'''),
 **_f('smith', '''Smith_Machine_Close-Grip_Bench_Press Smith_Machine_Incline_Bench_Press Smith_Incline_Shoulder_Raise Smith_Machine_Leg_Press
   Smith_Machine_Hip_Raise Smith_Machine_Reverse_Calf_Raises Smith_Machine_Calf_Raise'''),
 **_f('smith onesquat', '''Smith_Machine_Pistol_Squat'''),
 **_f('smith sq', '''Chair_Squat Smith_Single-Leg_Split_Squat'''),
 **_f('smith shrug', '''Smith_Machine_Behind_the_Back_Shrug'''),
 **_f('row smith', '''Smith_Machine_Bent_Over_Row'''),
 **_f('row', '''Alternating_Kettlebell_Row Barbell_Rear_Delt_Row Bent_Over_One-Arm_Long_Bar_Row Bent_Over_Two-Arm_Long_Bar_Row
   Bent_Over_Two-Dumbbell_Row Bent_Over_Two-Dumbbell_Row_With_Palms_In One-Arm_Kettlebell_Row One-Arm_Long_Bar_Row
   Reverse_Grip_Bent-Over_Rows Two-Arm_Kettlebell_Row'''),
 **_f('sled', '''Sled_Overhead_Backward_Walk Sled_Overhead_Triceps_Extension Sled_Reverse_Flye Sled_Row'''),
 **_f('machine', '''Leverage_Chest_Press Leverage_Decline_Chest_Press Leverage_High_Row Leverage_Shoulder_Press'''),
 **_f('hinge', '''Cable_Deadlifts Leverage_Deadlift Kettlebell_One-Legged_Deadlift Kettlebell_Figure_8 Kettlebell_Pass_Between_The_Legs'''),
 **_f('hinge band', '''Band_Good_Morning Band_Good_Morning_Pull_Through'''),
 **_f('band', '''Back_Flyes_-_With_Bands Band_Hip_Adductions Band_Pull_Apart Calf_Raises_-_With_Bands Cross_Over_-_With_Bands
   External_Rotation_with_Band Hip_Extension_with_Bands Hip_Flexion_with_Band Internal_Rotation_with_Band Monster_Walk
   Seated_Band_Hamstring_Curl Band_Skull_Crusher Bench_Press_-_With_Bands'''),
 **_f('bridge band', '''Hip_Lift_with_Band'''),
 **_f('sq band', '''Squats_-_With_Bands'''),
 **_f('ohtri band', '''Speed_Band_Overhead_Triceps'''),
 **_f('pullup band', '''Band_Assisted_Pull-Up'''),
 **_f('pullup', '''Gironda_Sternum_Chins Mixed_Grip_Chin One_Arm_Chin-Up Scapular_Pull-Up Side_To_Side_Chins V-Bar_Pullup Weighted_Pull_Ups'''),
 **_f('bands', '''Chain_Press Chain_Handle_Extension'''),
 **_f('dbench', '''Alternating_Floor_Press Close-Grip_Dumbbell_Press Dumbbell_Bench_Press_with_Neutral_Grip Dumbbell_Floor_Press
   Extended_Range_One-Arm_Kettlebell_Floor_Press Hammer_Grip_Incline_DB_Bench_Press Incline_Dumbbell_Bench_With_Palms_Facing_In
   Leg-Over_Floor_Press One-Arm_Kettlebell_Floor_Press One_Arm_Dumbbell_Bench_Press'''),
 **_f('fly', '''Around_The_Worlds Cable_Iron_Cross Incline_Cable_Flye Incline_Dumbbell_Flyes_-_With_A_Twist One-Arm_Flat_Bench_Dumbbell_Flye
   Single-Arm_Cable_Crossover'''),
 **_f('push', '''Clock_Push-Up Close-Grip_Push-Up_off_of_a_Dumbbell Incline_Push-Up_Close-Grip Incline_Push-Up_Medium Incline_Push-Up_Reverse_Grip
   Incline_Push-Up_Wide Isometric_Wipers Push-Up_Wide Push-Ups_-_Close_Triceps_Position Push-Ups_With_Feet_Elevated
   Push_Up_to_Side_Plank Pushups_Close_and_Wide_Hand_Positions Single-Arm_Push-Up Body-Up'''),
 **_f('push ball', '''Push-Ups_With_Feet_On_An_Exercise_Ball'''),
 **_f('overface', '''Dumbbell_Tricep_Extension_-Pronated_Grip Incline_Barbell_Triceps_Extension One_Arm_Pronated_Dumbbell_Triceps_Extension
   One_Arm_Supinated_Dumbbell_Triceps_Extension'''),
 **_f('ohtri', '''Dumbbell_One-Arm_Triceps_Extension Kettlebell_Overhead_Triceps_Extension Seated_Triceps_Press
   Standing_Low-Pulley_One-Arm_Triceps_Extension Standing_One-Arm_Dumbbell_Triceps_Extension
   Standing_Overhead_Barbell_Triceps_Extension Triceps_Overhead_Extension_with_Rope'''),
 **_f('breath', '''Isometric_Chest_Squeezes Prone_Manual_Hamstring Standing_Towel_Triceps_Extension'''),
 **_f('onesquat', '''Kettlebell_Pistol_Squat Single-Leg_High_Box_Squat'''),
 **_f('legpress', '''Lying_Machine_Squat Narrow_Stance_Hack_Squats Narrow_Stance_Leg_Press'''),
 **_f('machine knee', '''Single-Leg_Leg_Extension'''),
 **_f('nordic', '''Floor_Glute-Ham_Raise Glute_Ham_Raise Natural_Glute_Ham_Raise'''),
 **_f('barpad bridge', '''Barbell_Glute_Bridge'''),
 **_f('bridge ball', '''Physioball_Hip_Bridge'''),
 **_f('calf', '''Calf_Raise_On_A_Dumbbell Rocking_Standing_Calf_Raise Standing_Barbell_Calf_Raise'''),
 **_f('slowcalf', '''Barbell_Seated_Calf_Raise Donkey_Calf_Raises Dumbbell_Seated_One-Leg_Calf_Raise'''),
 **_f('shrug', '''Barbell_Shrug_Behind_The_Back Cable_Shrugs Calf-Machine_Shoulder_Shrug Leverage_Shrug'''),
 **_f('warm', '''Carioca_Quick_Step Linear_3-Part_Start_Technique Linear_Acceleration_Wall_Drill Moving_Claw_Series Single-Cone_Sprint_Drill'''),
 **_f('bike', '''Bicycling'''),
 **_f('run', '''Trail_Running_Walking'''),
 **_f('skate', '''Skating'''),
 **_f('stairs', '''Step_Mill'''),
 **_f('ropes', '''Battling_Ropes'''),
}
# Written, but no source found: not in the app until a trainer has read them (Omid, Dec 24). Then move the lines to IDS.
HELD = {
 **_f('plyopush', 'Drop_Push Incline_Push-Up_Depth_Jump Plyo_Kettlebell_Pushups Plyo_Push-up'),
 **_f('climb', 'London_Bridges Rope_Climb'),
 **_f('hammer', 'Sledgehammer_Swings'),
 **_f('lunge', 'Barbell_Lunge Barbell_Step_Ups Barbell_Walking_Lunge Elevated_Back_Lunge'),
 **_f('neckhold', 'Isometric_Neck_Exercise_-_Front_And_Back Isometric_Neck_Exercise_-_Sides'),
}
# No source found and nothing written: these stay without a note until a trainer has said what matters.
NO_SOURCE = '''Alternating_Renegade_Row Balance_Board Body_Tricep_Press Bodyweight_Flyes Bodyweight_Mid_Row Heavy_Bag_Thrust One_Arm_Floor_Press
  Plate_Pinch Standing_Olympic_Plate_Hand_Squeeze Stomach_Vacuum Weighted_Sissy_Squat Weighted_Squat'''.split()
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
