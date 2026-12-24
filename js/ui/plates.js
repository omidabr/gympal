// Plate helper: "each side 10 + 2.5". Only a guide: the plates your gym has are yours to set (the bar weight is per exercise, see gear.js).
import * as db from '../db.js';
import * as U from '../units.js';

// one list per unit; saved as cfg.plates (kilos) and cfg.lb (pounds)
const ALL = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [55, 45, 35, 25, 10, 5, 2.5, 1.25] };
const DEFAULT_LB = [45, 35, 25, 10, 5, 2.5];
const KEY = () => (U.isLb() ? 'lb' : 'plates');
export const mine = cfg => (cfg && cfg[KEY()]) || (U.isLb() ? DEFAULT_LB : []);
const DEFAULT = { bar: 20, plates: [20, 15, 10, 5, 2.5, 1.25] };

export async function load() {
  const v = await db.getSetting('plates', null);
  return v && v.plates ? v : { ...DEFAULT, plates: [...DEFAULT.plates] };
}
const save = cfg => db.setSetting('plates', cfg);
const num = n => String(+n.toFixed(2));

// "each side 10 + 2.5" for a total in kilos (bar included), or '' when there is nothing useful to say
export function sides(total, cfg) {
  if (!(total > 0)) return '';
  const bar = U.val(cfg.bar); total = U.val(total);   // from here on in the unit on screen
  if (Math.abs(total - bar) < 0.001) return 'just the bar';
  if (total < bar) return 'lighter than the bar';
  let rest = Math.round(((total - bar) / 2) * 100); // hundredths, per side
  const used = [];
  for (const p of [...mine(cfg)].sort((a, b) => b - a)) {
    const c = Math.round(p * 100);
    while (rest >= c) { used.push(p); rest -= c; }
  }
  if (!used.length) return 'no plate fits';
  const text = 'each side ' + used.map(num).join(' + ');
  return rest > 0 ? text + ' (closest: ' + num(total - rest * 2 / 100) + ' ' + U.unit() + ')' : text;
}

// the plates your gym has (Settings, and the "What are you using?" sheet). The bar weight is picked on each exercise.
export async function mount(el, onChange) {
  const cfg = await load(), key = KEY();
  el.innerHTML = `<div class="chips wrap" data-plates>${ALL[U.unit()].map(p => `<button class="chip${mine(cfg).includes(p) ? ' on' : ''}" type="button" data-plate="${p}" aria-pressed="${mine(cfg).includes(p)}">${p}</button>`).join('')}</div>`;
  el.onclick = async e => {
    const p = e.target.closest('[data-plate]'); if (!p) return;
    const v = +p.dataset.plate; const had = mine(cfg); cfg[key] = had.includes(v) ? had.filter(x => x !== v) : [...had, v];
    p.classList.toggle('on', cfg[key].includes(v)); p.setAttribute('aria-pressed', cfg[key].includes(v));
    await save(cfg); onChange && onChange(cfg);
  };
}
