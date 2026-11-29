// Bring over your logs from the old gym-plan app. READ ONLY: this file never writes or removes anything
// in the old app's storage (localStorage keys that start with "omid"). It only calls getItem.
import * as db from './db.js';

let MAP;
const map = () => (MAP ||= fetch('./data/old-app-map.json').then(r => r.json()));
const has = z => !!z && ((z.kg !== '' && z.kg != null) || (z.r !== '' && z.r != null) || !!z.ok);
const dayStart = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ymd = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// the old app's data in this browser (same site address, so it can be read)
export function readLocal() {
  const logs = {}; let sessions = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf('omidlog:') === 0) { try { const v = JSON.parse(localStorage.getItem(k)); if (v && Array.isArray(v.sessions)) logs[k.slice(8)] = v; } catch (e) {} }
    }
    const s = JSON.parse(localStorage.getItem('omidgt:sessions')); if (Array.isArray(s)) sessions = s;
  } catch (e) {}
  return { logs, sessions };
}
// the old app's own backup file (gym-log-backup-DATE.json)
export async function readFile(file) {
  let j; try { j = JSON.parse(await file.text()); } catch (e) { throw new Error('That file is not a gym-log backup.'); }
  if (!j || j.app !== 'omid-gym-plan' || !j.logs || typeof j.logs !== 'object') throw new Error('That file is not a gym-log backup.');
  const logs = {}; for (const [k, v] of Object.entries(j.logs)) if (v && Array.isArray(v.sessions)) logs[k] = v;
  return { logs, sessions: Array.isArray(j.workouts) ? j.workouts : [] };
}

const slotOrder = k => { const m = /^d(\d+)e(\d+)([a-z]?)$/.exec(k); return m ? +m[1] * 1000 + +m[2] * 10 + (m[3] ? 1 : 0) : 99999; };

// turn the old logs into GymPal workouts (one per date). Nothing is saved here.
export async function build(input) {
  const M = await map();
  const stats = { workouts: 0, sets: 0, fallback: 0, unknown: 0, first: '', last: '' };
  const byDate = new Map();
  for (const [key, body] of Object.entries(input.logs)) {
    const m = /^d(\d+)e(\d+)([a-z]?)$/.exec(key), main = M.slots[key] || M.legacy[key];
    if (!m || !main) { if (Object.values(body.sessions || []).some(s => (s.s || []).some(has))) stats.unknown++; continue; }
    for (const ses of body.sessions || []) {
      if (!ses || !/^\d{4}-\d\d-\d\d$/.test(ses.d)) continue;
      const sets = (ses.s || []).filter(has); if (!sets.length) continue;
      const e = byDate.get(ses.d) || { date: ses.d, day: {}, items: [] };
      e.day[m[1]] = (e.day[m[1]] || 0) + sets.length;
      const groups = new Map();
      for (const z of sets) {
        let id = main;
        if (z.o) { if (M.options[z.o]) id = M.options[z.o]; else stats.fallback++; }
        if (!groups.has(id)) groups.set(id, []); groups.get(id).push(z);
      }
      for (const [id, zs] of groups) e.items.push({ order: slotOrder(key), exerciseId: id, sets: zs.map(z => ({ kg: z.kg == null ? '' : String(z.kg), reps: z.r == null ? '' : String(z.r), sec: '', done: !!z.ok })) });
      byDate.set(ses.d, e);
    }
  }
  const timed = (input.sessions || []).filter(s => s && s.start > 0 && s.end > s.start);
  const workouts = [];
  for (const e of [...byDate.values()].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    const day = Object.entries(e.day).sort((a, b) => b[1] - a[1])[0][0];
    const [y, mo, d] = e.date.split('-').map(Number);
    const t = timed.find(s => ymd(s.start) === e.date);
    const start = t ? t.start : new Date(y, mo - 1, d, 12, 0).getTime();
    const end = t ? t.end : start + 3600e3;
    e.items.sort((a, b) => a.order - b.order);
    workouts.push({ id: 'old-' + e.date, type: 'plan', planId: 'omid-3day', name: M.days[day] || 'Workout', startedAt: start, finishedAt: end, lastSetAt: end,
      items: e.items.map(i => ({ exerciseId: i.exerciseId, sets: i.sets })), imported: 'gym-plan' });
    stats.sets += e.items.reduce((n, i) => n + i.sets.length, 0);
  }
  stats.workouts = workouts.length;
  if (workouts.length) { stats.first = ymd(workouts[0].startedAt); stats.last = ymd(workouts[workouts.length - 1].startedAt); }
  return { workouts, stats };
}

// save them. A workout that was imported before (same date) is left alone, so editing it later is safe.
export async function save(workouts) {
  let added = 0, already = 0;
  for (const w of workouts) {
    if (await db.get('workouts', w.id)) { already++; continue; }
    await db.put('workouts', w); added++;
  }
  return { added, already };
}
