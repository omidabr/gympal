// Calories: a rough estimate per workout, shown with a low–high range. Nothing here is measured.
// Method: kcal = MET × body weight (kg) × hours (1 MET ≈ 1 kcal per kg per hour; 3.5 ml O2/kg/min, 5 kcal per litre O2).
// MET values come from the 2024 Adult Compendium of Physical Activities (pacompendium.com). Effort 1–10 picks a value
// between the lowest and highest Compendium entry for that activity, in a straight line (our own simplification).
import { hasTime, durationMs, MAX_MS } from './duration.js';

// [lowest MET, highest MET], with the Compendium codes they come from
export const ACTS = {
  walk:  { name: 'Treadmill walk', met: [2.8, 8.8] },   // 17368 slow 1.2–1.9 mph … 17036 uphill 11–20 %
  run:   { name: 'Treadmill run',  met: [6.5, 12.5] },  // 12028 4 mph … 12100 8.6 mph
  bike:  { name: 'Bike',           met: [3.5, 12.5] },  // 01210 25–30 W … 01240 230–250 W
  row:   { name: 'Rowing',         met: [5.0, 14.0] },  // 02071 under 100 W … 02074 200 W or more
  cross: { name: 'Cross-trainer',  met: [5.0, 9.0] },   // 02048 moderate … 02049 vigorous
  stretch: { name: 'Stretching',   met: [2.3, 2.7] },   // 02101 mild … 02185 vinyasa
};
// lifting: 02054 "multiple exercises, 8–15 reps, varied resistance" (3.5) … 02050 "vigorous effort" (6.0)
const LIFT = [3.5, 6.0];
// cardio machines logged as exercises inside a workout (log type "min"), at effort 5
const EX_ACT = { Walking_Treadmill: 'walk', Treadmill_Walk_Incline: 'walk', Jogging_Treadmill: 'run', Running_Treadmill: 'run',
  Bicycling_Stationary: 'bike', Recumbent_Bike: 'bike', Rowing_Stationary: 'row', Elliptical_Trainer: 'cross' };
// how far off the number can be either way (a judgement from the published error ranges, not a statistical interval)
const SPREAD_LIFT = 0.4, SPREAD_CARDIO = 0.25;
const DEFAULT_EFFORT = 5;

export const metFor = (range, effort) => range[0] + (range[1] - range[0]) * (Math.min(10, Math.max(1, effort || DEFAULT_EFFORT)) - 1) / 9;
const kcal = (met, kg, min) => met * kg * min / 60;

// minutes of lifting: the workout clock when it ran, minus all cardio minutes (they happened while it ran);
// else first to last ticked set (+2 min for the first set itself), minus only cardio logged as exercises in between
// (a warm-up comes before the first set and a cool-down after the last one, so they are outside that time)
export function liftMinutes(w, cardioMin, exCardioMin = 0) {
  let ms = 0;
  if (hasTime(w) && !w.waiting) ms = w.finishedAt ? durationMs(w) : Math.min(MAX_MS, Math.max(0, (w.lastSetAt || Date.now()) - w.startedAt));
  else {
    const t = (w.items || []).flatMap(it => it.sets.filter(s => s.done && s.doneAt).map(s => s.doneAt));
    if (t.length) ms = Math.max(...t) - Math.min(...t) + 2 * 60000;
    cardioMin = exCardioMin;
  }
  return Math.max(0, ms / 60000 - cardioMin);
}

// → { kcal, lo, hi, parts:[{name, min, kcal}] } or null when there is nothing to count or no body weight
export function estimate(w, bodyKg) {
  const kg = parseFloat(bodyKg);
  if (!w || w.type === 'timer' || !(kg > 0)) return null;
  const parts = [];
  let cardioMin = 0, exCardioMin = 0;
  for (const c of w.cardio || []) {
    const a = ACTS[c.act], min = +c.min || 0; if (!a || !min) continue;
    parts.push({ name: (c.kind === 'cool' ? 'Cool-down · ' : 'Warm-up · ') + a.name, min, kcal: kcal(metFor(a.met, c.effort), kg, min), cardio: true });
    cardioMin += min;
  }
  for (const it of w.items || []) {
    const act = EX_ACT[it.exerciseId]; if (!act) continue;
    const min = it.sets.filter(s => s.done).reduce((n, s) => n + (parseFloat(s.min) || 0), 0); if (!min) continue;
    parts.push({ name: ACTS[act].name, min, kcal: kcal(metFor(ACTS[act].met, DEFAULT_EFFORT), kg, min), cardio: true });
    cardioMin += min; exCardioMin += min;
  }
  const liftMin = Math.round(liftMinutes(w, cardioMin, exCardioMin));
  const sets = (w.items || []).some(it => !EX_ACT[it.exerciseId] && it.sets.some(s => s.done));
  if (liftMin > 0 && sets) parts.unshift({ name: 'Exercises', min: liftMin, kcal: kcal(metFor(LIFT, w.effort), kg, liftMin), cardio: false });
  if (!parts.length) return null;
  const total = parts.reduce((n, p) => n + p.kcal, 0);
  const spread = parts.reduce((n, p) => n + p.kcal * (p.cardio ? SPREAD_CARDIO : SPREAD_LIFT), 0);
  const r10 = n => Math.max(0, Math.round(n / 10) * 10);
  return { kcal: r10(total), lo: r10(total - spread), hi: r10(total + spread), parts: parts.map(p => ({ ...p, kcal: Math.round(p.kcal) })) };
}

// "about 320 kcal (230–410)"
export const line = e => e ? `about ${e.kcal} kcal (${e.lo}–${e.hi})` : '';
