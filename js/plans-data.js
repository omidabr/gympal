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
