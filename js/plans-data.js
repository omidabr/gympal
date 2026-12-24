// Plans: the ones you make (IndexedDB store "plans") plus the read-only examples (data/example-plans.json).
// A single workout (Dec 24, "Workouts beside the plan" in DESIGN.md) is kept in the same place: a plan with single: true and one day.
// A plan is { id, name, note, days: [{ name, items: [{ id, sets, reps, rest?, note? }] }], createdAt, updatedAt }.
import * as db from './db.js';
import * as cir from './circuit.js';

// A plan with a `code` (Pegah's, Dec 13) is sent by link (#/get/<code>) instead of being shown to everyone: it is listed only on a phone
// that added it (setting linkPlans) or uses it as its plan. `all` still has every plan, so workouts and Home keep finding it.
export async function loadAll() {
  const [mine, ex, added, chosen] = await Promise.all([db.getAll('plans').catch(() => []), fetch('./data/example-plans.json').then(r => r.json()),
    db.getSetting('linkPlans', []).catch(() => []), db.getSetting('myPlan', null).catch(() => null)]);
  mine.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const all = ex.map(p => ({ ...p, example: true }));
  const inUse = chosen === 'pegah-yoga' ? 'pegah-home' : chosen;
  const linkedAll = all.filter(p => p.code && ((added || []).includes(p.id) || inUse === p.id));
  // single workouts: your own, and ones added from a link (the board workout). One that is the plan in use stays with the plans.
  const alone = p => isSingle(p) && p.id !== inUse;
  const linked = linkedAll.filter(p => !alone(p));
  // a phone already using it (picked from Examples before Dec 13) keeps it listed even after choosing another plan
  if (linkedAll.some(p => p.id === inUse) && !(added || []).includes(inUse)) db.setSetting('linkPlans', [...(added || []), inUse]).catch(() => {});
  const examples = all.filter(p => !p.code);
  return { mine: mine.filter(p => !alone(p)), singles: [...linkedAll.filter(alone), ...mine.filter(alone)], linked, examples, all: [...mine, ...all] };
}
// one workout on its own, not a plan
export const isSingle = p => !!p && (p.days || []).length === 1 && (!!p.single || p.add === 'list');
// "Day 1 · Monday · Upper" -> "Upper"
export function dayTitle(name) {
  const t = String(name).replace(/^day\s*\d+\s*[·\-–:]?\s*/i, '').replace(/^(mon|tues|wednes|thurs|fri|satur|sun)day\s*[·\-–:]?\s*/i, '').trim();
  return t || name;
}
// the plan a link code stands for ("pegah" or its id), or null
export async function byCode(code) {
  const c = String(code || '').trim().toLowerCase();
  const ex = await fetch('./data/example-plans.json').then(r => r.json());
  const p = ex.find(x => x.code && (x.code === c || x.id === c));
  return p ? { ...p, example: true } : null;
}
export async function removeLinked(id) {
  await db.setSetting('linkPlans', (await db.getSetting('linkPlans', []).catch(() => [])).filter(x => x !== id));
  if ((await myPlanId()) === id) await db.setSetting('myPlan', null);
}
// adding a plan from its link: it is listed on this phone from now on and becomes the plan in use.
// A plan with `add: 'list'` (the board workout) is only listed: the plan in use stays (use = false).
export async function addLinked(id, use = true) {
  const added = await db.getSetting('linkPlans', []).catch(() => []);
  if (!added.includes(id)) await db.setSetting('linkPlans', [...added, id]);
  if (use) await db.setSetting('myPlan', id);
}
export async function create(name = 'My plan') {
  const p = { id: db.uid(), name, note: '', days: [{ name: 'Day 1', items: [] }], createdAt: Date.now() };
  await db.put('plans', p); return p;
}
// what a new line of a plan or workout starts with: timed moves get seconds, cardio minutes, the rest 3 × 8-12
export const newItem = x => x.log === 'time' ? { id: x.id, sets: 3, reps: '30 s', rest: 60 } : x.log === 'min' ? { id: x.id, sets: 1, reps: '10 min', rest: 0 } : { id: x.id, sets: 3, reps: '8-12', rest: 90 };
// a new single workout. day = its exercises, warm-up, timers or circuit
export async function createSingle(name, day = {}, more = {}) {
  const n = String(name || '').trim().slice(0, 60) || 'My workout';
  const { nameEn, title, extra, ...rest } = JSON.parse(JSON.stringify(day));
  const p = { id: db.uid(), name: n, note: '', single: true, ...more, days: [{ items: [], ...rest, name: n }], createdAt: Date.now() };
  await db.put('plans', p); return p;
}
// a workout added to a plan is a copy: changing one never changes the other
export function addDay(plan, single) {
  const day = JSON.parse(JSON.stringify(single.days[0])); delete day.nameEn; delete day.title;
  day.name = single.name; plan.days.push(day); return day;
}
// a workout you did (or are doing) as a day: the same exercises, sets and reps. The weights stay in History.
export function dayFrom(w, d) {
  const copy = o => JSON.parse(JSON.stringify(o)), day = { items: [] };
  const c = cir.isCircuit(w) ? cir.clean(w.circuit, id => d.byId.has(id)).circuit : null;
  if (c) { day.circuit = c; cir.sync(day); }
  else day.items = (w.items || []).filter(it => d.byId.has(it.exerciseId)).map(it => {
    const x = d.byId.get(it.exerciseId), real = it.sets.filter(s => !s.warmup), done = real.filter(s => s.done);
    const o = { ...newItem(x), sets: Math.min(12, Math.max(1, real.length)) };
    const planned = /^\d+ × (.+?)(?: · (.*))?$/.exec(it.target || '');   // it came from a plan: "3 × 8–12 · per arm"
    if (planned) { o.reps = planned[1].replace('–', '-'); if (planned[2]) o.note = planned[2]; }
    else {
      const key = x.log === 'time' ? 'sec' : x.log === 'min' ? 'min' : 'reps', n = done.map(s => Math.round(parseFloat(s[key]))).filter(v => v > 0);
      if (n.length) { const lo = Math.min(...n), hi = Math.max(...n); o.reps = key === 'reps' ? (lo === hi ? String(lo) : lo + '-' + hi) : hi + (key === 'sec' ? ' s' : ' min'); }
    }
    if (it.rest) o.rest = it.rest;
    if (it.ss) o.ss = true;
    if (it.side) o.side = 1;
    return o;
  });
  if ((w.warmup || []).length) day.warmup = w.warmup.map(({ done, ...x }) => copy(x));
  if (!c && (w.timers || []).length) day.timers = w.timers.map(({ result, ...t }) => copy(t));
  return day;
}
// "Keep this workout": it is listed under My workouts. A workout made on the spot then belongs to it.
export async function keep(w, name, d) {
  const p = await createSingle(name, dayFrom(w, d), w.home ? { home: true } : {});
  if (!w.planId) { w.planId = p.id; w.name = p.name; }
  return p;
}
export async function copyOf(example) {
  const p = JSON.parse(JSON.stringify(example)); if (isSingle(p)) p.single = true; delete p.example; delete p.tr; delete p.code; delete p.add;
  for (const d of p.days) { delete d.nameEn; delete d.title; }   // a copy keeps the language it was copied in
  p.id = db.uid(); p.name = example.name + ' (my copy)'; if (p.single) p.days[0].name = p.name; p.note = example.note || ''; p.createdAt = Date.now();   // the note (rules, tips) comes along
  await db.put('plans', p); return p;
}
export const save = p => db.put('plans', p);
export async function remove(id) {
  await db.remove('plans', id);
  if ((await myPlanId()) === id) await db.setSetting('myPlan', null);
}
// The plan in use (its id), or null for no plan. Nothing is ever picked for the user (Omid, Dec 11: "if there is no plan, then there is no plan").
// Only phones from before the welcome existed never saved a choice and quietly used Omid's plan: they keep it, now saved for good.
// New phones always save a choice (or null) when the welcome ends, before welcomeSeen.
export async function myPlanId() {
  const v = await db.getSetting('myPlan', undefined);
  if (v === 'pegah-yoga') { await db.setSetting('myPlan', 'pegah-home'); return 'pegah-home'; }   // the yoga plan became an extra day of her home plan (Dec 13)
  if (v !== undefined) return v;
  if (!(await db.getSetting('welcomeSeen', false))) return null;
  await db.setSetting('myPlan', 'omid-3day');
  return 'omid-3day';
}
// the warm-up of a plan day as the plan has it now (for a repeated workout, or one started before the day had a warm-up)
export async function dayWarmup(planId, dayName, tr = p => p) {
  if (!planId) return null;
  const { all } = await loadAll();
  const p = all.find(x => x.id === planId); if (!p) return null;
  const day = tr(p).days.find(d => (d.nameEn || d.name) === dayName);
  return day && day.warmup && day.warmup.length ? day.warmup : null;
}
// Supersets / groups (Dec 12, 2026): an item with ss: true is done back to back with the next one.
// A run of joined items is one group: rest only after the last one of the group.
// groupOf(items, i) -> [first, last] index of i's group; labels(items) -> ['1', '2a', '2b', '3', ...]
export function groupOf(items, i) {
  let s = i, e = i;
  while (s > 0 && items[s - 1] && items[s - 1].ss) s--;
  while (e < items.length - 1 && items[e].ss) e++;
  return [s, e];
}
export function labels(items) {
  const out = []; let n = 0;
  for (let i = 0; i < items.length; i++) {
    const [s, e] = groupOf(items, i);
    if (i === s) n++;
    out.push(e > s ? n + 'abcdefgh'[i - s] : String(n));
  }
  return out;
}
export const hasGroups = items => (items || []).some((it, i) => it.ss && i < items.length - 1);
// The short version of a plan day (Dec 12, 2026). If any exercise of the day says how many sets it has in the short version
// (item.short; 0 = left out), the short version is exactly those exercises with those sets. Otherwise the old rule:
// the first half of the day's exercises (at least 3), all their sets.
export const hasShort = items => (items || []).some(i => typeof i.short === 'number');
export function shortItems(items, sets = i => i.sets, setSets = (i, n) => ({ ...i, sets: n })) {
  if (!hasShort(items)) return items.slice(0, Math.max(3, Math.ceil(items.length / 2)));
  return items.filter(i => i.short > 0).map(i => setSets(i, Math.min(i.short, sets(i))));
}
// the short version of a whole day: fewer exercises, or fewer rounds of a circuit
export const shortDay = day => cir.isCircuit(day) ? cir.sync({ ...day, circuit: cir.shortOf(day.circuit) })
  : { ...day, items: shortItems(day.items), ...(day.timers ? { timers: shortTimers(day.timers) } : {}) };
// Timer blocks in a plan day (Dec 12, 2026): day.timers = [{ name, type: 'tabata'|'emom'|'amrap', cfg, short? }].
// They come after the exercises (finishers). cfg is the interval timer's own setup (moves and note included).
// The short version keeps only the timers marked short.
export const TIMER_NAMES = { tabata: 'Tabata', emom: 'EMOM', amrap: 'AMRAP' };
export const shortTimers = timers => (timers || []).filter(t => t.short);
export function timerSecs(t) {
  const c = (t && t.cfg) || {};
  if (t.type === 'tabata') { const s = c.sets || 1; return s * ((c.rounds || 8) * (c.work || 20) + ((c.rounds || 8) - 1) * (c.rest || 0)) + (s - 1) * (c.setRest || 0); }
  if (t.type === 'emom') return (c.rounds || 10) * (c.every || 1) * 60;
  if (t.type === 'amrap') return (c.minutes || 10) * 60;
  return 0;
}
// "AMRAP · 8 min", "EMOM · 10 × every 1 min", "Tabata · 8 × 20 s / 10 s"
export function timerLine(t) {
  const c = (t && t.cfg) || {}, n = TIMER_NAMES[t.type] || 'Timer';
  if (t.type === 'tabata') return n + ' · ' + c.rounds + ' × ' + c.work + ' s / ' + c.rest + ' s' + ((c.sets || 1) > 1 ? ' × ' + c.sets + ' sets' : '');
  if (t.type === 'emom') return n + ' · ' + c.rounds + ' × every ' + c.every + ' min';
  if (t.type === 'amrap') return n + ' · ' + c.minutes + ' min';
  return n;
}
// rough sets per muscle per week: Main = 1 set, Secondary = half a set, Minor not counted (DESIGN.md)
export function weekly(plan, d) {
  const m = new Map();
  for (const day of plan.days) for (const it of day.items) {
    const x = d.byId.get(it.id); if (!x) continue;
    for (const [name, lvl] of x.muscles) { const w = lvl === 'M' ? 1 : lvl === 'S' ? 0.5 : 0; if (w) m.set(name, (m.get(name) || 0) + w * it.sets); }
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

// One-time step (Dec 9, 2026): Omid's leg-day warm-up. The example "Omid's 3-day plan" has it in data/example-plans.json,
// but a copy Omid made earlier ("Copy and edit") is saved on his phone and would not get it. This adds it to that copy:
// - only on Omid's phone: the old gym-plan app's omid… keys exist on this site (only their names are looked at; they are never read or changed),
//   or old-app workouts were imported into GymPal;
// - only to plans named like his ("Omid…"), only to the day that still has at least 4 of Day 2's exercises,
//   and only if that day has no warm-up yet. Exercises, other days, other plans and workouts are never changed.
const FILL_WARMUP = 'once-omid-day2-warmup';
async function isOmidPhone() {
  try { for (let i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).startsWith('omid')) return true; } catch (e) {}
  return (await db.getAll('workouts')).some(w => String(w.id).startsWith('old-'));
}
const isOmidPlan = p => /omid|امید/i.test(p.name || '');
// the day of a plan that still has the most of these exercises (at least 4)
function dayLike(p, ids) {
  let best = null, most = 0;
  for (const day of p.days || []) { const n = (day.items || []).filter(i => ids.has(i.id)).length; if (n > most) { best = day; most = n; } }
  return most >= 4 ? best : null;
}
export async function fillOmidWarmup() {
  try {
    if (await db.getSetting(FILL_WARMUP, null)) return;
    if (await isOmidPhone()) {
      const ex = await fetch('./data/example-plans.json').then(r => r.json());
      const seed = (ex.find(p => p.id === 'omid-3day') || { days: [] }).days[1];
      if (!seed || !seed.warmup || !seed.warmup.length) return;   // an older saved copy of the file: try again next time
      const ids = new Set(seed.items.map(i => i.id));
      for (const p of await db.getAll('plans')) {
        if (!isOmidPlan(p)) continue;
        const best = dayLike(p, ids);
        if (!best || (best.warmup && best.warmup.length)) continue;
        best.warmup = JSON.parse(JSON.stringify(seed.warmup));
        await db.put('plans', p);
      }
    }
    await db.setSetting(FILL_WARMUP, Date.now());
  } catch (e) { console.warn('warm-up fill skipped, will try again', e); }
}

// One-time step 2 (Dec 9, 2026): Omid's upper-day warm-up and core finisher, and the 4 plank holds that now end the Day 2 warm-up.
// Same rules as above (only Omid's phone, only plans named like his). In that copy:
// - Day 1: warm-up filled only if empty; the captain's chair knee raise added at the end only if the day doesn't have it yet;
// - Day 2: warm-up filled if empty, or replaced only if it is still exactly the list the first step put there
//   (so a warm-up Omid changed himself is left alone). Workouts are never touched.
const FILL_V2 = 'once-omid-plan-v2';
const OLD_DAY2_PLANKS = [{ ex: 'Plank', amount: '2 min' }, { ex: 'Side_Bridge', amount: '45 s each side' }];
const same = (a, b) => JSON.stringify((a || []).map(x => ({ ex: x.ex || '', name: x.name || '', amount: x.amount || '', cue: x.cue || '' })))
  === JSON.stringify((b || []).map(x => ({ ex: x.ex || '', name: x.name || '', amount: x.amount || '', cue: x.cue || '' })));
const FINISHER = 'Knee_Hip_Raise_On_Parallel_Bars';
export async function updateOmidPlanV2() {
  try {
    if (await db.getSetting(FILL_V2, null)) return;
    if (await isOmidPhone()) {
      const ex = await fetch('./data/example-plans.json').then(r => r.json());
      const seed = ex.find(p => p.id === 'omid-3day');
      const d1 = seed && seed.days[0], d2 = seed && seed.days[1];
      const fin = d1 && d1.items.find(i => i.id === FINISHER);
      if (!d1 || !d2 || !(d1.warmup || []).length || !(d2.warmup || []).length || !fin) return;   // an older saved copy of the file: try again next time
      const copy = o => JSON.parse(JSON.stringify(o));
      const ids1 = new Set(d1.items.filter(i => i.id !== FINISHER).map(i => i.id)), ids2 = new Set(d2.items.map(i => i.id));
      const oldD2 = [...d2.warmup.filter(w => w.ex !== 'Plank' && w.ex !== 'Side_Bridge'), ...OLD_DAY2_PLANKS];
      for (const p of await db.getAll('plans')) {
        if (!isOmidPlan(p)) continue;
        let changed = false;
        const day1 = dayLike(p, ids1), day2 = dayLike(p, ids2);
        if (day1) {
          if (!(day1.warmup || []).length) { day1.warmup = copy(d1.warmup); changed = true; }
          if (!day1.items.some(i => i.id === FINISHER)) { day1.items.push(copy(fin)); changed = true; }
        }
        if (day2 && day2 !== day1 && (!(day2.warmup || []).length || same(day2.warmup, oldD2))) { day2.warmup = copy(d2.warmup); changed = true; }
        if (changed) await db.put('plans', p);
      }
    }
    await db.setSetting(FILL_V2, Date.now());
  } catch (e) { console.warn('plan update skipped, will try again', e); }
}

// One-time step 3 (Dec 13, 2026): the workout page now works out warm-up sets for the first exercise of each
// muscle group, so the "Bench ramp-up sets" checklist item is taken out of Omid's own copy. Only that exact item
// (same exercise, name, amount and tip as the step above put there) is removed; nothing else changes.
const FILL_V3 = 'once-omid-plan-v3';
const RAMP = { ex: 'Barbell_Bench_Press_-_Medium_Grip', name: 'Bench ramp-up sets', amount: 'Bar ×10 · ~50% ×5 · ~75% ×3', cue: 'Warm-up only, not logged.' };
export async function updateOmidPlanV3() {
  try {
    if (await db.getSetting(FILL_V3, null)) return;
    if (await isOmidPhone()) {
      for (const p of await db.getAll('plans')) {
        if (!isOmidPlan(p)) continue;
        let changed = false;
        for (const day of p.days || []) {
          const before = (day.warmup || []).length;
          if (before) day.warmup = day.warmup.filter(w => !same([w], [RAMP]));
          if (day.warmup && day.warmup.length !== before) changed = true;
        }
        if (changed) await db.put('plans', p);
      }
    }
    await db.setSetting(FILL_V3, Date.now());
  } catch (e) { console.warn('plan update skipped, will try again', e); }
}
