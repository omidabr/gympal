// Warm-up sets (DESIGN.md "Warm-up sets"): a few lighter sets before the first exercise for a muscle group,
// worked out from the weight of set 1. Optional: ticking one is not a set, is never logged, starts no rest
// timer and no clock. The ticks are kept on the workout item as `it.wu` ([true, false, …], by step).
// Only a rule of thumb, not a plan: the app never suggests the working weight itself.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => String(Math.round(n * 100) / 100);

// the muscle groups an exercise works as Main, and as Main or Secondary
const groupsOf = (x, lv) => new Set((x && x.muscles || []).filter(m => lv.includes(m[1])).map(m => m[2]));

const weighted = (it, x) => !!x && (x.log || 'wr') === 'wr' && it.equip !== 'body';
// true for the first weighted exercise of the workout, and for a later multi-joint (compound) exercise that is the
// first one for one of its main muscle groups (a group counts as warm once an earlier exercise worked it as
// Main or Secondary). Small one-joint moves later on (calf raise, abductor) get none: they start light anyway.
export function wanted(items, idx, byId) {
  const it = items[idx], x = byId.get(it.exerciseId);
  if (!weighted(it, x)) return false;
  if (!items.slice(0, idx).some(o => weighted(o, byId.get(o.exerciseId)))) return true;
  if (x.mech !== 'compound') return false;
  const main = groupsOf(x, ['M']); if (!main.size) return false;
  const warm = new Set();
  for (let i = 0; i < idx; i++) groupsOf(byId.get(items[i].exerciseId), ['M', 'S']).forEach(g => warm.add(g));
  return [...main].some(g => !warm.has(g));
}

// the working weight: set 1, or the first set with a weight
const workKg = it => { for (const s of it.sets) { const v = parseFloat(String(s.kg ?? '').replace(',', '.')); if (v > 0) return v; } return 0; };

// steps for one item: [{ kg, reps, bar? }]. Barbell: the empty bar ×10, ~50% ×5, ~75% ×3 (Omid's bench ramp-up).
// Other equipment: ~50% ×8, ~75% ×3. Rounded down to what is easy to load; a step that is not lighter than the
// next one, or not lighter than the working weight, is left out.
export function steps(it, cfg) {
  const work = workKg(it); if (!work) return [];
  const bar = it.equip === 'barbell' && it.bar > 0 ? it.bar : 0;
  if (bar && work <= bar) return [];
  let unit = it.equip === 'machine' || it.equip === 'cable' ? 5 : it.equip === 'dumbbell' ? 2 : 2.5;
  if (bar) unit = 2 * Math.min(...((cfg && cfg.plates && cfg.plates.length) ? cfg.plates : [1.25]));
  // rounded down: a warm-up set is better a little too light than too heavy
  const round = kg => bar ? bar + Math.floor((kg - bar) / unit + 1e-9) * unit : Math.floor(kg / unit + 1e-9) * unit;
  const raw = bar ? [{ kg: bar, reps: 10, bar: true }, { kg: round(work * 0.5), reps: 5 }, { kg: round(work * 0.75), reps: 3 }]
    : [{ kg: round(work * 0.5), reps: 8 }, { kg: round(work * 0.75), reps: 3 }];
  const out = [];
  for (const s of raw) {
    if (!(s.kg > 0) || s.kg >= work - 0.001) continue;
    if (out.length && s.kg <= out[out.length - 1].kg + 0.001) continue;
    out.push(s);
  }
  return out;
}

// the row above the sets. sides(total) gives "each side 10" for a barbell (from plates.js).
export function rowHTML(it, cfg, sides) {
  const list = steps(it, cfg), ticks = it.wu || [];
  if (!list.length) return workKg(it) ? '<div data-wus-box hidden></div>'   // too light for lighter sets
    : '<div class="wus" data-wus-box><p class="wus-cap">Warm-up sets <span>· optional</span></p><p class="small muted">Type the weight for set 1 to see your warm-up sets.</p></div>';
  return `<div class="wus" data-wus-box><p class="wus-cap">Warm-up sets <span>· optional, not logged</span></p>
    <div class="wus-row">${list.map((s, i) => {
      const on = !!ticks[i], what = (s.bar ? 'Bar' : num(s.kg) + ' kg') + ' × ' + s.reps;
      const sub = !s.bar && it.equip === 'barbell' ? sides(s.kg) : s.bar ? num(s.kg) + ' kg' : '';
      return `<button class="wus-b${on ? ' on' : ''}" type="button" data-wus="${i}" aria-pressed="${on}" aria-label="${on ? 'Undo' : 'Done'}: warm-up set ${i + 1}, ${esc(what)}"><b>${esc(what)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button>`;
    }).join('')}</div>
    <p class="small muted wus-hint">From set 1 (${esc(num(workKg(it)))} kg). Easy reps, short rest. Skip any you don't need.</p></div>`;
}

export const anyDone = items => (items || []).some(it => (it.wu || []).some(Boolean));
