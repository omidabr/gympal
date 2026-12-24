// Swap an exercise for this workout only (DESIGN.md "Swap for today"): "Busy? Move or swap" in an open exercise box.
// The plan never changes. Everything here works on the open workout's list `items`; the workout page saves and redraws.
import * as pd from '../plans-data.js';
import * as data from '../data.js';
import { menu } from './hold.js';

const TAG = { easier: 'Easier', harder: 'Harder', machine: 'Machine', similar: 'Similar' };
const blank = () => ({ kg: '', reps: '', sec: '', min: '', done: false });
const kind = x => ({ time: 'time', min: 'min' }[x.log] || 'reps');
const isLeft = it => it.sets.some(s => !s.done);

// the same place in the workout with another exercise: as many sets, its own numbers from last time (`last`: its sets, or null).
// The plan's "3 × 8–12" stays when it is counted the same way; the plan's note was about the old exercise, so it goes.
export function swapped(it, from, to, last, count = it.sets.length) {
  const sets = Array.from({ length: count }, (_, i) => {
    const l = last && last.length ? last[Math.min(i, last.length - 1)] : null;
    return l ? { kg: l.kg ?? '', reps: l.reps ?? '', sec: l.sec ?? '', min: l.min ?? '', done: false } : blank();
  });
  const target = it.target && from && kind(from) === kind(to) ? it.target.split(' · ')[0].replace(/^\d+ ×/, count + ' ×') : '';
  return { exerciseId: to.id, sets, insteadOf: it.insteadOf || it.exerciseId, ...(target ? { target } : {}), ...(it.rest ? { rest: it.rest } : {}),
    ...(typeof it.short === 'number' ? { short: it.short } : {}), ...(it.ss ? { ss: true } : {}) };
}
// put `to` in place of items[idx]. Sets already ticked stay with the old exercise, the new one gets the sets that were left.
export function replaceAt(items, idx, from, to, last) {
  const it = items[idx], done = it.sets.filter(s => s.done), left = it.sets.length - done.length;
  if (!done.length) { items[idx] = swapped(it, from, to, last); return idx; }
  const { ss, ...old } = it;   // the old one leaves its back-to-back group, the new one takes its place there
  items.splice(idx, 1, { ...old, sets: done }, swapped(it, from, to, last, Math.max(1, left)));
  // the exercise before it in the group pointed at the old one: keep the ticked exercise in front of the whole group
  const at = idx + 1;
  let g = idx; while (g > 0 && items[g - 1].ss) g--;
  if (g < idx) { const [gone] = items.splice(idx, 1); items.splice(g, 0, gone); }
  return at;
}
// move an exercise (with its whole back-to-back group) to the end
export function toEnd(items, idx) {
  const [s, e] = pd.groupOf(items, idx), g = items.splice(s, e - s + 1);
  if (g.length === 1) delete g[0].ss;
  items.push(...g);
}

export const canSwap = it => isLeft(it);
export const buttonHTML = it => canSwap(it) ? '<button class="btn ghost" type="button" data-busy>Busy? Move or swap</button>' : '';

// the sheet: later today, or one of the similar exercises (the same ones as on the exercise page)
export function openBusy(items, idx, d, { onMove, onSwap }) {
  const x = d.byId.get(items[idx].exerciseId), [s, e] = pd.groupOf(items, idx), used = new Set(items.map(i => i.exerciseId));
  const alts = (x.alt || []).map(([id, tag]) => ({ y: d.byId.get(id), tag })).filter(a => a.y && !used.has(a.y.id));
  menu({ title: 'Someone is using it?', sub: 'Only for today. Your plan stays the same.', actions: [
    { label: 'Do it later', sub: e > s ? 'Moves to the end, with its back-to-back partner' : 'Moves to the end of the workout', hidden: !items.slice(e + 1).some(isLeft), run: onMove },
    ...alts.map(({ y, tag }) => ({ label: y.name, sub: ['Do this instead', TAG[tag], data.mainLine(y)].filter(Boolean).join(' · '), run: () => onSwap(y) })),
  ] });
}

/* ---------- no gym today: travel and home ---------- */
// First main muscle -> [moves that need nothing, moves with a pair of dumbbells], best first. Chosen by hand: no bench, no bar.
// An empty list means there is no close match, and the sheet says so instead of offering something that trains another muscle.
const HOME = {
  'Chest': [['Pushups', 'Knee_Push-Up'], ['Push_Up_On_Dumbbells']],
  'Back (lats)': [[], ['Bent_Over_Two-Dumbbell_Row']],
  'Back (mid back)': [[], ['Bent_Over_Two-Dumbbell_Row']],
  'Back (lower)': [['Superman', 'Bird_Dog'], ['Stiff-Legged_Dumbbell_Deadlift']],
  'Back (traps)': [[], ['Dumbbell_Shrug']],
  'Shoulders': [[], ['Standing_Dumbbell_Press']],
  'Shoulders (side delt)': [[], ['Side_Lateral_Raise']],
  'Shoulders (rear delt)': [[], ['Reverse_Flyes']],
  'Shoulders (rotator cuff)': [[], ['External_Rotation']],
  'Biceps': [[], ['Dumbbell_Bicep_Curl', 'Hammer_Curls']],
  'Triceps': [['Push-Ups_-_Close_Triceps_Position'], ['Standing_Dumbbell_Triceps_Extension', 'Tricep_Dumbbell_Kickback']],
  'Forearms': [[], ['Farmers_Walk']],
  'Quads': [['Bodyweight_Squat', 'Bodyweight_Walking_Lunge'], ['Goblet_Squat', 'Dumbbell_Lunges']],
  'Hamstrings': [['Single_Leg_Glute_Bridge', 'Butt_Lift_Bridge'], ['Stiff-Legged_Dumbbell_Deadlift']],
  'Glutes': [['Butt_Lift_Bridge', 'Single_Leg_Glute_Bridge'], ['Dumbbell_Rear_Lunge', 'Dumbbell_Deadlift']],
  'Glutes (side)': [['Side_Leg_Raises', 'Clamshell'], []],
  'Hips (outer)': [['Side_Leg_Raises', 'Clamshell'], []],
  'Inner thigh (adductors)': [['Side_Lunge'], ['Plie_Dumbbell_Squat']],
  'Calves': [['Single_Leg_Calf_Raise_Step'], []],
  'Abs': [['Reverse_Crunch', 'Crunches', 'Plank'], []],
  'Obliques': [['Side_Bridge', 'Russian_Twist'], []],
  'Hip flexors': [['Reverse_Crunch'], []],
};
const CARDIO = [['Jumping_Jacks', 'High_Knees'], []];
const FITS = [0, 1].map(k => new Set([...Object.values(HOME), CARDIO].flatMap(v => v[k])));
// bodyweight moves in the library that still need a bar, a bench or parallel bars
const NEEDS = new Set(['Bench_Dips', 'Chin-Up', 'Decline_Push-Up', 'Dips_-_Triceps_Version', 'Dips_-_Chest_Version', 'Hanging_Leg_Raise', 'Hanging_Knee_Raise', 'Hanging_Pike',
  'Incline_Push-Up', 'Inverted_Row', 'Pullups', 'Dead_Hang', 'Copenhagen_Plank', 'Bulgarian_Split_Squat', 'Flat_Bench_Lying_Leg_Raise', 'Body_Tricep_Press']);
const bench = x => (x.gear || []).length > 0;
// can this exercise stay as it is?
const fits = (x, db) => FITS[0].has(x.id) || (db && FITS[1].has(x.id)) || (!NEEDS.has(x.id) && !bench(x) && (x.eq === 'Bodyweight' || (db && x.eq === 'Dumbbell')));
export const needsGym = (items, d) => items.some(it => { const x = d.byId.get(it.exerciseId); return x && isLeft(it) && !fits(x, false); });

// up to 2 moves: its own alternatives that fit come first, then the list above
function homeMoves(x, db, used) {
  const row = x.log === 'min' || x.cat === 'cardio' ? CARDIO : HOME[x.mainEn] || HOME[String(x.mainEn).replace(/ \(.*/, '')] || [[], []];
  const list = db ? [...row[1], ...row[0]] : row[0];
  const own = (x.alt || []).map(a => a[0]).filter(id => FITS[0].has(id) || (db && FITS[1].has(id)));
  return [...new Set([...own, ...list])].filter(id => id !== x.id && !used.has(id)).slice(0, 2);
}

// the sheet: every exercise that needs the gym, with one or two moves to tick. Nothing is ticked beforehand: the person confirms each one.
// onDone gets Map(item index -> exercise)
export function openHome(items, d, onDone) {
  let db = false; const pick = new Map();
  const wrap = document.createElement('div'), L = data.langAttr();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet picker" style="z-index:41;padding-bottom:0" role="dialog" aria-modal="true" aria-label="No gym today">
    <div class="sheet-head"><div class="hold-t"><h2>No gym today?</h2><p class="muted small">Tick what you want to swap. Only for this workout, your plan stays the same.</p></div></div>
    <div class="chips wrap" id="sw-own"><button class="chip" type="button" data-db="">I have nothing</button><button class="chip" type="button" data-db="1">I have dumbbells</button></div>
    <div id="sw-list"></div>
    <div class="mp-foot"><button class="btn full" type="button" id="sw-go"></button></div></section>`;
  document.body.appendChild(wrap);
  const $ = s => wrap.querySelector(s), used = new Set(items.map(i => i.exerciseId));
  const foot = () => { const n = pick.size; $('#sw-go').disabled = !n; $('#sw-go').textContent = n ? `Swap ${n} exercise${n === 1 ? '' : 's'}` : 'Tick a move to swap'; };
  const paint = () => {
    wrap.querySelectorAll('[data-db]').forEach(b => { const on = !!b.dataset.db === db; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#sw-list').innerHTML = items.map((it, i) => {
      const x = d.byId.get(it.exerciseId); if (!x || !isLeft(it) || fits(x, db)) return '';
      const opts = homeMoves(x, db, used).map(id => d.byId.get(id)).filter(Boolean);
      return `<div class="sw-ex"><p><span class="muted small">Instead of</span> <b${L}>${esc(x.name)}</b></p>${opts.length
        ? opts.map(y => `<label class="check"><input type="checkbox" data-i="${i}" value="${esc(y.id)}" ${pick.get(i) === y ? 'checked' : ''}><span${L}>${esc(y.name)}</span></label>`).join('')
        : `<p class="muted small">No close match ${db ? 'with dumbbells' : 'without equipment'}. Keep it, or skip it today.</p>`}</div>`;
    }).join('') || '<p class="muted">Every exercise already works without a gym.</p>';
    foot();
  };
  wrap.querySelector('.scrim').onclick = () => wrap.remove();
  $('#sw-own').onclick = e => { const b = e.target.closest('[data-db]'); if (!b) return; db = !!b.dataset.db; pick.clear(); paint(); };
  $('#sw-list').addEventListener('change', e => {
    const c = e.target, i = +c.dataset.i;
    if (c.checked) { pick.set(i, d.byId.get(c.value)); wrap.querySelectorAll(`[data-i="${i}"]`).forEach(o => { if (o !== c) o.checked = false; }); } else pick.delete(i);
    // the same move for two exercises: the later tick wins
    if (c.checked) for (const [k, y] of [...pick]) if (k !== i && y.id === c.value) { pick.delete(k); wrap.querySelectorAll(`[data-i="${k}"]`).forEach(o => { o.checked = false; }); }
    foot();
  });
  $('#sw-go').onclick = () => { wrap.remove(); onDone(pick); };
  paint();
}
