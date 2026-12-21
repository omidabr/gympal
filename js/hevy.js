// Plans from a Hevy routine link (Dec 21, Omid: "Hevy gives links like hevy.com/routine/<id>; people should be able to add their plan with it").
// The phone can't read Hevy itself (Hevy's server only answers hevy.com), so GymPal asks the small relay in tools/hevy-relay (HEVY_RELAY).
// Pure functions here: nothing is saved.
import { HEVY_RELAY } from './config.js';
import { bestMatch, MATCH_OK } from './importcsv.js';

// the routine id from a pasted link (or text that holds one)
export const idFrom = s => { const m = String(s || '').match(/hevy(?:app)?\.com\/routine\/([A-Za-z0-9]{4,32})/i); return m ? m[1] : null; };
export const ready = () => /^https:\/\//.test(HEVY_RELAY);

// fetch the slim routine from the relay; throws Error('offline' | 'not-set-up' | 'no-routine' | 'failed')
export async function fetchRoutine(id) {
  if (!ready()) throw new Error('not-set-up');
  if (!navigator.onLine) throw new Error('offline');
  let r;
  try { r = await fetch(HEVY_RELAY.replace(/\/$/, '') + '/routine/' + encodeURIComponent(id)); } catch (e) { throw new Error('offline'); }
  if (r.status === 404) throw new Error('no-routine');
  if (!r.ok) throw new Error('failed');
  const j = await r.json().catch(() => null);
  if (!j || !Array.isArray(j.ex)) throw new Error('failed');
  return j;
}

// Hevy's exercise types → how GymPal logs it
const LOG = { weight_reps: 'wr', weighted_bodyweight: 'wr', short_distance_weight: 'wr', reps_only: 'reps', bodyweight_reps: 'reps',
  bodyweight_assisted_reps: 'assist', duration: 'time', distance_duration: 'min', floors_duration: 'min', steps_duration: 'min' };
const EQ = { barbell: 'Barbell', dumbbell: 'Dumbbell', kettlebell: 'Other', machine: 'Machine', cable: 'Cable', plate: 'Other', resistance_band: 'Other', suspension: 'Other', none: 'Bodyweight', other: 'Other' };
const GROUP = { chest: 'chest', shoulders: 'shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', abdominals: 'abs', quadriceps: 'quads',
  hamstrings: 'hamstrings', glutes: 'glutes', calves: 'calves', lats: 'back', upper_back: 'back', lower_back: 'back', traps: 'back', neck: 'neck', adductors: 'inner', abductors: 'hips' };
export const logOf = e => LOG[e.type] || 'wr';
export const ownOf = e => ({ name: e.name, log: logOf(e), eq: EQ[e.eq] || 'Other', group: GROUP[e.group] || '' });

const range = (a, b, unit = '') => (a === b ? String(a) : a + '-' + b) + unit;
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

// one Hevy exercise → a plan line without its id: { sets, reps, rest, note }
// Warm-up sets are left out (GymPal has its own warm-up sets). Weights from the routine go in the note ("50-55 kg"): they are the
// person's own plan, GymPal still never suggests a weight.
export function toItem(e) {
  const all = e.sets || [], work = all.filter(s => s.k !== 'warmup'), sets = work.length ? work : all;
  const log = logOf(e), nums = f => sets.map(f).filter(v => typeof v === 'number' && v > 0);
  let reps = '';
  if (log === 'time') { const v = nums(s => s.sec); if (v.length) reps = range(Math.min(...v), Math.max(...v), ' s'); }
  else if (log === 'min') { const v = nums(s => s.sec).map(x => Math.max(1, Math.round(x / 60))); if (v.length) reps = range(Math.min(...v), Math.max(...v), ' min'); }
  else {
    const lo = nums(s => s.lo), hi = nums(s => s.hi), rp = nums(s => s.reps);
    if (lo.length && hi.length) reps = range(Math.min(...lo), Math.max(...hi));
    else if (rp.length) reps = range(Math.min(...rp), Math.max(...rp));
  }
  if (!reps) reps = log === 'time' ? '30 s' : log === 'min' ? '10 min' : '8-12';
  const kg = (log === 'wr' || log === 'assist') ? nums(s => s.kg) : [];
  const r1 = n => Math.round(n * 10) / 10;
  const note = [kg.length ? (log === 'assist' ? 'help ' : '') + range(r1(Math.min(...kg)), r1(Math.max(...kg)), ' kg') : '', e.note || ''].filter(Boolean).join(' · ');
  const o = { sets: Math.min(12, Math.max(1, sets.length || 1)), reps: reps.slice(0, 12) };
  const rest = Math.min(300, Math.max(0, Math.round((e.rest || 0) / 15) * 15)); if (rest) o.rest = rest;
  if (note) o.note = cut(note, 60);
  return o;
}

// the whole routine → rows for the preview: { e, match: {id,name} | null, item, ss }
export function rows(routine, d) {
  const out = routine.ex.filter(e => e && e.name).map(e => {
    const b = bestMatch(e.name.replace(/pull ?-?aparts?/i, 'pull apart'), d);
    return { e, match: b && b.score >= MATCH_OK ? { id: b.id, name: b.name } : null, item: toItem(e) };
  });
  // Hevy supersets: neighbours with the same superset number are done back to back (GymPal: ss on all but the last)
  out.forEach((r, i) => { const n = out[i + 1]; if (r.e.ss != null && n && n.e.ss === r.e.ss) r.item.ss = true; });
  return out;
}
