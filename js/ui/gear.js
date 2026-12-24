// What weight to type, per exercise in a workout: the person picks the equipment (barbell, dumbbells, machine…)
// and, for a barbell, the bar weight. The choice is kept on the workout item (it.equip, it.bar) and remembered
// per exercise in the `exGear` setting, so next time it starts the same way.
// In pounds (js/units.js) the numbers on screen are pounds; s.kg and it.bar stay kilos.
// Stored set weights (s.kg) are always the TOTAL load, bar included, so History, progress and the weekly summary
// keep working. Only for a barbell the field shows "plates only" (s.kg minus the bar).
import * as db from '../db.js';
import * as plates from './plates.js';
import * as U from '../units.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => String(Math.round(n * 100) / 100);

export const GEAR = {
  barbell: { label: 'Barbell', hint: bar => `Type the plates only: add up every plate on the bar. The bar (${U.text(bar)}) is added for you.` },
  dumbbell: { label: 'Dumbbells', hint: () => `Add up all the dumbbells you hold. ${U.isLb() ? 'Two 20 lb dumbbells = 40 lb' : 'Two 10 kg dumbbells = 20 kg'}. One dumbbell = its own weight.` },
  machine: { label: 'Machine', hint: () => 'Type the weight shown on the machine (the stack or the display).' },
  cable: { label: 'Cable', hint: () => 'Type the weight shown on the stack.' },
  body: { label: 'Bodyweight', hint: () => 'Type only extra weight (belt, vest, a dumbbell). Leave it empty if you add none.' },
  other: { label: 'Other', hint: () => 'Type the total weight you lift (for example a kettlebell).' },
};
const ORDER = ['barbell', 'dumbbell', 'machine', 'cable', 'body', 'other'];

const FROM_EQ = { Barbell: 'barbell', Dumbbell: 'dumbbell', Machine: 'machine', Cable: 'cable', Bodyweight: 'body' };
const defaultEquip = x => FROM_EQ[x.eq] || 'other';
// EZ bars are lighter than a standard bar; they vary (often 7 to 12 kg), so 10 is only a start
const defaultBar = x => /\bez\b|ez-bar|preacher/i.test(x.nameEn || x.name) ? U.bars()[2][0] : U.bars()[0][0];

let remembered = null;
async function mem() { if (!remembered) remembered = (await db.getSetting('exGear', {}).catch(() => ({}))) || {}; return remembered; }

// fill it.equip / it.bar for every weight-and-reps item that has none yet; returns true if anything changed
export async function resolveAll(items, byId) {
  const m = await mem(); let changed = false;
  for (const it of items) {
    // the unit changed in Settings since this bar was picked: the same bar of the other kind (not once a set is done)
    if (it.bar && U.bar(it.bar) !== it.bar && !it.sets.some(s => s.done)) { it.bar = U.bar(it.bar); changed = true; }
    const x = byId.get(it.exerciseId); if (!x || (x.log || 'wr') !== 'wr' || it.equip) continue;
    const r = m[x.id] || {};
    it.equip = GEAR[r.equip] ? r.equip : defaultEquip(x);
    if (it.equip === 'barbell') it.bar = r.bar > 0 ? U.bar(r.bar) : defaultBar(x);
    changed = true;
  }
  return changed;
}
const isBar = it => it.equip === 'barbell' && it.bar > 0;

// the number shown in the field, and the number stored from what was typed
export function shown(it, kg) {
  if (kg === '' || kg == null) return kg ?? '';
  const v = U.val(kg);
  return isNaN(v) ? kg : num(isBar(it) ? Math.max(0, v - U.val(it.bar)) : v);
}
export function stored(it, typed) {
  const t = String(typed).replace(',', '.');
  if (!isBar(it) || t === '') return U.toKg(t);
  const v = parseFloat(t);
  return isNaN(v) ? t : U.toKg(num(v + U.val(it.bar)));
}
export const placeholder = () => U.unit();
export const label = it => isBar(it) ? `Plates in ${U.word()} (bar not included)` : 'Weight in ' + U.word();

// the small chip + plain hint above the sets
export function headHTML(it) {
  const g = GEAR[it.equip]; if (!g) return '';
  const chip = g.label + (isBar(it) ? ' · bar ' + U.text(it.bar) : '');
  return `<div class="wgear"><button class="chip gear-chip" type="button" data-gear aria-haspopup="dialog" aria-label="Equipment: ${esc(chip)}. Change">${esc(chip)} <span aria-hidden="true">▾</span></button>
    <p class="small muted gear-hint">${esc(g.hint(it.bar))}</p></div>`;
}
// the grey line under a barbell set: "= 60 kg with the bar · each side 20"
export function totalLine(it, kg, cfg) {
  if (!isBar(it)) return '';
  const total = parseFloat(String(kg).replace(',', '.'));
  if (!(total > 0)) return '';
  const side = plates.sides(total, { ...cfg, bar: it.bar });
  return '= ' + U.text(total) + ' with the bar' + (side ? ' · ' + side : '');
}
// "Last" line words, when last time used other equipment
export const lastTag = (lastIt, it) => lastIt && lastIt.equip && lastIt.equip !== it.equip && GEAR[lastIt.equip] ? GEAR[lastIt.equip].label.toLowerCase() : '';

// change equipment or bar for one item. Typed numbers stay the same on screen; the stored totals follow.
function apply(it, equip, bar) {
  const oldBar = isBar(it) ? it.bar : 0;
  it.equip = equip;
  if (equip === 'barbell') it.bar = bar; else delete it.bar;
  const newBar = isBar(it) ? it.bar : 0;
  if (oldBar !== newBar) for (const s of it.sets) {
    const v = parseFloat(String(s.kg ?? '').replace(',', '.'));
    if (!isNaN(v)) s.kg = String(Math.round((Math.max(0, v - oldBar) + newBar) * 1000) / 1000);
  }
}

export async function openSheet(it, x, onDone) {
  const m = await mem();
  let equip = it.equip || defaultEquip(x), bar = it.bar || (m[x.id] && U.bar(m[x.id].bar)) || defaultBar(x);
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
    <section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="What are you using?">
      <div class="sheet-head"><h2>What are you using?</h2></div><div id="gr-form"></div></section>`;
  document.body.appendChild(wrap);
  const form = wrap.querySelector('#gr-form');
  const draw = () => {
    const custom = !U.bars().some(b => b[0] === bar);
    form.innerHTML = `<p class="muted small">For ${esc(x.name)}, in this workout and next time.</p>
      <div class="chips wrap">${ORDER.map(k => `<button class="chip${k === equip ? ' on' : ''}" type="button" data-eq="${k}" aria-pressed="${k === equip}">${GEAR[k].label}</button>`).join('')}</div>
      <p class="small gear-hint">${esc(GEAR[equip].hint(bar))}</p>
      ${equip === 'barbell' ? `<p class="muted small"><b>Bar weight</b></p>
      <div class="chips wrap">${U.bars().map(([kg, nm]) => `<button class="chip${kg === bar ? ' on' : ''}" type="button" data-bar="${kg}" aria-pressed="${kg === bar}">${nm} · ${U.text(kg)}</button>`).join('')}
        <label class="chip${custom ? ' on' : ''}">Other <input class="in-mini" inputmode="decimal" data-custom value="${custom ? U.show(bar) : ''}" aria-label="Other bar weight in ${U.word()}" placeholder="${U.unit()}"></label></div>
      <p class="muted small">Bars differ: women's and short bars are often ${U.isLb() ? '35 lb' : '15 kg'} or less, EZ bars about ${U.isLb() ? '15 to 25 lb' : '7 to 12 kg'}. If you're not sure, ask the gym staff.</p>
      <p class="muted small"><b>Plates your gym has</b> (for the "each side" line)</p><div id="gr-plates"></div>` : ''}
      <button class="btn full" type="button" id="gr-ok">Done</button>`;
    if (equip === 'barbell') plates.mount(form.querySelector('#gr-plates'));
  };
  draw();
  // every way of closing keeps the choice (Done, the x, swipe down, Back)
  let shut = false;
  const close = async () => {
    if (shut) return; shut = true;
    wrap.remove();
    apply(it, equip, bar);
    m[x.id] = equip === 'barbell' ? { equip, bar } : { equip };
    await db.setSetting('exGear', m);
    onDone && onDone();
  };
  wrap.querySelector('.scrim').onclick = close;
  form.addEventListener('click', e => {
    const q = e.target.closest('[data-eq]'); if (q) { equip = q.dataset.eq; return draw(); }
    const b = e.target.closest('[data-bar]'); if (b) { bar = +b.dataset.bar; return draw(); }
    if (e.target.closest('#gr-ok')) return close();
  });
  form.addEventListener('input', e => {
    const c = e.target.closest('[data-custom]'); if (!c) return;
    const v = parseFloat(c.value.replace(',', '.'));
    if (v > 0 && +U.toKg(v) < 100) { bar = +U.toKg(v); form.querySelector('.gear-hint').textContent = GEAR.barbell.hint(bar); }
  });
}
