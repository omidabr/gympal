// Plate helper: "each side 10 + 2.5". Only a guide: the plates your gym has are yours to set (the bar weight is per exercise, see gear.js).
import * as db from '../db.js';

export const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const DEFAULT = { bar: 20, plates: [20, 15, 10, 5, 2.5, 1.25] };

export async function load() {
  const v = await db.getSetting('plates', null);
  return v && v.plates ? v : { ...DEFAULT, plates: [...DEFAULT.plates] };
}
const save = cfg => db.setSetting('plates', cfg);
const num = n => String(+n.toFixed(2));

// "each side 10 + 2.5" for a total (bar included), or '' when there is nothing useful to say
export function sides(total, cfg) {
  const bar = cfg.bar;
  if (!(total > 0)) return '';
  if (Math.abs(total - bar) < 0.001) return 'just the bar';
  if (total < bar) return 'lighter than the bar';
  let rest = Math.round(((total - bar) / 2) * 100); // hundredths of a kg, per side
  const used = [];
  for (const p of [...cfg.plates].sort((a, b) => b - a)) {
    const c = Math.round(p * 100);
    while (rest >= c) { used.push(p); rest -= c; }
  }
  if (!used.length) return 'no plate fits';
  const text = 'each side ' + used.map(num).join(' + ');
  return rest > 0 ? text + ' (closest: ' + num(total - rest * 2 / 100) + ' kg)' : text;
}

// the plates your gym has (Settings, and the "What are you using?" sheet). The bar weight is picked on each exercise.
export async function mount(el, onChange) {
  const cfg = await load();
  el.innerHTML = `<div class="chips wrap" data-plates>${ALL_PLATES.map(p => `<button class="chip${cfg.plates.includes(p) ? ' on' : ''}" type="button" data-plate="${p}" aria-pressed="${cfg.plates.includes(p)}">${p}</button>`).join('')}</div>`;
  el.addEventListener('click', async e => {
    const p = e.target.closest('[data-plate]'); if (!p) return;
    const v = +p.dataset.plate; cfg.plates = cfg.plates.includes(v) ? cfg.plates.filter(x => x !== v) : [...cfg.plates, v];
    p.classList.toggle('on', cfg.plates.includes(v)); p.setAttribute('aria-pressed', cfg.plates.includes(v));
    await save(cfg); onChange && onChange(cfg);
  });
}
