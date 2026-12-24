// "Add your own food": a name and the protein, copied from the packet. Saved on this phone (setting `myFoods`).
import * as foods from '../foods.js';

export function open({ food = null, name = '', macros = false, onSaved, onDeleted }) {
  let per = food ? (food.v ? '100' : 'portion') : '100';
  const had = food ? food.v || food.lo : [null, null, null, null], weight = food && food.v && (food.m || [])[0] ? food.m[0][1] : '';
  const field = (i, label, unit) => `<label class="pr-kg fd-f"><span>${label}</span><input class="search" data-i="${i}" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="${unit}" value="${had[i] === null ? '' : Math.round(had[i] * 10) / 10}"></label>`;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:calc(var(--safe-b) + 24px)" aria-label="Your own food">
    <div class="sheet-head"><h2>${food ? 'Change this food' : 'Add your own food'}</h2></div>
    <label class="label" for="of-n">Name</label><input class="search" id="of-n" maxlength="60" autocomplete="off" placeholder="e.g. Protein bar" value="${foods.esc(food ? food.n : name)}">
    <h3 class="label">The numbers are for</h3><div class="chips wrap" role="group"><button class="chip" type="button" data-per="100">100 g</button><button class="chip" type="button" data-per="portion">1 portion</button></div>
    ${field(foods.PROTEIN, 'Protein, g', 'g')}
    ${macros ? field(foods.KCAL, 'Calories, kcal', 'kcal') + field(foods.CARBS, 'Carbs, g', 'g') + field(foods.FAT, 'Fat, g', 'g') : ''}
    <label class="pr-kg fd-f" id="of-w"><span>One portion weighs, g</span><input class="search" id="of-g" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="g" value="${weight}"></label>
    <p class="small" id="of-msg" role="status"></p>
    <button class="btn full" type="button" id="of-ok">Save</button>
    ${food ? '<div class="pr-links fd-mid"><button class="btn-text" type="button" id="of-del">Delete this food</button></div>' : ''}</section>`;
  document.body.appendChild(wrap);
  const $ = s => wrap.querySelector(s), msg = t => { $('#of-msg').textContent = t; };
  const num = el => { const t = el.value.trim().replace(',', '.'); return t === '' ? null : /^\d*\.?\d+$/.test(t) ? +t : NaN; };
  const paint = () => {
    wrap.querySelectorAll('[data-per]').forEach(b => { const on = b.dataset.per === per; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#of-w').hidden = per !== '100';
  };
  wrap.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { per = b.dataset.per; paint(); });
  $('.scrim').onclick = () => wrap.remove();
  $('#of-ok').onclick = async () => {
    const n = $('#of-n').value.trim().replace(/\s+/g, ' '), v = [...had], g = per === '100' ? num($('#of-g')) : null;
    if (!n) { msg('Give it a name first.'); $('#of-n').focus(); return; }
    wrap.querySelectorAll('[data-i]').forEach(el => { v[+el.dataset.i] = num(el); });
    if (v[foods.PROTEIN] === null) { msg('Type the protein. It can be 0.'); return; }
    if (v.some(Number.isNaN) || Number.isNaN(g) || g > 3000) { msg('One of the numbers looks wrong.'); return; }
    if (per === '100' && (v[1] || 0) + (v[2] || 0) + (v[3] || 0) > 101) { msg('In 100 g there cannot be more than 100 g of protein, carbs and fat together.'); return; }
    const f = { id: food ? food.id : '', n, ...(per === '100' ? { v, m: g ? [['portion', g]] : [] } : { u: 'portion', lo: v }) };
    wrap.remove(); onSaved(await foods.saveFood(f));
  };
  if (food) $('#of-del').onclick = async () => { wrap.remove(); await foods.removeFood(food.id); onDeleted(food); };
  wrap.addEventListener('input', () => msg(''));
  paint();
}
