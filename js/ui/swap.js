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
