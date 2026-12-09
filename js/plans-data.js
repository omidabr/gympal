// Plans: the ones you make (IndexedDB store "plans") plus the read-only examples (data/example-plans.json).
// A plan is { id, name, note, days: [{ name, items: [{ id, sets, reps, rest?, note? }] }], createdAt, updatedAt }.
import * as db from './db.js';

export async function loadAll() {
  const [mine, ex] = await Promise.all([db.getAll('plans').catch(() => []), fetch('./data/example-plans.json').then(r => r.json())]);
  mine.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const examples = ex.map(p => ({ ...p, example: true }));
  return { mine, examples, all: [...mine, ...examples] };
}
export async function create(name = 'My plan') {
  const p = { id: db.uid(), name, note: '', days: [{ name: 'Day 1', items: [] }], createdAt: Date.now() };
  await db.put('plans', p); return p;
}
export async function copyOf(example) {
  const p = JSON.parse(JSON.stringify(example)); delete p.example; delete p.tr;
  for (const d of p.days) { delete d.nameEn; delete d.title; }   // a copy keeps the language it was copied in
  p.id = db.uid(); p.name = example.name + ' (my copy)'; p.note = ''; p.createdAt = Date.now();
  await db.put('plans', p); return p;
}
export const save = p => db.put('plans', p);
export async function remove(id) {
  await db.remove('plans', id);
  if ((await db.getSetting('myPlan', undefined)) === id) await db.remove('settings', 'myPlan');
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
export async function fillOmidWarmup() {
  try {
    if (await db.getSetting(FILL_WARMUP, null)) return;
    let omid = false;
    try { for (let i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).startsWith('omid')) { omid = true; break; } } catch (e) {}
    if (!omid) omid = (await db.getAll('workouts')).some(w => String(w.id).startsWith('old-'));
    if (omid) {
      const ex = await fetch('./data/example-plans.json').then(r => r.json());
      const seed = (ex.find(p => p.id === 'omid-3day') || { days: [] }).days[1];
      if (!seed || !seed.warmup || !seed.warmup.length) return;   // an older saved copy of the file: try again next time
      const ids = new Set(seed.items.map(i => i.id));
      for (const p of await db.getAll('plans')) {
        if (!/omid|امید/i.test(p.name || '')) continue;
        let best = null, most = 0;
        for (const day of p.days || []) { const n = (day.items || []).filter(i => ids.has(i.id)).length; if (n > most) { best = day; most = n; } }
        if (!best || most < 4 || (best.warmup && best.warmup.length)) continue;
        best.warmup = JSON.parse(JSON.stringify(seed.warmup));
        await db.put('plans', p);
      }
    }
    await db.setSetting(FILL_WARMUP, Date.now());
  } catch (e) { console.warn('warm-up fill skipped, will try again', e); }
}
