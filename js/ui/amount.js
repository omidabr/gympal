// "How much?": the sheet that opens when you tap a food, in the diary and in the recipe calculator. DESIGN.md "Food diary".
import * as foods from '../foods.js';

// a number between − and +, with half steps for eggs and glasses and steps of 10 for grams
export function stepper(id, value, label) {
  return `<div class="stepper fd-step"><button class="btn ghost" type="button" data-by="-1" aria-label="Less">−</button>
    <input class="search" id="${id}" inputmode="decimal" maxlength="6" autocomplete="off" aria-label="${label}" value="${value}">
    <button class="btn ghost" type="button" data-by="1" aria-label="More">+</button></div>`;
}
export function wireStepper(box, { step, min, max, onChange }) {
  const input = box.querySelector('input'), read = () => parseFloat(input.value.replace(',', '.'));
  box.querySelectorAll('[data-by]').forEach(b => b.onclick = () => {
    const s = step(), n = (read() || 0) + s * b.dataset.by;
    input.value = Math.min(max(), Math.max(min(), Math.round(n * 100) / 100)); onChange();
  });
  input.addEventListener('input', onChange);
  return { input, read };
}

// opts: { grams, macros, q, u, ok, onOk(entry), onRemove, onEdit }
export function open(f, { grams = false, macros = false, q, u, ok = 'Add', onOk, onRemove, onEdit }) {
  const list = foods.units(f, grams);
  if (u && !list.includes(u)) list.push(u);   // saved in grams before: keep showing it that way
  let unit = u || list[0];
  const first = () => unit === 'g' ? ((f.m || [])[0] || [0, 100])[1] : 1;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:calc(var(--safe-b) + 24px)" aria-label="${foods.esc(f.n)}">
    <div class="sheet-head"><div><h2>${foods.nameHTML(f)}</h2>${foods.enUnder(f) ? `<p class="muted small">${foods.esc(f.n)}</p>` : ''}</div></div>
    ${list.length > 1 ? `<div class="chips wrap" role="group" aria-label="Measure">${list.map(x => `<button class="chip" type="button" data-u="${foods.esc(x)}">${x === 'g' ? 'grams' : foods.esc(x)}</button>`).join('')}</div>` : ''}
    ${stepper('am-q', q || first(), 'How much')}
    <p class="fd-sum" id="am-sum" role="status"></p>
    <button class="btn full" type="button" id="am-ok">${ok}</button>
    ${onRemove || onEdit ? `<div class="pr-links fd-mid">${onRemove ? '<button class="btn-text" type="button" id="am-del">Remove</button>' : ''}${onEdit ? '<button class="btn-text" type="button" id="am-edit">Change this food</button>' : ''}</div>` : ''}</section>`;
  document.body.appendChild(wrap);
  const $ = s => wrap.querySelector(s), close = () => wrap.remove();
  const max = () => unit === 'g' ? 3000 : 50;
  const st = wireStepper($('.stepper'), { step: () => unit === 'g' ? 10 : 0.5, min: () => unit === 'g' ? 10 : 0.5, max, onChange: () => paint() });
  const now = () => { const n = st.read(); return n > 0 && n <= max() ? foods.entry(f, n, unit) : null; };
  function paint() {
    wrap.querySelectorAll('[data-u]').forEach(b => { const on = b.dataset.u === unit; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const e = now(); $('#am-ok').disabled = !e;
    $('#am-sum').innerHTML = !e ? `Type a number up to ${max()}.` : `<b>${foods.range(e, foods.PROTEIN)} g protein</b><small>${foods.amount(e.q, e.u)}${f.v && unit !== 'g' ? ', about ' + Math.round(e.q * foods.gramsOf(f, unit)) + ' g' : ''}${macros ? '<br>' + foods.macroLine([e]) : ''}</small>`;
  }
  wrap.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { if (unit === b.dataset.u) return; unit = b.dataset.u; st.input.value = first(); paint(); });
  $('.scrim').onclick = close;
  $('#am-ok').onclick = () => { const e = now(); if (e) { close(); onOk(e); } };
  if (onRemove) $('#am-del').onclick = () => { close(); onRemove(); };
  if (onEdit) $('#am-edit').onclick = () => { close(); onEdit(); };
  paint();
}

// one text field and a button (the name of a saved meal or recipe)
export function askName({ title, text = '', placeholder, value = '', onOk }) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:calc(var(--safe-b) + 24px)" aria-label="${title}">
    <div class="sheet-head"><h2>${title}</h2></div>${text ? `<p class="muted small">${text}</p>` : ''}
    <label class="label" for="nm">Name</label><input class="search" id="nm" maxlength="60" autocomplete="off" placeholder="${placeholder}" value="${foods.esc(value)}">
    <button class="btn full" type="button" id="nm-ok">Save</button></section>`;
  document.body.appendChild(wrap);
  const input = wrap.querySelector('#nm');
  wrap.querySelector('.scrim').onclick = () => wrap.remove();
  const done = () => { const n = input.value.trim().replace(/\s+/g, ' '); if (!n) { input.focus(); return; } wrap.remove(); onOk(n); };
  wrap.querySelector('#nm-ok').onclick = done;
  input.onkeydown = e => { if (e.key === 'Enter') done(); };
  input.focus();
}
