# GymPal ideas

126 ideas for GymPal, each with a sample screen and an explanation. **Nothing here is built into the app.** This is a proposal to read and discuss.

<p>
<img src="img/screen-home.webp" width="190" alt="Prototype home screen">
<img src="img/screen-exercise.webp" width="190" alt="Squat with the working muscles in red">
<img src="img/screen-muscles.webp" width="190" alt="Weekly muscle map">
<img src="img/screen-heart.webp" width="190" alt="Heart rate analysis of a workout">
</p>

## Open the prototype

[`gympal-ideas-app.html`](gympal-ideas-app.html) is a working prototype in GymPal's own look. GitHub shows only its code, so download it first:

1. Open the file on GitHub and press the **Download raw file** button (top right of the code).
2. Open the downloaded file in Chrome, Edge, Firefox or Safari, on a computer or a phone. It works offline.

The prototype is in Farsi. The idea numbers there are the same as the numbers on this page. The four tabs, from right to left:

| Tab | What to look at |
|---|---|
| خانه (Home) | Muscle map of the week, heart rate analysis, food, a simulated live workout |
| حرکت‌ها (Exercises) | Ten exercises in 3D: drag to turn, slow motion, correct form against the common mistake, what each muscle does |
| برنامه‌ها (Plans) | Which muscles a plan covers |
| ایده‌ها (Ideas) | All 126 ideas as cards, with search |

## What is real and what is a sample

- All weights, heart rates, meals and dates are made up. The live heart rate screen is a simulation and does not connect to a watch.
- The muscle levels (Main, Secondary, Minor) and the exercise cues come from the app's own data. The red colour shows those levels, not a measurement.
- The 3D poses were built from joint targets and checked only by eye. **A trainer must approve them before real use.**
- Tested in desktop Chromium at phone size, light and dark. Not tested on a real phone yet.

## Rules every idea has to fit

These come from [`DESIGN.md`](../../DESIGN.md) and [`CLAUDE.md`](../../CLAUDE.md):

- Free, with no ads, tracking, accounts or paywall.
- A guide, not a coach: the app never suggests weights or changes a plan by itself.
- Data stays on the phone, and the app works offline.
- No fake precision: no muscle percentages and no strength scores. Calories are a range.
- Plain files with no build step.

**Effort** is a rough guess: Easy, Medium or Hard. **Needs a decision** means the idea clashes with one of these rules or carries a health or privacy risk, so it needs a clear yes first. Those are ideas [5](#idea-5), [6](#idea-6), [24](#idea-24), [26](#idea-26), [41](#idea-41), [49](#idea-49), [51](#idea-51), [52](#idea-52), [59](#idea-59), [87](#idea-87), [107](#idea-107), [122](#idea-122), [126](#idea-126).

## Suggested first ten

1. [Special number keypad](#idea-88) (idea 88). Persian digits are not read correctly today, so this is mostly a bug fix.
2. [Safety notes for every exercise](#idea-110) (idea 110). The biggest gap in the content.
3. [What each muscle does in this exercise](#idea-7) (idea 7). Only text, but it makes an exercise understandable.
4. [Red map of the week](#idea-8) (idea 8). The app already counts the sets. They only need to be drawn on the body.
5. [Play the two pictures back and forth](#idea-27) (idea 27). Possible now for 898 exercises, while the 3D body is added step by step.
6. [A 3D body instead of a stick figure](#idea-1) (idea 1). Start with ten common exercises and have a trainer approve them.
7. ["Start with these"](#idea-109) (idea 109). More useful to a beginner than anything else.
8. [Import a watch file](#idea-22) (idea 22). Works on iPhone and Android, so it comes before the live connection.
9. [Heart rate per exercise](#idea-14) (idea 14). The first analysis to build once a watch file can be read.
10. [No-numbers mode](#idea-69) (idea 69). The simplest and healthiest start for the food section.

The same page in the prototype mentions bugs from an earlier code review. That review is not part of this branch. Those bugs should be fixed before new features.

## All sections

| Section | Ideas | Count |
|---|---|---|
| [Showing the movement with AI](#section-ai) | 1–5 | 5 |
| [Which muscle worked, and how much](#section-muscle) | 6–12 | 7 |
| [Smartwatch and heart rate](#section-watch) | 13–26 | 14 |
| [Moving exercises and learning the right form](#section-motion) | 27–42 | 16 |
| [Food and diet](#section-food) | 43–71 | 29 |
| [Body, sleep and how you feel](#section-body) | 72–80 | 9 |
| [During the workout](#section-workout) | 81–92 | 12 |
| [Training plan](#section-plan) | 93–100 | 8 |
| [Progress](#section-progress) | 101–108 | 8 |
| [Exercise library](#section-library) | 109–114 | 6 |
| [Warm-up, stretching and safety](#section-safety) | 115–118 | 4 |
| [With friends](#section-friends) | 119–121 | 3 |
| [Language, access and data](#section-data) | 122–126 | 5 |

The first three sections (26 ideas) are the newest.

<a id="section-ai"></a>

## Showing the movement with AI

Ideas 1 to 5.

<a id="idea-1"></a>

### 1. A 3D body instead of a stick figure

<sub>In the prototype: <span dir="rtl">بدن سه‌بعدی به‌جای آدمک</span></sub>

<img src="img/idea-001.webp" width="260" alt="Sample screen for idea 1: A 3D body instead of a stick figure">

- **What it does:** A realistic body performs the whole repetition. You turn it with a finger, slow it down or stop it anywhere.
- **How it could work:** A skinned 3D mesh drawn with three.js in WebGL. Each exercise is a small set of joint targets, so one body serves every exercise and it works offline. The prototype already does this for ten exercises: squat, Romanian deadlift, push-up, bench press, bent-over row, pull-up, shoulder press, lateral raise, curl and split squat.
- **Keep in mind:** About 1.3 MB of extra download (3D library plus body), so load it only when someone opens it. A trainer must approve each pose. Phones without WebGL need the still picture instead.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-2"></a>

### 2. Build the movement from a trainer's video

<sub>In the prototype: <span dir="rtl">ساخت حرکت از ویدئوی مربی</span></sub>

<img src="img/idea-002.webp" width="260" alt="Sample screen for idea 2: Build the movement from a trainer's video">

- **What it does:** A trainer does the exercise once in front of a camera. AI finds the joint angles and puts them on the 3D body.
- **How it could work:** Run pose estimation on the video once, on a computer. Clean the result by hand and save it as a small file of joint angles. The phone only plays that file, so no AI runs in the app and there is no server.
- **Keep in mind:** Single-camera pose estimation is weak on depth and hidden limbs, so side and front views both help. The trainer has to agree to the use of the recording.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-3"></a>

### 3. Skeleton drawn over your own camera image

<sub>In the prototype: <span dir="rtl">اسکلت روی تصویر خودت</span></sub>

<img src="img/idea-003.webp" width="260" alt="Sample screen for idea 3: Skeleton drawn over your own camera image">

- **What it does:** The phone camera finds your joints and draws your body line, so you can compare it with the correct one.
- **How it could work:** A pose model such as MediaPipe Pose Landmarker can run inside the browser. The picture never leaves the phone.
- **Keep in mind:** It makes mistakes, more so with bad light, loose clothes or a rack in front of you. Word it as a hint ("the hips look low, check in a mirror"), never as a verdict or a score.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-4"></a>

### 4. Movement explanations in plain language

<sub>In the prototype: <span dir="rtl">توضیح حرکت به زبان ساده</span></sub>

<img src="img/idea-004.webp" width="260" alt="Sample screen for idea 4: Movement explanations in plain language">

- **What it does:** A short explanation for every exercise in English, Farsi and Italian.
- **How it could work:** AI writes a draft, a person checks it, and the checked text ships with the app like the existing translations. Nothing is generated on the phone, so it stays free and offline.
- **Keep in mind:** The human check matters most for safety notes: 725 of the 918 exercises have none today.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-5"></a>

### 5. Ask the guide

<sub>In the prototype: <span dir="rtl">سؤال از راهنما</span></sub>

<img src="img/idea-005.webp" width="260" alt="Sample screen for idea 5: Ask the guide">

- **What it does:** Type a question such as "my knee hurts in squats" and get an answer taken from the app's own text.
- **How it could work:** Version 1 is an offline search over the existing cues, mistakes and safety notes. Version 2, with a live AI model, needs a server and an API key.
- **Why it needs a decision:** Live AI answers clash with "no server, free forever". They also carry a health risk, so any answer about pain must end with "stop and see a doctor if it stays".
- **Effort:** Hard · **Needs a decision**

[Back to the list](#all-sections)

<a id="section-muscle"></a>

## Which muscle worked, and how much

Ideas 6 to 12.

<a id="idea-6"></a>

### 6. The working muscle turns red

<sub>In the prototype: <span dir="rtl">عضلهٔ زیر بار، قرمز</span></sub>

<img src="img/idea-006.webp" width="260" alt="Sample screen for idea 6: The working muscle turns red">

- **What it does:** While the exercise plays, the muscles under load turn red.
- **How it could work:** The strength of the red comes from the three levels already stored for each exercise (Main, Secondary, Minor). It gets slightly stronger during the effort half of the repetition.
- **Why it needs a decision:** Red would be a new colour in a black and white design. It shows the app's levels, not a measurement of muscle activity, and it must never turn into percentages.
- **Effort:** Medium · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-7"></a>

### 7. What each muscle does in this exercise

<sub>In the prototype: <span dir="rtl">هر عضله در این حرکت چه می‌کند</span></sub>

<img src="img/idea-007.webp" width="260" alt="Sample screen for idea 7: What each muscle does in this exercise">

- **What it does:** One sentence per muscle under the picture: what it does and when. Example, Romanian deadlift: "Hamstrings: stretch on the way down, extend the hips on the way up."
- **How it could work:** Text only. It extends the "Muscles worked" section on the exercise page.
- **Keep in mind:** Sentences must be written and checked per exercise. Start with the ~50 curated ones.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-8"></a>

### 8. Red map of the week

<sub>In the prototype: <span dir="rtl">نقشهٔ قرمز هفته</span></sub>

<img src="img/idea-008.webp" width="260" alt="Sample screen for idea 8: Red map of the week">

- **What it does:** Front and back of the body. A deeper red means more sets this week.
- **How it could work:** Uses the count the app already has: a main muscle counts 1 set, a secondary muscle ½, a minor muscle 0. The map only draws that number on the body.
- **Keep in mind:** Needs a legend, and the numbers listed next to it, so it does not depend on colour alone.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-9"></a>

### 9. Map after a workout

<sub>In the prototype: <span dir="rtl">نقشهٔ بعد از تمرین</span></sub>

<img src="img/idea-009.webp" width="260" alt="Sample screen for idea 9: Map after a workout">

- **What it does:** When you finish, only the muscles of that workout light up.
- **How it could work:** The same map, fed with one workout instead of a week. It would sit on the finish summary.
- **Keep in mind:** Keep it calm: no score and no "well done" animation.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-10"></a>

### 10. Where does this number come from?

<sub>In the prototype: <span dir="rtl">این عدد از کجا آمد؟</span></sub>

<img src="img/idea-010.webp" width="260" alt="Sample screen for idea 10: Where does this number come from?">

- **What it does:** Tap a muscle to see which exercises gave it its sets. Example: glutes 9 = squat 3 + Romanian deadlift 3 + split squat 3.
- **How it could work:** Lists each exercise with sets × 1 (main) or × ½ (secondary).
- **Keep in mind:** Also a good way to explain why the count is only a rough guide.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-11"></a>

### 11. Forgotten muscle

<sub>In the prototype: <span dir="rtl">عضلهٔ فراموش‌شده</span></sub>

<img src="img/idea-011.webp" width="260" alt="Sample screen for idea 11: Forgotten muscle">

- **What it does:** One quiet line such as "No direct calf work for two weeks".
- **How it could work:** Compares the last weeks of history with the list of muscle groups.
- **Keep in mind:** It informs and never changes the plan. The user must be able to hide it, because leaving a muscle out can be a choice.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-12"></a>

### 12. Balance preview while building a plan

<sub>In the prototype: <span dir="rtl">پیش‌نمایش تعادل برنامه</span></sub>

<img src="img/idea-012.webp" width="260" alt="Sample screen for idea 12: Balance preview while building a plan">

- **What it does:** While you edit a plan, the map shows which muscles get many sets and which get few, before you train.
- **How it could work:** The plan editor already estimates sets per muscle. This shows the same numbers on the body and refreshes after each change.
- **Keep in mind:** No "good" or "bad" plan label. That would be coaching.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="section-watch"></a>

## Smartwatch and heart rate

Ideas 13 to 26.

<a id="idea-13"></a>

### 13. Live heart rate next to the sets

<sub>In the prototype: <span dir="rtl">ضربان زنده کنار ست‌ها</span></sub>

<img src="img/idea-013.webp" width="260" alt="Sample screen for idea 13: Live heart rate next to the sets">

- **What it does:** A watch or chest strap that broadcasts heart rate over Bluetooth shows live on the workout screen.
- **How it could work:** Web Bluetooth and the standard heart rate service, in Chrome on Android, after the user taps "Connect".
- **Keep in mind:** Safari on iPhone does not support Web Bluetooth. Not every watch broadcasts: chest straps and many Garmin and Polar models can, Apple Watch does not connect to a web page directly.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-14"></a>

### 14. Heart rate per exercise

<sub>In the prototype: <span dir="rtl">ضربان هر حرکت</span></sub>

<img src="img/idea-014.webp" width="260" alt="Sample screen for idea 14: Heart rate per exercise">

- **What it does:** After the workout: average and highest heart rate for each exercise.
- **How it could work:** Match the heart rate samples to the time of each ticked set.
- **Keep in mind:** Needs a time stamp for every ticked set, and either a live connection or an imported file.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-15"></a>

### 15. Heart rate per set

<sub>In the prototype: <span dir="rtl">ضربان هر ست</span></sub>

<img src="img/idea-015.webp" width="260" alt="Sample screen for idea 15: Heart rate per set">

- **What it does:** Each ticked set also stores its highest heart rate.
- **How it could work:** Take the maximum between the start and the tick of the set, plus a few seconds, because the pulse peaks slightly late.
- **Keep in mind:** The app knows when a set was ticked, not when it started. The start has to be estimated from the end of the rest.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-16"></a>

### 16. Heart rate drop during rest

<sub>In the prototype: <span dir="rtl">افت ضربان در استراحت</span></sub>

<img src="img/idea-016.webp" width="260" alt="Sample screen for idea 16: Heart rate drop during rest">

- **What it does:** How far the pulse falls in the minute after a set.
- **How it could work:** Pulse at the end of the set minus pulse 60 seconds later, averaged per exercise.
- **Keep in mind:** Only compare a person with themselves. Do not show "normal" values or a fitness score.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-17"></a>

### 17. Next set when the heart has calmed down

<sub>In the prototype: <span dir="rtl">ست بعد، وقتی قلب آرام شد</span></sub>

<img src="img/idea-017.webp" width="260" alt="Sample screen for idea 17: Next set when the heart has calmed down">

- **What it does:** You choose a number, for example 110. The screen tells you when your pulse falls below it.
- **How it could work:** Works next to the normal rest timer and never replaces it.
- **Keep in mind:** The user sets the number. The app must not suggest one.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-18"></a>

### 18. Heart rate zones

<sub>In the prototype: <span dir="rtl">ناحیه‌های ضربان</span></sub>

<img src="img/idea-018.webp" width="260" alt="Sample screen for idea 18: Heart rate zones">

- **What it does:** Minutes spent at an easy, medium and high pulse.
- **How it could work:** Share of a maximum heart rate that the user enters.
- **Keep in mind:** Age formulas for the maximum are only averages, so do not fill the number in silently.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-19"></a>

### 19. Calories per exercise, always as a range

<sub>In the prototype: <span dir="rtl">کالری هر حرکت، به شکل بازه</span></sub>

<img src="img/idea-019.webp" width="260" alt="Sample screen for idea 19: Calories per exercise, always as a range">

- **What it does:** A calorie range for every exercise, such as 30 to 70 kcal.
- **How it could work:** Low end: the method the app uses now (MET × weight × time). High end: a published formula using heart rate, weight, age and sex.
- **Keep in mind:** Watches are poor at calories: a 2022 review of 65 studies found errors above 30% for every brand. The heart rate formula was made for steady exercise, not lifting, so the range stays wide.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-20"></a>

### 20. Heart rate chart with the sets on it

<sub>In the prototype: <span dir="rtl">نمودار ضربان و ست‌ها روی هم</span></sub>

<img src="img/idea-020.webp" width="260" alt="Sample screen for idea 20: Heart rate chart with the sets on it">

- **What it does:** The pulse line of the whole workout, with a band for each set.
- **How it could work:** Tap an exercise to highlight its sets. Slide a finger over the chart to read the exact time and value.
- **Keep in mind:** One axis only. A table below repeats the numbers for people who cannot read the chart.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-21"></a>

### 21. The same workout over several weeks

<sub>In the prototype: <span dir="rtl">همین تمرین در چند هفته</span></sub>

<img src="img/idea-021.webp" width="260" alt="Sample screen for idea 21: The same workout over several weeks">

- **What it does:** Same weight, same reps: did the average pulse go down? One line per exercise.
- **How it could work:** Only compares sessions with the same exercise, weight and reps.
- **Keep in mind:** Sleep, heat and coffee change the pulse too, so show the line without a judgement.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-22"></a>

### 22. Import a watch file

<sub>In the prototype: <span dir="rtl">وارد کردن فایل ساعت</span></sub>

<img src="img/idea-022.webp" width="260" alt="Sample screen for idea 22: Import a watch file">

- **What it does:** Save the workout file from the watch's own app and open it in GymPal.
- **How it could work:** Read the common workout file formats (FIT, TCX, GPX), take the heart rate and line it up with the set times. No connection is needed, so it works on iPhone and Android.
- **Keep in mind:** Which file each brand exports was not checked and must be before building. Clock differences need a small "shift by a few seconds" control.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-23"></a>

### 23. Read an Apple Health export

<sub>In the prototype: <span dir="rtl">خواندن خروجی Apple Health</span></sub>

<img src="img/idea-023.webp" width="260" alt="Sample screen for idea 23: Read an Apple Health export">

- **What it does:** The Health app on iPhone can export everything in one file. GymPal would keep only the heart rate of workout days.
- **How it could work:** Unpack the ZIP on the phone and read the large XML in pieces.
- **Keep in mind:** The file can be very large and the export is manual every time. Say clearly that all other health data is ignored and nothing is uploaded.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-24"></a>

### 24. Heart rate ceiling alert

<sub>In the prototype: <span dir="rtl">هشدار سقف ضربان</span></sub>

<img src="img/idea-024.webp" width="260" alt="Sample screen for idea 24: Heart rate ceiling alert">

- **What it does:** If a doctor gave you a limit, enter it. The screen warns you when you pass it.
- **How it could work:** Compares the live value with the entered number and flashes the screen.
- **Why it needs a decision:** This is close to a medical feature. It needs a text saying it is not a medical device, and "chest pain, dizziness or unusual shortness of breath: stop and get medical help".
- **Effort:** Easy · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-25"></a>

### 25. Morning heart rate

<sub>In the prototype: <span dir="rtl">ضربان صبحگاهی</span></sub>

<img src="img/idea-025.webp" width="260" alt="Sample screen for idea 25: Morning heart rate">

- **What it does:** One number each morning before getting up. The trend sits next to sleep and training.
- **How it could work:** Typed in by hand, shown as a simple line.
- **Keep in mind:** One high morning means little. Show the trend only, with no alarm.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-26"></a>

### 26. Installable version for Apple Health and Health Connect

<sub>In the prototype: <span dir="rtl">نسخهٔ نصبی برای Apple Health و Health Connect</span></sub>

<img src="img/idea-026.webp" width="260" alt="Sample screen for idea 26: Installable version for Apple Health and Health Connect">

- **What it does:** A native shell around the web app that reads heart rate automatically.
- **How it could work:** A wrapper such as Capacitor with a health plugin. The web version stays as it is.
- **Why it needs a decision:** A web app cannot read Apple Health or Health Connect. A native app means stores, a yearly Apple fee, reviews and more upkeep, which clashes with "plain files, no build step".
- **Effort:** Hard · **Needs a decision**

[Back to the list](#all-sections)

<a id="section-motion"></a>

## Moving exercises and learning the right form

Ideas 27 to 42.

<a id="idea-27"></a>

### 27. Play the two pictures back and forth

<sub>In the prototype: <span dir="rtl">پخش رفت‌وبرگشت دو تصویر</span></sub>

<img src="img/idea-027.webp" width="260" alt="Sample screen for idea 27: Play the two pictures back and forth">

- **What it does:** The start and end pictures alternate, so you see a movement.
- **How it could work:** 898 of the 918 exercises already have two pictures. A small cross-fade is enough and needs no new files.
- **Keep in mind:** The cheapest way to make almost the whole library move. Respect the phone's "reduce motion" setting.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-28"></a>

### 28. A third picture for smoother movement

<sub>In the prototype: <span dir="rtl">تصویر سوم برای حرکت نرم‌تر</span></sub>

<img src="img/idea-028.webp" width="260" alt="Sample screen for idea 28: A third picture for smoother movement">

- **What it does:** A middle picture between start and end.
- **How it could work:** The Workout Guide drawings used in the app also have a middle frame for many exercises.
- **Keep in mind:** Same licence as the current drawings (CC BY-SA 4.0), and every new drawing must be listed in `img/ex/DRAWINGS.md`.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-29"></a>

### 29. Slow motion and pause

<sub>In the prototype: <span dir="rtl">پخش آهسته و توقف</span></sub>

<img src="img/idea-029.webp" width="260" alt="Sample screen for idea 29: Slow motion and pause">

- **What it does:** One tap pauses, one tap plays at half speed.
- **How it could work:** Two buttons and a slider under the moving picture.
- **Keep in mind:** Buttons at least 48 px, usable with one hand.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-30"></a>

### 30. The right cue at the right moment

<sub>In the prototype: <span dir="rtl">نکتهٔ درست در لحظهٔ درست</span></sub>

<img src="img/idea-030.webp" width="260" alt="Sample screen for idea 30: The right cue at the right moment">

- **What it does:** The tip changes with the movement. Down: "knees in line with the toes". Up: "push through the whole foot".
- **How it could work:** Each cue is linked to a phase: start, down, bottom, up.
- **Keep in mind:** Existing cues must be sorted by phase for each exercise.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-31"></a>

### 31. Tempo

<sub>In the prototype: <span dir="rtl">ریتم حرکت</span></sub>

<img src="img/idea-031.webp" width="260" alt="Sample screen for idea 31: Tempo">

- **What it does:** A count on the picture, for example 3 seconds down, 1 pause, 2 up.
- **How it could work:** The animation speed follows the tempo.
- **Keep in mind:** Show it as an example for learning, not as the one correct tempo.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-32"></a>

### 32. Breathing sign

<sub>In the prototype: <span dir="rtl">علامت دم و بازدم</span></sub>

<img src="img/idea-032.webp" width="260" alt="Sample screen for idea 32: Breathing sign">

- **What it does:** A small sign says when to breathe in and when to breathe out.
- **How it could work:** Tied to the same phases as the cues.
- **Keep in mind:** People with high blood pressure or heart problems should ask a doctor about breathing under heavy load.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-33"></a>

### 33. Right and wrong side by side

<sub>In the prototype: <span dir="rtl">درست و غلط کنار هم</span></sub>

<img src="img/idea-033.webp" width="260" alt="Sample screen for idea 33: Right and wrong side by side">

- **What it does:** The common mistake next to the correct form: knees falling in, a rounded back, elbows too wide.
- **How it could work:** With the 3D body, a mistake is a second set of joint targets. The prototype has one for each of its ten exercises.
- **Keep in mind:** Always mark the wrong one with a border and the word "mistake", so nobody copies it.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-34"></a>

### 34. Path of the weight

<sub>In the prototype: <span dir="rtl">فلش مسیر حرکت</span></sub>

<img src="img/idea-034.webp" width="260" alt="Sample screen for idea 34: Path of the weight">

- **What it does:** A line shows the path of the bar, dumbbell or handle.
- **How it could work:** Drawn from the hand position across the repetition.
- **Keep in mind:** Works best from the side.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-35"></a>

### 35. Where should you feel it?

<sub>In the prototype: <span dir="rtl">کجا باید حسش کنی؟</span></sub>

<img src="img/idea-035.webp" width="260" alt="Sample screen for idea 35: Where should you feel it?">

- **What it does:** Shows the right place to feel the effort, and the wrong place that means stop.
- **How it could work:** Example, Romanian deadlift: hamstrings and glutes are right, lower back pain means stop.
- **Keep in mind:** Safety text, so it needs a careful check.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-36"></a>

### 36. Smooth line animation

<sub>In the prototype: <span dir="rtl">انیمیشن خطی روان</span></sub>

<img src="img/idea-036.webp" width="260" alt="Sample screen for idea 36: Smooth line animation">

- **What it does:** A simple line figure with real joints for about 50 common exercises.
- **How it could work:** Drawn as SVG from joint angles. Very small files, fully offline.
- **Keep in mind:** An alternative to the 3D body, not an addition: pick one.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-37"></a>

### 37. Two camera angles

<sub>In the prototype: <span dir="rtl">دو زاویهٔ دید</span></sub>

<img src="img/idea-037.webp" width="260" alt="Sample screen for idea 37: Two camera angles">

- **What it does:** Side and front view.
- **How it could work:** Free with the 3D body. With drawings, each angle has to be drawn.
- **Keep in mind:** Knees falling in can only be seen from the front.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-38"></a>

### 38. Your own short video

<sub>In the prototype: <span dir="rtl">ویدئوی کوتاه خودتان</span></sub>

<img src="img/idea-038.webp" width="260" alt="Sample screen for idea 38: Your own short video">

- **What it does:** A few silent seconds that you film in the gym, best with a trainer watching.
- **How it could work:** Stored on the phone only, linked to the exercise.
- **Keep in mind:** Video takes a lot of storage, and other people in the gym must not be in it.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-39"></a>

### 39. "Do it with me" mode

<sub>In the prototype: <span dir="rtl">حالت «با من انجام بده»</span></sub>

<img src="img/idea-039.webp" width="260" alt="Sample screen for idea 39: "Do it with me" mode">

- **What it does:** A full-screen moving picture that counts the reps, for home and bodyweight training.
- **How it could work:** The animation loops and a large counter goes up with every repetition.
- **Keep in mind:** Voice count is optional, because sound stops on a locked iPhone.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-40"></a>

### 40. Compare with your own video

<sub>In the prototype: <span dir="rtl">مقایسه با فیلم خودت</span></sub>

<img src="img/idea-040.webp" width="260" alt="Sample screen for idea 40: Compare with your own video">

- **What it does:** Your set next to the correct form, playing together.
- **How it could work:** Pick a video from the phone and line up the start with a slider.
- **Keep in mind:** The video is not uploaded and not analysed.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-41"></a>

### 41. Count reps with the camera

<sub>In the prototype: <span dir="rtl">شمارش تکرار با دوربین</span></sub>

<img src="img/idea-041.webp" width="260" alt="Sample screen for idea 41: Count reps with the camera">

- **What it does:** The phone finds your joints and counts.
- **How it could work:** The same pose model as idea 3, counting each time a joint angle passes two limits.
- **Why it needs a decision:** Experimental. It drains the battery and miscounts, so the user can always correct the number, and it must not judge form.
- **Effort:** Hard · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-42"></a>

### 42. No-motion mode

<sub>In the prototype: <span dir="rtl">حالت بدون حرکت</span></sub>

<img src="img/idea-042.webp" width="260" alt="Sample screen for idea 42: No-motion mode">

- **What it does:** With "reduce motion" on, or on a weak connection, the still pictures are shown.
- **How it could work:** Reads the phone setting `prefers-reduced-motion`.
- **Keep in mind:** Must be part of every idea in this section from the first day.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="section-food"></a>

## Food and diet

Ideas 43 to 71.

<a id="idea-43"></a>

### 43. Daily food diary

<sub>In the prototype: <span dir="rtl">دفتر غذای روزانه</span></sub>

<img src="img/idea-043.webp" width="260" alt="Sample screen for idea 43: Daily food diary">

- **What it does:** Breakfast, lunch, dinner and snacks, logged in seconds.
- **How it could work:** A new store in the local database with one record per meal.
- **Keep in mind:** The base for most ideas below. Must be easy to hide for people who only want training.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-44"></a>

### 44. Offline food search

<sub>In the prototype: <span dir="rtl">جست‌وجوی غذا، آفلاین</span></sub>

<img src="img/idea-044.webp" width="260" alt="Sample screen for idea 44: Offline food search">

- **What it does:** A list of simple foods with calories, protein, carbs and fat, stored on the phone.
- **How it could work:** Start from USDA FoodData Central (public domain, CC0), cut down to a few hundred common foods.
- **Keep in mind:** Names need translation into Farsi and Italian.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-45"></a>

### 45. Iranian dishes

<sub>In the prototype: <span dir="rtl">غذاهای ایرانی</span></sub>

<img src="img/idea-045.webp" width="260" alt="Sample screen for idea 45: Iranian dishes">

- **What it does:** Ghormeh sabzi, gheymeh, adas polo, kebab, soups and breads.
- **How it could work:** Calculate each dish from a standard recipe, because ready-made databases usually miss them.
- **Keep in mind:** Home recipes differ a lot, especially in oil, so show a range.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-46"></a>

### 46. Household measures

<sub>In the prototype: <span dir="rtl">اندازه‌های خانگی</span></sub>

<img src="img/idea-046.webp" width="260" alt="Sample screen for idea 46: Household measures">

- **What it does:** Spatula, glass, spoon and palm instead of grams.
- **How it could work:** Each food stores the weight of a few household measures.
- **Keep in mind:** Most people have no kitchen scale. Label the measures as approximate.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-47"></a>

### 47. Barcode scan

<sub>In the prototype: <span dir="rtl">اسکن بارکد</span></sub>

<img src="img/idea-047.webp" width="260" alt="Sample screen for idea 47: Barcode scan">

- **What it does:** Read a packaged product from its barcode.
- **How it could work:** Open Food Facts for the data. Some Android browsers can read barcodes themselves; iPhone needs an extra library.
- **Keep in mind:** Needs internet the first time. The ODbL licence asks for credit and the same licence for a derived database.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-48"></a>

### 48. Today's protein bar

<sub>In the prototype: <span dir="rtl">نوار پروتئین امروز</span></sub>

<img src="img/idea-048.webp" width="260" alt="Sample screen for idea 48: Today's protein bar">

- **What it does:** One bar: how much protein so far today.
- **How it could work:** The sum of today's meals against a target that the user enters.
- **Keep in mind:** The simplest useful number for strength training. Needs no calories.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-49"></a>

### 49. Protein guide

<sub>In the prototype: <span dir="rtl">راهنمای پروتئین</span></sub>

<img src="img/idea-049.webp" width="260" alt="Sample screen for idea 49: Protein guide">

- **What it does:** Shows a daily range for the body weight, with its source and a plain explanation.
- **How it could work:** 1.6 to 2.2 g per kg per day for people who lift, based on Morton et al. 2018. For 75 kg that is 120 to 165 g.
- **Why it needs a decision:** Close to advice. Show a general range, and tell people with kidney disease to ask a doctor first.
- **Effort:** Easy · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-50"></a>

### 50. Calories and macros, optional

<sub>In the prototype: <span dir="rtl">کالری و درشت‌مغذی‌ها، اختیاری</span></sub>

<img src="img/idea-050.webp" width="260" alt="Sample screen for idea 50: Calories and macros, optional">

- **What it does:** Hidden by default. Each person switches on what they want to see.
- **How it could work:** Three switches in settings: protein, calories, carbs and fat.
- **Keep in mind:** Counting is stressful for some people, so off is the right default.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-51"></a>

### 51. Estimate of daily energy need

<sub>In the prototype: <span dir="rtl">تخمین نیاز انرژی</span></sub>

<img src="img/idea-051.webp" width="260" alt="Sample screen for idea 51: Estimate of daily energy need">

- **What it does:** A range such as 2100 to 2500 kcal, never one exact number.
- **How it could work:** A standard formula with weight, height, age, sex and activity, shown as a band.
- **Why it needs a decision:** Must fit the "no fake precision" rule. Not for pregnant people, teenagers or anyone with a history of an eating disorder.
- **Effort:** Medium · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-52"></a>

### 52. Food goal

<sub>In the prototype: <span dir="rtl">هدف غذایی</span></sub>

<img src="img/idea-052.webp" width="260" alt="Sample screen for idea 52: Food goal">

- **What it does:** Keep weight, build muscle or lose weight slowly.
- **How it could work:** Only changes which bars are shown.
- **Why it needs a decision:** The user chooses, never the app. No fast weight-loss option.
- **Effort:** Medium · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-53"></a>

### 53. Log again with one tap

<sub>In the prototype: <span dir="rtl">ثبت دوباره با یک لمس</span></sub>

<img src="img/idea-053.webp" width="260" alt="Sample screen for idea 53: Log again with one tap">

- **What it does:** Foods you eat often stay at the top.
- **How it could work:** Sort by how often and how recently they were logged.
- **Keep in mind:** Small, and it makes the diary quick enough to keep using.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-54"></a>

### 54. Saved meals

<sub>In the prototype: <span dir="rtl">وعده‌های ذخیره‌شده</span></sub>

<img src="img/idea-054.webp" width="260" alt="Sample screen for idea 54: Saved meals">

- **What it does:** "My usual breakfast" is built once and logged with one tap.
- **How it could work:** A meal is a named list of foods with amounts.
- **Keep in mind:** Works like the saved exercises that exist now.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-55"></a>

### 55. Copy from yesterday

<sub>In the prototype: <span dir="rtl">کپی از دیروز</span></sub>

<img src="img/idea-055.webp" width="260" alt="Sample screen for idea 55: Copy from yesterday">

- **What it does:** Bring over the whole day or one meal.
- **How it could work:** One button on an empty day.
- **Keep in mind:** Show "Undo" after copying.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-56"></a>

### 56. Water

<sub>In the prototype: <span dir="rtl">ثبت آب</span></sub>

<img src="img/idea-056.webp" width="260" alt="Sample screen for idea 56: Water">

- **What it does:** Glasses of water, one tap each.
- **How it could work:** A counter per day.
- **Keep in mind:** No fixed "eight glasses" rule. Needs differ.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-57"></a>

### 57. Caffeine and its time

<sub>In the prototype: <span dir="rtl">کافئین و ساعتش</span></sub>

<img src="img/idea-057.webp" width="260" alt="Sample screen for idea 57: Caffeine and its time">

- **What it does:** Log when you had coffee or tea.
- **How it could work:** Shown next to the sleep note, so people can see their own pattern.
- **Keep in mind:** No conclusion by the app.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-58"></a>

### 58. Fruit and vegetables today

<sub>In the prototype: <span dir="rtl">میوه و سبزی امروز</span></sub>

<img src="img/idea-058.webp" width="260" alt="Sample screen for idea 58: Fruit and vegetables today">

- **What it does:** Count portions, without grams or calories.
- **How it could work:** Five ticks.
- **Keep in mind:** A gentle option for beginners.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-59"></a>

### 59. Sample meal plans

<sub>In the prototype: <span dir="rtl">نمونه برنامهٔ غذایی</span></sub>

<img src="img/idea-059.webp" width="260" alt="Sample screen for idea 59: Sample meal plans">

- **What it does:** A few ready weeks: normal, vegetarian and low-cost.
- **How it could work:** Shipped as data, like the example training plans.
- **Why it needs a decision:** A dietitian must approve them before release. They are examples, not a prescription.
- **Effort:** Hard · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-60"></a>

### 60. Type of diet

<sub>In the prototype: <span dir="rtl">نوع رژیم</span></sub>

<img src="img/idea-060.webp" width="260" alt="Sample screen for idea 60: Type of diet">

- **What it does:** Vegetarian, vegan, halal, gluten-free, lactose-free.
- **How it could work:** Tags on foods and recipes, used as a filter.
- **Keep in mind:** Tags can be wrong for packaged food. For allergies and coeliac disease, the label decides.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-61"></a>

### 61. Food allergy warning

<sub>In the prototype: <span dir="rtl">هشدار حساسیت غذایی</span></sub>

<img src="img/idea-061.webp" width="260" alt="Sample screen for idea 61: Food allergy warning">

- **What it does:** Foods with your allergen get a warning mark.
- **How it could work:** The user picks allergens and each food lists its main ones.
- **Keep in mind:** Never write "safe". Always add "read the product label too".
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-62"></a>

### 62. Simple high-protein recipes

<sub>In the prototype: <span dir="rtl">دستورهای ساده و پرپروتئین</span></sub>

<img src="img/idea-062.webp" width="260" alt="Sample screen for idea 62: Simple high-protein recipes">

- **What it does:** Meals under 20 minutes with cheap, common ingredients.
- **How it could work:** About 30 recipes shipped with the app.
- **Keep in mind:** Write our own recipes, or use ones with a free licence.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-63"></a>

### 63. Recipe calculator

<sub>In the prototype: <span dir="rtl">ماشین‌حساب دستور غذا</span></sub>

<img src="img/idea-063.webp" width="260" alt="Sample screen for idea 63: Recipe calculator">

- **What it does:** Enter the ingredients and the number of portions to see the values per portion.
- **How it could work:** The sum of the ingredients divided by the portions.
- **Keep in mind:** Depends on the food list (idea 44).
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-64"></a>

### 64. Weekly meal planner

<sub>In the prototype: <span dir="rtl">برنامهٔ هفتگی وعده‌ها</span></sub>

<img src="img/idea-064.webp" width="260" alt="Sample screen for idea 64: Weekly meal planner">

- **What it does:** Plan the meals of the week next to the training days.
- **How it could work:** A table with seven days. Training days are marked from the plan.
- **Keep in mind:** No automatic suggestion of meals.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-65"></a>

### 65. Automatic shopping list

<sub>In the prototype: <span dir="rtl">فهرست خرید خودکار</span></sub>

<img src="img/idea-065.webp" width="260" alt="Sample screen for idea 65: Automatic shopping list">

- **What it does:** Built from the weekly plan, ticked off while shopping.
- **How it could work:** Adds up the same ingredients across the week.
- **Keep in mind:** Depends on the meal planner (idea 64).
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-66"></a>

### 66. Cooking for several days

<sub>In the prototype: <span dir="rtl">آشپزی برای چند روز</span></sub>

<img src="img/idea-066.webp" width="260" alt="Sample screen for idea 66: Cooking for several days">

- **What it does:** Works out the amounts for a few days and says what to freeze.
- **How it could work:** Recipe × number of days, plus a storage note per dish.
- **Keep in mind:** Storage times are food safety, so take them from an official source.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-67"></a>

### 67. Food before and after training

<sub>In the prototype: <span dir="rtl">غذای قبل و بعد از تمرین</span></sub>

<img src="img/idea-067.webp" width="260" alt="Sample screen for idea 67: Food before and after training">

- **What it does:** One short page with a few simple examples.
- **How it could work:** Static text.
- **Keep in mind:** No magic meals and no "30-minute window" claims.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-68"></a>

### 68. Fasting and Ramadan mode

<sub>In the prototype: <span dir="rtl">حالت روزه و رمضان</span></sub>

<img src="img/idea-068.webp" width="260" alt="Sample screen for idea 68: Fasting and Ramadan mode">

- **What it does:** Meals follow suhoor and iftar, with the training time next to them.
- **How it could work:** Sunrise and sunset can be calculated on the phone from the city.
- **Keep in mind:** Religious times differ between calendars, so let people correct them. People who are ill or take medicine should ask a doctor about fasting.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-69"></a>

### 69. No-numbers mode

<sub>In the prototype: <span dir="rtl">حالت بدون عدد</span></sub>

<img src="img/idea-069.webp" width="260" alt="Sample screen for idea 69: No-numbers mode">

- **What it does:** Three ticks only: protein, vegetables, water.
- **How it could work:** Replaces the numbers on the food screen. The prototype has a switch for it.
- **Keep in mind:** The simplest and healthiest first version of the food section.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-70"></a>

### 70. Photo diary of meals

<sub>In the prototype: <span dir="rtl">دفتر عکس غذا</span></sub>

<img src="img/idea-070.webp" width="260" alt="Sample screen for idea 70: Photo diary of meals">

- **What it does:** A photo instead of numbers.
- **How it could work:** Small compressed photos, stored on the phone only.
- **Keep in mind:** No calorie guess from the photo: that needs a server and is unreliable.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-71"></a>

### 71. Supplement notes

<sub>In the prototype: <span dir="rtl">یادداشت مکمل‌ها</span></sub>

<img src="img/idea-071.webp" width="260" alt="Sample screen for idea 71: Supplement notes">

- **What it does:** Write down what you take and when.
- **How it could work:** A simple list with times.
- **Keep in mind:** The app never suggests a supplement or a dose.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="section-body"></a>

## Body, sleep and how you feel

Ideas 72 to 80.

<a id="idea-72"></a>

### 72. Body weight chart

<sub>In the prototype: <span dir="rtl">نمودار وزن بدن</span></sub>

<img src="img/idea-072.webp" width="260" alt="Sample screen for idea 72: Body weight chart">

- **What it does:** Your weight with a weekly average.
- **How it could work:** Dots for the days, a line for the average.
- **Keep in mind:** The average stops people from worrying about daily ups and downs.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-73"></a>

### 73. Body measurements

<sub>In the prototype: <span dir="rtl">اندازه‌های بدن</span></sub>

<img src="img/idea-073.webp" width="260" alt="Sample screen for idea 73: Body measurements">

- **What it does:** Arm, chest, waist and thigh, with a simple chart.
- **How it could work:** One entry per date. Any field can stay empty.
- **Keep in mind:** Add one line on how to measure at the same spot each time.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-74"></a>

### 74. Progress photos

<sub>In the prototype: <span dir="rtl">عکس پیشرفت</span></sub>

<img src="img/idea-074.webp" width="260" alt="Sample screen for idea 74: Progress photos">

- **What it does:** Compare two dates side by side.
- **How it could work:** Stored on the phone, with a faint outline to line up the pose.
- **Keep in mind:** Very private. Needs a warning that backups contain the photos (see idea 125).
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-75"></a>

### 75. Sleep log

<sub>In the prototype: <span dir="rtl">ثبت خواب</span></sub>

<img src="img/idea-075.webp" width="260" alt="Sample screen for idea 75: Sleep log">

- **What it does:** Hours of sleep and a simple rating.
- **How it could work:** Typed in by hand, shown per week.
- **Keep in mind:** No sleep score.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-76"></a>

### 76. How do you feel today?

<sub>In the prototype: <span dir="rtl">حال امروز</span></sub>

<img src="img/idea-076.webp" width="260" alt="Sample screen for idea 76: How do you feel today?">

- **What it does:** One tap before training: tired, normal, full of energy.
- **How it could work:** If you tap "tired", the short version of the workout is offered.
- **Keep in mind:** An offer, never a change to the plan. The short version already exists.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-77"></a>

### 77. Rest day

<sub>In the prototype: <span dir="rtl">روز استراحت</span></sub>

<img src="img/idea-077.webp" width="260" alt="Sample screen for idea 77: Rest day">

- **What it does:** A calm screen for days without training: walk, stretch, water.
- **How it could work:** Shown on Home when the plan has no workout that day.
- **Keep in mind:** No streaks and no guilt.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-78"></a>

### 78. Steps and walks by hand

<sub>In the prototype: <span dir="rtl">ثبت دستی قدم و پیاده‌روی</span></sub>

<img src="img/idea-078.webp" width="260" alt="Sample screen for idea 78: Steps and walks by hand">

- **What it does:** Enter steps or a walk yourself.
- **How it could work:** A number per day.
- **Keep in mind:** A web app cannot read the phone's step counter.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-79"></a>

### 79. Menstrual cycle notes

<sub>In the prototype: <span dir="rtl">یادداشت چرخهٔ ماهانه</span></sub>

<img src="img/idea-079.webp" width="260" alt="Sample screen for idea 79: Menstrual cycle notes">

- **What it does:** Optional and private, so a person can see their own energy pattern.
- **How it could work:** Off until switched on. Dates and a short note.
- **Keep in mind:** Very sensitive. Keep it out of shared files and ask before putting it in a backup. No predictions and no training advice.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-80"></a>

### 80. Pain map

<sub>In the prototype: <span dir="rtl">نقشهٔ دردها</span></sub>

<img src="img/idea-080.webp" width="260" alt="Sample screen for idea 80: Pain map">

- **What it does:** The "Felt pain?" notes collected on the body map.
- **How it could work:** Uses the notes the app already saves, by body area.
- **Keep in mind:** If the same area comes back for weeks, suggest seeing a doctor. No diagnosis.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="section-workout"></a>

## During the workout

Ideas 81 to 92.

<a id="idea-81"></a>

### 81. How many more reps could you do?

<sub>In the prototype: <span dir="rtl">چند تکرار دیگر می‌توانستی؟</span></sub>

<img src="img/idea-081.webp" width="260" alt="Sample screen for idea 81: How many more reps could you do?">

- **What it does:** Optional reps in reserve (RIR) for each set.
- **How it could work:** A row of numbers, 0 to 4+, after the tick.
- **Keep in mind:** Planned in `DESIGN.md` but not built yet. Off by default, because beginners guess it badly.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-82"></a>

### 82. Types of set

<sub>In the prototype: <span dir="rtl">انواع ست</span></sub>

<img src="img/idea-082.webp" width="260" alt="Sample screen for idea 82: Types of set">

- **What it does:** Drop sets and "as many as possible", each with its own label.
- **How it could work:** A type field on each set.
- **Keep in mind:** Decide how these sets count in the weekly total.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-83"></a>

### 83. Different sets in one exercise

<sub>In the prototype: <span dir="rtl">ست‌های متفاوت در برنامه</span></sub>

<img src="img/idea-083.webp" width="260" alt="Sample screen for idea 83: Different sets in one exercise">

- **What it does:** For example 10 reps, then 8, then 6.
- **How it could work:** The plan stores a list of sets instead of "3 × 10".
- **Keep in mind:** Changes the plan format, so share links and backups must still read the old one.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-84"></a>

### 84. Pounds

<sub>In the prototype: <span dir="rtl">واحد پوند</span></sub>

<img src="img/idea-084.webp" width="260" alt="Sample screen for idea 84: Pounds">

- **What it does:** For gyms with weights in pounds.
- **How it could work:** Save in kilograms and convert only for display and typing.
- **Keep in mind:** The plate helper needs its own list of pound plates.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-85"></a>

### 85. Per hand or total?

<sub>In the prototype: <span dir="rtl">هر دست یا مجموع؟</span></sub>

<img src="img/idea-085.webp" width="260" alt="Sample screen for idea 85: Per hand or total?">

- **What it does:** You choose how you write dumbbell weights.
- **How it could work:** One setting, shown as a small label next to the weight.
- **Keep in mind:** It also prevents wrong numbers when importing from Hevy and Strong.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-86"></a>

### 86. Log everything like last time

<sub>In the prototype: <span dir="rtl">ثبت همه مثل دفعهٔ قبل</span></sub>

<img src="img/idea-086.webp" width="260" alt="Sample screen for idea 86: Log everything like last time">

- **What it does:** One button fills all sets of an exercise with the last session's numbers.
- **How it could work:** Copies weight and reps. The user still ticks each set.
- **Keep in mind:** No automatic increase, because that would be coaching.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-87"></a>

### 87. Log by voice

<sub>In the prototype: <span dir="rtl">ثبت با صدا</span></sub>

<img src="img/idea-087.webp" width="260" alt="Sample screen for idea 87: Log by voice">

- **What it does:** "Forty kilos, ten reps."
- **How it could work:** The browser's speech recognition fills the fields and the user confirms.
- **Why it needs a decision:** Many browsers send the voice to a server, so it must be opt-in and say so. Gyms are loud.
- **Effort:** Hard · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-88"></a>

### 88. Special number keypad

<sub>In the prototype: <span dir="rtl">صفحه‌کلید عدد مخصوص</span></sub>

<img src="img/idea-088.webp" width="260" alt="Sample screen for idea 88: Special number keypad">

- **What it does:** Large digits and a +2.5 button.
- **How it could work:** An own keypad instead of the phone keyboard.
- **Keep in mind:** Persian digits are not read correctly now, so part of this is a bug fix. Do that part first.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-89"></a>

### 89. Extra large view

<sub>In the prototype: <span dir="rtl">نمای خیلی بزرگ</span></sub>

<img src="img/idea-089.webp" width="260" alt="Sample screen for idea 89: Extra large view">

- **What it does:** Only the current exercise, weight and reps, readable from a distance.
- **How it could work:** A full-screen mode of the workout page.
- **Keep in mind:** Good together with the screen staying on.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-90"></a>

### 90. The machine is busy

<sub>In the prototype: <span dir="rtl">دستگاه شلوغ است</span></sub>

<img src="img/idea-090.webp" width="260" alt="Sample screen for idea 90: The machine is busy">

- **What it does:** One tap: move this exercise to the end, or use an alternative for the same muscle.
- **How it could work:** Uses the alternatives list the app already has.
- **Keep in mind:** Changes today only, not the plan.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-91"></a>

### 91. Time left in the workout

<sub>In the prototype: <span dir="rtl">زمان باقی‌ماندهٔ تمرین</span></sub>

<img src="img/idea-091.webp" width="260" alt="Sample screen for idea 91: Time left in the workout">

- **What it does:** "About 25 minutes left", based on your own pace.
- **How it could work:** Remaining sets × your average time per set, including rest.
- **Keep in mind:** Round to five minutes.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-92"></a>

### 92. Spoken rest announcement

<sub>In the prototype: <span dir="rtl">اعلام صوتی استراحت</span></sub>

<img src="img/idea-092.webp" width="260" alt="Sample screen for idea 92: Spoken rest announcement">

- **What it does:** Optional: "Rest is over, next: leg press".
- **How it could work:** The interval timer already speaks. This adds it to the rest timer.
- **Keep in mind:** IPhone stops the sound when the screen is locked.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="section-plan"></a>

## Training plan

Ideas 93 to 100.

<a id="idea-93"></a>

### 93. Find a plan with three questions

<sub>In the prototype: <span dir="rtl">پیدا کردن برنامه با سه سؤال</span></sub>

<img src="img/idea-093.webp" width="260" alt="Sample screen for idea 93: Find a plan with three questions">

- **What it does:** How many days, how much time, which equipment.
- **How it could work:** Filters the ready-made plans.
- **Keep in mind:** It only filters. It does not build a plan, which keeps to "guide, not coach".
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-94"></a>

### 94. Light week

<sub>In the prototype: <span dir="rtl">هفتهٔ سبک</span></sub>

<img src="img/idea-094.webp" width="260" alt="Sample screen for idea 94: Light week">

- **What it does:** The user decides when, and the plan shows fewer sets that week.
- **How it could work:** A switch for the week that lowers the shown sets.
- **Keep in mind:** The app never says "you need a light week".
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-95"></a>

### 95. Plan over several weeks

<sub>In the prototype: <span dir="rtl">برنامهٔ چندهفته‌ای</span></sub>

<img src="img/idea-095.webp" width="260" alt="Sample screen for idea 95: Plan over several weeks">

- **What it does:** Different sets and reps per week, with "week 3 of 8".
- **How it could work:** The plan stores blocks of weeks.
- **Keep in mind:** A larger change to the plan format. Do idea 83 first.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-96"></a>

### 96. Adjustable short version

<sub>In the prototype: <span dir="rtl">نسخهٔ کوتاه قابل تنظیم</span></sub>

<img src="img/idea-096.webp" width="260" alt="Sample screen for idea 96: Adjustable short version">

- **What it does:** Choose which exercises stay on a day with little time.
- **How it could work:** A mark on each exercise in the plan editor.
- **Keep in mind:** The short version exists now, but the user cannot choose what stays.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-97"></a>

### 97. Travel and home mode

<sub>In the prototype: <span dir="rtl">حالت سفر و خانه</span></sub>

<img src="img/idea-097.webp" width="260" alt="Sample screen for idea 97: Travel and home mode">

- **What it does:** A machine-free alternative for each exercise, which the user confirms.
- **How it could work:** Uses the alternatives list, filtered by equipment.
- **Keep in mind:** For today or this week. The original plan stays.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-98"></a>

### 98. Did not make it today

<sub>In the prototype: <span dir="rtl">امروز نرسیدم</span></sub>

<img src="img/idea-098.webp" width="260" alt="Sample screen for idea 98: Did not make it today">

- **What it does:** One tap moves the workout to tomorrow.
- **How it could work:** Keeps the order of the days and only moves the next one.
- **Keep in mind:** No red "missed" marks.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-99"></a>

### 99. Print and PDF

<sub>In the prototype: <span dir="rtl">چاپ و PDF</span></sub>

<img src="img/idea-099.webp" width="260" alt="Sample screen for idea 99: Print and PDF">

- **What it does:** A clean page to print or send to a trainer.
- **How it could work:** A print style, using the phone's own "Save as PDF".
- **Keep in mind:** No library needed.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-100"></a>

### 100. Go back to an older version of the plan

<sub>In the prototype: <span dir="rtl">برگشت به نسخهٔ قبلی برنامه</span></sub>

<img src="img/idea-100.webp" width="260" alt="Sample screen for idea 100: Go back to an older version of the plan">

- **What it does:** Bring back last week's plan if you broke it.
- **How it could work:** Save a copy at each edit and keep the last ten.
- **Keep in mind:** Must not touch the workout history.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="section-progress"></a>

## Progress

Ideas 101 to 108.

<a id="idea-101"></a>

### 101. Personal best

<sub>In the prototype: <span dir="rtl">رکورد شخصی</span></sub>

<img src="img/idea-101.webp" width="260" alt="Sample screen for idea 101: Personal best">

- **What it does:** One quiet line: "Best so far: 60 kg × 8".
- **How it could work:** Calculated from the history of the exercise.
- **Keep in mind:** No fireworks, and nothing during the workout.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-102"></a>

### 102. Trend per muscle

<sub>In the prototype: <span dir="rtl">روند هر عضله</span></sub>

<img src="img/idea-102.webp" width="260" alt="Sample screen for idea 102: Trend per muscle">

- **What it does:** Weekly sets of each muscle over eight weeks.
- **How it could work:** The weekly count the app has now, for more weeks.
- **Keep in mind:** More is not always better, so do not colour it good or bad.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-103"></a>

### 103. Month calendar

<sub>In the prototype: <span dir="rtl">تقویم ماه</span></sub>

<img src="img/idea-103.webp" width="260" alt="Sample screen for idea 103: Month calendar">

- **What it does:** Training days marked on a calendar.
- **How it could work:** Tap a day to open the workout.
- **Keep in mind:** No streak counter.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-104"></a>

### 104. Compare two sessions

<sub>In the prototype: <span dir="rtl">مقایسهٔ دو جلسه</span></sub>

<img src="img/idea-104.webp" width="260" alt="Sample screen for idea 104: Compare two sessions">

- **What it does:** The same training day, this week next to last week.
- **How it could work:** A table with one line per set.
- **Keep in mind:** Show both numbers and leave the judgement to the user.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-105"></a>

### 105. Month and year review

<sub>In the prototype: <span dir="rtl">مرور ماه و سال</span></sub>

<img src="img/idea-105.webp" width="260" alt="Sample screen for idea 105: Month and year review">

- **What it does:** How many workouts, how many hours, which exercise most.
- **How it could work:** A summary of the local history.
- **Keep in mind:** Stays on the phone unless the user shares it.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-106"></a>

### 106. Personal goal

<sub>In the prototype: <span dir="rtl">هدف شخصی</span></sub>

<img src="img/idea-106.webp" width="260" alt="Sample screen for idea 106: Personal goal">

- **What it does:** You write it: "5 pull-ups by Nowruz" (Persian New Year).
- **How it could work:** Text plus one exercise and a number. The app shows the best so far.
- **Keep in mind:** The app never proposes a goal.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-107"></a>

### 107. Estimated one-rep maximum

<sub>In the prototype: <span dir="rtl">تخمین یک تکرار بیشینه</span></sub>

<img src="img/idea-107.webp" width="260" alt="Sample screen for idea 107: Estimated one-rep maximum">

- **What it does:** A range, for experienced users only.
- **How it could work:** Standard formulas with reps and weight, shown as a band such as 70 to 78 kg.
- **Why it needs a decision:** Must be checked against "no fake precision". Add "this is an estimate, do not test it alone".
- **Effort:** Easy · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-108"></a>

### 108. Export to a spreadsheet

<sub>In the prototype: <span dir="rtl">خروجی اکسل</span></sub>

<img src="img/idea-108.webp" width="260" alt="Sample screen for idea 108: Export to a spreadsheet">

- **What it does:** A CSV file with all workouts.
- **How it could work:** One row per set.
- **Keep in mind:** People own their data. Cheap to build.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="section-library"></a>

## Exercise library

Ideas 109 to 114.

<a id="idea-109"></a>

### 109. "Start with these"

<sub>In the prototype: <span dir="rtl">«از این‌ها شروع کن»</span></sub>

<img src="img/idea-109.webp" width="260" alt="Sample screen for idea 109: "Start with these"">

- **What it does:** About 30 basic exercises at the top of the list.
- **How it could work:** A hand-picked list, shown before the rest.
- **Keep in mind:** A beginner should not have to choose from 918 names.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-110"></a>

### 110. Safety notes for every exercise

<sub>In the prototype: <span dir="rtl">ایمنی برای همهٔ حرکت‌ها</span></sub>

<img src="img/idea-110.webp" width="260" alt="Sample screen for idea 110: Safety notes for every exercise">

- **What it does:** 725 exercises have no safety note yet.
- **How it could work:** First mark the risky ones "only with a trainer", then write the notes in batches.
- **Keep in mind:** The biggest gap in the content. Accurate and careful text matters more than speed.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="idea-111"></a>

### 111. Compare two exercises

<sub>In the prototype: <span dir="rtl">مقایسهٔ دو حرکت</span></sub>

<img src="img/idea-111.webp" width="260" alt="Sample screen for idea 111: Compare two exercises">

- **What it does:** Side by side: muscles, difficulty, equipment, and which one is easier to start with.
- **How it could work:** Uses the existing data. Needs only a new screen.
- **Keep in mind:** "Easier to learn" must come from the existing Easier/Harder tags.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-112"></a>

### 112. QR code on the machine

<sub>In the prototype: <span dir="rtl">کد QR روی دستگاه</span></sub>

<img src="img/idea-112.webp" width="260" alt="Sample screen for idea 112: QR code on the machine">

- **What it does:** A sticker next to the machine opens its guide.
- **How it could work:** A link to the exercise page, printed as a QR code. Any phone camera opens it.
- **Keep in mind:** The gym must agree to the stickers. The code in the picture is only a drawing and cannot be scanned.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-113"></a>

### 113. Glossary

<sub>In the prototype: <span dir="rtl">واژه‌نامه</span></sub>

<img src="img/idea-113.webp" width="260" alt="Sample screen for idea 113: Glossary">

- **What it does:** Set, rep, superset, RIR and lunge, one sentence each.
- **How it could work:** A short page, plus a tap on the word where it appears.
- **Keep in mind:** Small and very useful for beginners.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-114"></a>

### 114. Photo for your own exercise

<sub>In the prototype: <span dir="rtl">عکس برای حرکت خودت</span></sub>

<img src="img/idea-114.webp" width="260" alt="Sample screen for idea 114: Photo for your own exercise">

- **What it does:** Add a photo to an exercise you made.
- **How it could work:** Compressed to about 400 px and stored on the phone.
- **Keep in mind:** Shared plans would go without the photo, because a link cannot hold it.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="section-safety"></a>

## Warm-up, stretching and safety

Ideas 115 to 118.

<a id="idea-115"></a>

### 115. 5 and 10 minute stretching

<sub>In the prototype: <span dir="rtl">کشش ۵ و ۱۰ دقیقه‌ای</span></sub>

<img src="img/idea-115.webp" width="260" alt="Sample screen for idea 115: 5 and 10 minute stretching">

- **What it does:** Short ready routines for after training or before bed.
- **How it could work:** A list of stretches with a timer, using the interval timer.
- **Keep in mind:** Slow and without pain. Say so on the first screen.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-116"></a>

### 116. Desk break

<sub>In the prototype: <span dir="rtl">تمرین پشت میز</span></sub>

<img src="img/idea-116.webp" width="260" alt="Sample screen for idea 116: Desk break">

- **What it does:** A few simple moves for neck, shoulders and back during the working day.
- **How it could work:** A two-minute routine without equipment.
- **Keep in mind:** Stop if there is dizziness or pain going into the arm.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-117"></a>

### 117. Breathing circle

<sub>In the prototype: <span dir="rtl">دایرهٔ تنفس</span></sub>

<img src="img/idea-117.webp" width="260" alt="Sample screen for idea 117: Breathing circle">

- **What it does:** A circle grows and shrinks slowly, and you breathe with it.
- **How it could work:** A small animation: 4 seconds in, 6 seconds out.
- **Keep in mind:** With "reduce motion" on, use a text count instead.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="idea-118"></a>

### 118. A few health questions at the start

<sub>In the prototype: <span dir="rtl">چند سؤال سلامت در شروع</span></sub>

<img src="img/idea-118.webp" width="260" alt="Sample screen for idea 118: A few health questions at the start">

- **What it does:** Heart problems, chest pain, dizziness, pregnancy.
- **How it could work:** Shown once. If the answer is yes: "Talk to a doctor first".
- **Keep in mind:** It must not block anyone. Answers stay on the phone. A health professional should check the wording.
- **Effort:** Easy

[Back to the list](#all-sections)

<a id="section-friends"></a>

## With friends

Ideas 119 to 121.

<a id="idea-119"></a>

### 119. Picture card of a workout

<sub>In the prototype: <span dir="rtl">کارت تصویری تمرین</span></sub>

<img src="img/idea-119.webp" width="260" alt="Sample screen for idea 119: Picture card of a workout">

- **What it does:** A clean picture of the summary for WhatsApp or Telegram.
- **How it could work:** Drawn on the phone and passed to the normal share menu.
- **Keep in mind:** The user sees the picture before sending it. No weights unless they want them.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-120"></a>

### 120. Challenge by link

<sub>In the prototype: <span dir="rtl">چالش با لینک</span></sub>

<img src="img/idea-120.webp" width="260" alt="Sample screen for idea 120: Challenge by link">

- **What it does:** "Three workouts this week".
- **How it could work:** The link holds the challenge. There is no server and no ranking.
- **Keep in mind:** Nobody can see another person's progress unless it is sent.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-121"></a>

### 121. Two people, one phone

<sub>In the prototype: <span dir="rtl">دو نفر، یک گوشی</span></sub>

<img src="img/idea-121.webp" width="260" alt="Sample screen for idea 121: Two people, one phone">

- **What it does:** Sets alternate, and each person has their own history.
- **How it could work:** Two profiles in one running workout.
- **Keep in mind:** The local database has one user now, so this touches almost every screen.
- **Effort:** Hard

[Back to the list](#all-sections)

<a id="section-data"></a>

## Language, access and data

Ideas 122 to 126.

<a id="idea-122"></a>

### 122. Buttons and menus in Farsi

<sub>In the prototype: <span dir="rtl">دکمه‌ها و منوهای فارسی</span></sub>

<img src="img/idea-122.webp" width="260" alt="Sample screen for idea 122: Buttons and menus in Farsi">

- **What it does:** Only the exercise guides are in Farsi now. The whole app would be, right to left. The same for Italian.
- **How it could work:** All interface text moves to language files, and the layout must work in both directions.
- **Why it needs a decision:** `CLAUDE.md` says the app text is in English. This changes that rule.
- **Effort:** Hard · **Needs a decision**

[Back to the list](#all-sections)

<a id="idea-123"></a>

### 123. Persian calendar and digits

<sub>In the prototype: <span dir="rtl">تاریخ شمسی و عدد فارسی</span></sub>

<img src="img/idea-123.webp" width="260" alt="Sample screen for idea 123: Persian calendar and digits">

- **What it does:** Dates in the Persian calendar, by choice.
- **How it could work:** The browser can format these dates itself.
- **Keep in mind:** Stored dates stay the same. Only the display changes.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-124"></a>

### 124. Large text and high contrast

<sub>In the prototype: <span dir="rtl">متن درشت و کنتراست بالا</span></sub>

<img src="img/idea-124.webp" width="260" alt="Sample screen for idea 124: Large text and high contrast">

- **What it does:** For people without their glasses or with weaker eyesight.
- **How it could work:** A size setting on top of the phone's own text size.
- **Keep in mind:** The workout screen has to be checked first, because it has the least room.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-125"></a>

### 125. Backup with a password

<sub>In the prototype: <span dir="rtl">پشتیبان رمزدار</span></sub>

<img src="img/idea-125.webp" width="260" alt="Sample screen for idea 125: Backup with a password">

- **What it does:** The backup file is encrypted.
- **How it could work:** The browser's built-in encryption, with a key made from the password.
- **Keep in mind:** If the password is lost, nobody can open the file. Say so before saving. Needed once body photos are stored.
- **Effort:** Medium

[Back to the list](#all-sections)

<a id="idea-126"></a>

### 126. Optional sync

<sub>In the prototype: <span dir="rtl">همگام‌سازی اختیاری</span></sub>

<img src="img/idea-126.webp" width="260" alt="Sample screen for idea 126: Optional sync">

- **What it does:** With the user's own cloud storage, without a GymPal account.
- **How it could work:** Save and load the backup file in a cloud folder the user picks.
- **Why it needs a decision:** Must be checked against "no accounts". Also needs a rule for two phones that changed the same thing.
- **Effort:** Hard · **Needs a decision**

[Back to the list](#all-sections)

## Not possible in a web app without a server

- A direct connection to Apple Health, Health Connect or the phone's step counter
- Notifications while the app is closed
- Reliable calorie estimates from a photo

## Sources

- Heart rate in the browser: [Chrome, Web Bluetooth](https://developer.chrome.com/docs/capabilities/bluetooth). Browser support, including no support in Safari on iPhone: [caniuse](https://caniuse.com/web-bluetooth)
- Watches that broadcast heart rate: [Garmin manual](https://www8.garmin.com/manuals/webhelp/GUID-EA4C028F-6CC0-4957-9BB2-20B2E5DAE9CD/EN-US/GUID-D8D363C2-0690-48D4-95E2-A3557E7D53C2.html), [Polar manual](https://support.polar.com/e_manuals/vantage-m3/polar-vantage-m3-user-manual-english/live-heart-rate-broadcasting.htm). Galaxy Watch does not seem to: [Samsung Community](https://us.community.samsung.com/t5/Galaxy-Watch/Feature-Request-Heart-Rate-Broadcasting-via-BLE-for-Galaxy-Watch/td-p/3314341) (user posts, not an official document)
- Calorie error of wrist devices: [review of 65 studies, 2022](https://pubmed.ncbi.nlm.nih.gov/35060915/). Heart rate improves the estimate: [BJSM, 2020](https://bjsm.bmj.com/content/54/6/332.abstract)
- Calories from heart rate: [Keytel et al., 2005](https://pubmed.ncbi.nlm.nih.gov/15966347/)
- Protein: [Morton et al., 2018](https://pubmed.ncbi.nlm.nih.gov/28698222/)
- Food data: [USDA FoodData Central](https://fdc.nal.usda.gov/download-datasets) (CC0), [Open Food Facts](https://wiki.openfoodfacts.org/ODBL_License) (ODbL)
- Joint detection in the browser: [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker/web_js)

## Licences

The prototype and the pictures on this page contain work by other people. See [`LICENSES.md`](LICENSES.md). If the 3D body goes into the app, the same credit and the CC BY-SA 4.0 licence are needed there too.
