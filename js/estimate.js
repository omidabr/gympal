// How long a plan day will take ("~80 min" on Home and in the Start sheet).
// 1. A base guess from the plan: getting started, setting up each exercise, doing each set, and the rests.
// 2. Once you have timed workouts, the guess is scaled by how long your own workouts really took
//    compared with the same guess for what you did (median of the last 5, so one odd day doesn't count much).
import { hasTime, durationMs, MAX_MS } from './duration.js';
import { timerSecs } from './plans-data.js';
import * as cir from './circuit.js';

export const START = 5 * 60;   // getting going: warm-up, first machine
export const SETUP = 3 * 60;   // per exercise: walk over, wait for it, set up, load plates
export const HOME = 60;       // per exercise in a home plan (plan.home): the gear is at hand
export const QUICK = 30;      // per exercise with a rest of 15 s or less (yoga poses, a flow): just change position
export const SET = 60;         // doing one set (a timed set or minutes on a machine count their own length)
export const LATE = 30;        // people start the next set a bit after the rest timer ends
export const BUSY = 1.5;     // a gym with other people: waiting for a bench or machine, a chat, the phone (Dec 13, Omid: real time is 1.5 to 2 times). Not for home plans.
const DEF_REST = 90;
// "per side" doubles a set's work; "1 set per side" (each side is its own set) does not
const twoSided = s => /\b(per|each) (arm|side|leg)\b/i.test(String(s || '')) && !/\bsets? per side\b/i.test(String(s || ''));

// plan reps like "8-12", "20-40 s", "10 min" -> seconds of work for one set
function planWork(it) {
  const r = String(it.reps || ''), m = /(\d+)(?:\s*[-–]\s*(\d+))?\s*(min|s|sec)\b/i.exec(r);
  let w = SET;
  if (m) { const hi = +(m[2] || m[1]); w = Math.max(SET, /min/i.test(m[3]) ? hi * 60 : hi + 30); }
  return it.side || twoSided(it.note) || twoSided(r) ? w * 2 : w;
}

// seconds for a list of exercises: [{ sets: number, work: seconds per set, rest: seconds, ss: back to back with the next }]
// In a group (superset) the rest comes once per round, after its last exercise, so the others count no rest of their own.
// In a gym (not home) the whole thing is multiplied by BUSY.
const total = (list, home) => (home ? 1 : BUSY) * list.filter(x => x.sets > 0)
  .reduce((n, x) => n + (x.rest != null && x.rest <= 15 ? QUICK : home ? HOME : SETUP) + x.sets * x.work + (x.sets - 1) * ((x.ss ? 0 : x.rest || DEF_REST) + LATE), list.some(x => x.sets > 0) ? START : 0);

// timer blocks (finishers) count their own length plus a minute to get going (they have a fixed length, so no BUSY)
// a circuit day has its own guess: no waiting for machines and no rest between moves (js/circuit.js)
export const baseSeconds = (day, home) => cir.isCircuit(day) ? cir.seconds(day) : total((day.items || []).map(it => ({ sets: +it.sets || 0, work: planWork(it), rest: it.rest, ss: it.ss })), home)
  + (day.timers || []).reduce((n, t) => n + 60 + timerSecs(t), 0);

// the same guess for a finished workout, counting only the ticked sets
function workoutSeconds(w) {
  if (cir.isCircuit(w)) return cir.doneSeconds(w);
  return total((w.items || []).map(it => {
    const done = (it.sets || []).filter(s => s.done), x2 = it.side || twoSided(it.target) ? 2 : 1;
    const work = done.reduce((n, s) => n + (+s.min > 0 ? +s.min * 60 : +s.sec > 0 ? +s.sec + 30 : SET), 0) / (done.length || 1);
    return { sets: done.length, work: work * x2, rest: it.rest, ss: it.ss };
  }), w.home) + (w.timers || []).filter(t => t.result).reduce((n, t) => n + 60 + (t.result.seconds || 0), 0);
}

// minutes still to go in an open workout ("about 25 min left"), rounded to 5: the same guess, only for what isn't ticked yet.
// 0 = nothing left. Not for circuits: their screen shows the round and a progress bar. An exercise you already started needs no setup time any more; a timer block counts until it has a result.
export function leftMinutes(w, p = 1) {
  const any = (w.items || []).some(it => (it.sets || []).some(s => s.done));
  let s = 0;
  for (const it of w.items || []) {
    const sets = it.sets || [], left = sets.filter(z => !z.done); if (!left.length) continue;
    const x2 = it.side || twoSided(it.target) ? 2 : 1, rest = (it.ss ? 0 : it.rest || DEF_REST) + LATE, fresh = left.length === sets.length;
    s += left.reduce((n, z) => n + (+z.min > 0 ? +z.min * 60 : +z.sec > 0 ? Math.max(SET, +z.sec + 30) : SET) * x2, 0) + (left.length - (fresh ? 1 : 0)) * rest;
    if (fresh) s += it.rest != null && it.rest <= 15 ? QUICK : w.home ? HOME : SETUP;
  }
  if (s && !any) s += START;
  s *= w.home ? 1 : BUSY;
  s += (w.timers || []).filter(t => !t.result && (!w.tShort || t.short)).reduce((n, t) => n + 60 + timerSecs(t), 0);
  return s <= 0 ? 0 : Math.max(5, Math.round(s * p / 300) * 5);
}

// your own pace: actual time / guessed time over your last timed workouts; 1 until there are 2 of them
export function pace(workouts) {
  const r = workouts
    .filter(w => w.finishedAt && w.type !== 'timer' && hasTime(w) && durationMs(w) < MAX_MS)
    .sort((a, b) => b.startedAt - a.startedAt)
    .map(w => {
      const done = (w.items || []).reduce((n, it) => n + (it.sets || []).filter(s => s.done).length, 0), g = workoutSeconds(w), a = durationMs(w) / 1000;
      return done >= 4 && a >= 10 * 60 && g > 0 ? a / g : 0;
    })
    .filter(Boolean).slice(0, 5).sort((a, b) => a - b);
  if (r.length < 2) return 1;
  const mid = r.length % 2 ? r[(r.length - 1) / 2] : (r[r.length / 2 - 1] + r[r.length / 2]) / 2;
  return Math.min(2.5, Math.max(0.4, mid));   // 0.4 since BUSY (Dec 13), so fast lifters keep their old lowest guess
}

// minutes, rounded to 5
export const minutes = (day, p = 1, home = false) => Math.max(5, Math.round(baseSeconds(day, home) * p / 300) * 5);
