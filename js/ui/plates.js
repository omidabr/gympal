// Plate helper: "bar 20, each side 10". Only a guide: the bar weight and the plates your gym has are yours to set.
import * as db from '../db.js';

export const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const DEFAULT = { bar: 20, plates: [20, 15, 10, 5, 2.5, 1.25] };

export async function load() {
  const v = await db.getSetting('plates', null);
  return v && v.plates ? v : { ...DEFAULT, plates: [...DEFAULT.plates] };
}
const save = cfg => db.setSetting('plates', cfg);
const num = n => String(+n.toFixed(2));

// returns a short grey line, or '' when there is nothing useful to say
export function line(kg, cfg) {
  const total = parseFloat(kg);
  if (!(total > 0)) return '';
  const bar = cfg.bar;
  if (Math.abs(total - bar) < 0.001) return 'just the bar (' + num(bar) + ')';
  if (total < bar) return 'lighter than the bar (' + num(bar) + ')';
  let rest = Math.round(((total - bar) / 2) * 100); // hundredths of a kg, per side
  const used = [];
  for (const p of [...cfg.plates].sort((a, b) => b - a)) {
    const c = Math.round(p * 100);
    while (rest >= c) { used.push(p); rest -= c; }
  }
  if (!used.length) return 'bar ' + num(bar) + ' (no plate fits)';
  const text = 'bar ' + num(bar) + ', each side ' + used.map(num).join(' + ');
  return rest > 0 ? text + ' (closest: ' + num(total - rest * 2 / 100) + ' kg)' : text;
}

// form used in the sheet and in Settings
export async function mount(el, onChange) {
  const cfg = await load();
  const bars = [20, 15, 10];
  const draw = () => {
    const custom = !bars.includes(cfg.bar);
    el.innerHTML = `<p class="muted small">Bar weight (change it if you use a lighter bar or an EZ bar)</p>
    <div class="chips wrap" data-bars>${bars.map(b => `<button class="chip${cfg.bar === b ? ' on' : ''}" data-bar="${b}">${b} kg</button>`).join('')}
      <label class="chip${custom ? ' on' : ''}">Other <input class="in-mini" inputmode="decimal" data-custom value="${custom ? cfg.bar : ''}" aria-label="Other bar weight in kilos" placeholder="kg"></label></div>
    <p class="muted small">Plates your gym has (kg)</p>
    <div class="chips wrap" data-plates>${ALL_PLATES.map(p => `<button class="chip${cfg.plates.includes(p) ? ' on' : ''}" data-plate="${p}" aria-pressed="${cfg.plates.includes(p)}">${p}</button>`).join('')}</div>`;
  };
  draw();
  const commit = async () => { await save(cfg); onChange && onChange(cfg); };
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-bar]');
    if (b) { cfg.bar = +b.dataset.bar; await commit(); return draw(); }
    const p = e.target.closest('[data-plate]');
    if (p) {
      const v = +p.dataset.plate; cfg.plates = cfg.plates.includes(v) ? cfg.plates.filter(x => x !== v) : [...cfg.plates, v];
      p.classList.toggle('on', cfg.plates.includes(v)); p.setAttribute('aria-pressed', cfg.plates.includes(v)); await commit();
    }
  });
  el.addEventListener('input', async e => {
    const c = e.target.closest('[data-custom]'); if (!c) return;
    const v = parseFloat(c.value.replace(',', '.'));
    if (v > 0 && v < 100) { cfg.bar = v; await commit(); }
  });
}

export function openSheet(onChange) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
    <section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Bar and plates">
      <div class="sheet-head"><h2>Bar and plates</h2><button class="btn ghost" id="pl-close">Close</button></div><div id="pl-form"></div></section>`;
  document.body.appendChild(wrap);
  const close = () => { wrap.remove(); onChange && onChange(); };
  wrap.querySelector('.scrim').onclick = close; wrap.querySelector('#pl-close').onclick = close;
  mount(wrap.querySelector('#pl-form'));
}
