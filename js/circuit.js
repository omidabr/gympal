// Circuit days: a few moves done one after the other, round after round (DESIGN.md "Circuit days"). No DOM here.
// A plan day may have `circuit: { reps: [12, 9, 6, 3], start?: { id, amount }, moves: [{ id, note? }], finish?: { id, amount } }`:
// one number in `reps` = one round. Its `items` are made from the circuit (one per move, sets = rounds), so everything
// that reads a day's exercises keeps working; change the circuit, then call sync(day).
// A workout started from it has `circuit` (a copy, with `at` = the step on screen) and the same items, one set per round.

import * as U from './units.js';

export const MAX = { rounds: 20, reps: 200, moves: 40, note: 60, amount: 30 };
export const isCircuit = x => !!(x && x.circuit && Array.isArray(x.circuit.moves) && Array.isArray(x.circuit.reps));

const s = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
export const scheme = c => c.reps.join(', ');
export const roundsText = c => s(c.reps.length, 'round') + ' of ' + s(c.moves.length, 'move');
// "5 exercises", or "4 rounds of 10 moves" for a circuit day
export const countText = day => isCircuit(day) ? roundsText(day.circuit) : s((day.items || []).length, 'exercise');
// what the round number counts for this exercise: reps, or seconds / minutes for a move logged that way
export const unitOf = x => (x && x.log === 'time' ? 's' : x && x.log === 'min' ? 'min' : '');
const FIELD = { time: 'sec', min: 'min' };

/* ---------- plan day ---------- */
export function toItems(c) {
  const run = r => ({ id: r.id, sets: 1, reps: r.amount || '1' });
  return [...(c.start ? [run(c.start)] : []),
    ...c.moves.map(m => ({ id: m.id, sets: c.reps.length, reps: scheme(c), ...(m.note ? { note: m.note } : {}) })),
    ...(c.finish ? [run(c.finish)] : [])];
}
export const sync = day => { if (isCircuit(day)) day.items = toItems(day.circuit); return day; };
// the short version of a circuit: the first half of the rounds, every move, start and finish kept
export const shortOf = c => ({ ...c, reps: c.reps.slice(0, Math.max(1, Math.ceil(c.reps.length / 2))) });

// a circuit from outside (a shared link): unknown exercises left out, numbers and texts kept within limits
export function clean(raw, known) {
  if (!raw || typeof raw !== 'object') return null;
  let dropped = 0;
  const num = v => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(MAX.reps, Math.max(1, n)) : 0; };
  const text = (v, max) => String(v == null ? '' : v).slice(0, max).trim();
  const run = r => { if (!r || typeof r !== 'object') return null; if (!known(r.id)) { dropped++; return null; } return { id: r.id, amount: text(r.amount, MAX.amount) }; };
  const reps = (Array.isArray(raw.reps) ? raw.reps.slice(0, MAX.rounds) : []).map(num).filter(Boolean);
  const moves = (Array.isArray(raw.moves) ? raw.moves.slice(0, MAX.moves) : []).map(m => {
    if (!m || typeof m !== 'object' || !known(m.id)) { dropped++; return null; }
    const note = text(m.note, MAX.note); return { id: m.id, ...(note ? { note } : {}) };
  }).filter(Boolean);
  const start = run(raw.start), finish = run(raw.finish);
  if (!moves.length) return { circuit: null, dropped };
  return { circuit: { reps: reps.length ? reps : [10], ...(start ? { start } : {}), moves, ...(finish ? { finish } : {}) }, dropped };
}

/* ---------- workout ---------- */
// kgOf(exercise id) = the weight to start with (last time's), '' if none
export function workoutItems(c, d, kgOf) {
  const blank = () => ({ kg: '', reps: '', sec: '', min: '', done: false });
  const run = r => ({ exerciseId: r.id, sets: [blank()], target: r.amount || '', amount: r.amount || '' });
  return [...(c.start ? [run(c.start)] : []),
    ...c.moves.map(m => {
      const x = d.byId.get(m.id), f = FIELD[x && x.log] || 'reps', kg = kgOf(m.id) ?? '';
      return { exerciseId: m.id, sets: c.reps.map(n => ({ ...blank(), kg, [f]: String(n) })), target: scheme(c) + (m.note ? ' · ' + m.note : '') };
    }),
    ...(c.finish ? [run(c.finish)] : [])];
}
// every step of the workout in order. ii = index in w.items, r = round (from 0), k = move (from 0)
export function steps(w) {
  const c = w.circuit, out = [], wu = w.warmup || [];
  // warm-up: items next to each other with the same number of rounds are done round by round
  for (let i = 0; i < wu.length;) {
    const rounds = wu[i].rounds > 1 ? wu[i].rounds : 1;
    let e = i + 1;
    if (rounds > 1) while (e < wu.length && wu[e].rounds === rounds) e++;
    for (let r = 0; r < rounds; r++) for (let j = i; j < e; j++) out.push({ type: 'wu', wi: j, r, rounds, k: j - i, n: e - i });
    i = e;
  }
  const off = c.start ? 1 : 0;
  if (c.start) out.push({ type: 'start', ii: 0, si: 0 });
  if (c.moves.length) c.reps.forEach((n, r) => {
    c.moves.forEach((m, k) => out.push({ type: 'move', r, k, reps: n, ii: off + k, si: r }));
    if (r < c.reps.length - 1) out.push({ type: 'rest', r });
  });
  if (c.finish) out.push({ type: 'finish', ii: off + c.moves.length, si: 0 });
  return out;
}
export const setOf = (w, st) => (st.ii !== undefined && w.items[st.ii] ? w.items[st.ii].sets[st.si] : null);
export function isDone(w, st) {
  if (st.type === 'rest') return false;
  if (st.type === 'wu') { const x = w.warmup[st.wi]; return st.rounds > 1 ? !!(x.ticks || [])[st.r] : !!x.done; }
  const z = setOf(w, st); return !!(z && z.done);
}
export function setDone(w, st, on) {
  if (st.type === 'wu') {
    const x = w.warmup[st.wi];
    if (st.rounds > 1) { x.ticks = Array.from({ length: st.rounds }, (_, i) => !!(x.ticks || [])[i]); x.ticks[st.r] = on; x.done = x.ticks.every(Boolean); }
    else x.done = on;
    return;
  }
  const z = setOf(w, st); if (!z) return;
  z.done = on; z.doneAt = on ? Date.now() : null;
  if (on) w.lastSetAt = z.doneAt;
}
// "Round 2 of 4 · move 3 of 10"
export function where(w, st) {
  const c = w.circuit;
  if (!st) return 'Done';
  if (st.type === 'wu') return 'Warm-up' + (st.rounds > 1 ? ` · round ${st.r + 1} of ${st.rounds} · move ${st.k + 1} of ${st.n}` : '');
  if (st.type === 'start') return 'Start';
  if (st.type === 'finish') return 'Finish';
  return `Round ${st.r + 1} of ${c.reps.length} · ` + (st.type === 'rest' ? 'done' : `move ${st.k + 1} of ${c.moves.length}`);
}
// the workout with the first half of its rounds, or all of them again (only before anything is ticked)
export function setRounds(w, c, d) {
  const kg = new Map(w.items.map(it => [it.exerciseId, (it.sets[0] || {}).kg ?? '']));
  const old = new Map(w.items.map(it => [it.exerciseId, it]));
  w.circuit = { ...c, at: 0 };
  w.items = workoutItems(c, d, id => kg.get(id) ?? '').map(it => { const o = old.get(it.exerciseId) || {}; return { ...it, ...(o.equip ? { equip: o.equip } : {}), ...(o.bar ? { bar: o.bar } : {}) }; });
}

// one line per move, as in "Thruster · 10 kg · 12, 9, 6, 3" (only ticked sets); '' if nothing was done
export function line(it, name) {
  const sets = (it.sets || []).filter(z => z.done && !z.warmup); if (!sets.length) return '';
  const kgs = sets.map(z => (z.kg !== '' && z.kg != null ? String(z.kg) : '')), all = [...new Set(kgs)];
  const kg = all.length === 1 ? all[0] : '';
  const amt = z => (z.min ? z.min + ' min' : z.sec ? z.sec + ' s' : String(z.reps ?? ''));
  const nums = sets.map((z, i) => amt(z) + (!kg && kgs[i] ? ' × ' + U.text(kgs[i]) : '')).filter(Boolean).join(', ');
  return [name, kg ? U.text(kg) : '', it.amount || '', nums].filter(Boolean).join(' · ');
}

/* ---------- time guess (js/estimate.js) ---------- */
// A plain guess, not measured: about 4 s per rep, 15 s to get to the next move, 1 min between rounds.
const REP = 4, CHANGE = 15, BETWEEN = 60, KM = 7 * 60;
// amounts translated to Farsi read like the English ones ("۸ دقیقه" -> "8 min"), so timers and the time guess work there too
export const plain = a => String(a || '').replace(/[۰-۹]/g, x => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/(\d)\s*تا\s*(?=\d)/g, '$1-')
  .replace(/دقیقه/g, 'min').replace(/ثانیه/g, 's').replace(/کیلومتر/g, 'km').replace(/متر/g, 'm');
const TIMED = /\d\s*(min|s|sec)\b/i;
export function amountSecs(a) {
  const m = /(\d+(?:[.,]\d+)?)\s*(km|min|m|s|sec)\b/i.exec(plain(a)); if (!m) return 3 * 60;
  const n = parseFloat(m[1].replace(',', '.')), u = m[2].toLowerCase();
  return u === 'km' ? n * KM : u === 'm' ? n / 1000 * KM : u === 'min' ? n * 60 : n;
}
const START = 2 * 60;
export function seconds(day) {
  const c = day.circuit, work = c.reps.reduce((a, b) => a + b, 0) * c.moves.length * REP + c.reps.length * c.moves.length * CHANGE;
  const wu = (day.warmup || []).reduce((n, x) => {
    const a = plain(x.amount);
    return n + (x.rounds > 1 ? x.rounds : 1) * ((TIMED.test(a) ? amountSecs(a) : 10 * REP) + CHANGE);
  }, 0);
  return START + wu + work + (c.reps.length - 1) * BETWEEN + [c.start, c.finish].filter(Boolean).reduce((n, r) => n + amountSecs(r.amount) + 60, 0);
}
// the same guess for a finished circuit, counting only what was ticked
export function doneSeconds(w) {
  const st = steps(w).filter(z => z.type !== 'rest' && isDone(w, z));
  if (!st.some(z => z.type !== 'wu')) return 0;
  const rounds = new Set(st.filter(z => z.type === 'move').map(z => z.r)).size;
  return START + Math.max(0, rounds - 1) * BETWEEN + st.reduce((n, z) => {
    if (z.type === 'move') return n + z.reps * REP + CHANGE;
    if (z.type === 'wu') { const a = plain(w.warmup[z.wi].amount); return n + (TIMED.test(a) ? amountSecs(a) : 10 * REP) + CHANGE; }
    return n + amountSecs(w.items[z.ii].amount) + 60;
  }, 0);
}
