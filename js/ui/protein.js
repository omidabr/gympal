// The optional protein counter on the Food tab (switched on in Settings, `proteinBar`). DESIGN.md "Food tab".
// The person types their own daily number (`proteinGoal`); the app never sets one. Each tap adds one entry to the day.
import * as db from '../db.js';
import * as food from '../food.js';
import * as foods from '../foods.js';
import { menu } from './hold.js';

export const isOn = async () => !!(await db.getSetting('proteinBar', false));

const COMMON = [['egg', 'egg'], ['chicken-breast', 'portion (100 g)'], ['beef-steak', 'portion (100 g)'], ['salmon', 'portion (100 g)'],
  ['tuna-water', 'small tin, drained (100 g)'], ['milk-whole', 'glass (200 ml)'], ['yogurt-whole', 'small pot (150 g)'], ['feta', 'matchbox piece (30 g)'],
  ['lentils', 'bowl (200 g)'], ['chickpeas-can', 'half a tin (120 g)'], ['tofu-firm', 'portion (100 g)'], ['almonds', 'handful (30 g)'], ['bread-whole', 'slice']];

// 1.4 to 2.0 g of protein per kg of body weight a day, for people who train (ISSN position stand). Rounded to 5 g.
export const range = kg => kg >= 25 && kg <= 300 ? [1.4, 2].map(f => Math.round(kg * f / 5) * 5) : null;

// a small sheet with one number field; onOk gets the whole number, or null when it is empty
function numberSheet({ title, html = '', label, value = '', max, min = 1, ok, onOk, wire }) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:calc(var(--safe-b) + 24px)" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="sheet-head"><h2>${title}</h2></div>${html}
    <label class="label" for="pr-num">${label}</label>
    <input class="search" id="pr-num" inputmode="numeric" maxlength="4" placeholder="g" autocomplete="off" value="${value}">
    <p class="small" id="pr-msg" role="status"></p>
    <button class="btn full" type="button" id="pr-ok">${ok}</button></section>`;
  document.body.appendChild(wrap);
  const input = wrap.querySelector('#pr-num');
  wrap.querySelector('.scrim').onclick = () => wrap.remove();
  const done = () => {
    const t = input.value.trim(), n = Math.round(parseFloat(t.replace(',', '.')));
    if (t && !(n >= min && n <= max)) { wrap.querySelector('#pr-msg').textContent = `Type a number from ${min} to ${max}.`; return; }
    wrap.remove(); onOk(t ? n : null);
  };
  wrap.querySelector('#pr-ok').onclick = done;
  input.addEventListener('input', () => { wrap.querySelector('#pr-msg').textContent = ''; });
  input.onkeydown = e => { if (e.key === 'Enter') done(); };
  if (wire) wire(wrap);
  return input;
}

// draws the counter into el; day is the record on screen, key its date
export async function mount(el, day, key) {
  const goal = +(await db.getSetting('proteinGoal', 0)) || 0;
  const again = () => mount(el, day, key);
  const add = async (g, name) => { day.protein.push(name ? { g, name } : { g }); await food.saveDay(day, key); again(); };
  const sum = Math.round(foods.dayProtein(day)), last = day.protein[day.protein.length - 1];
  el.innerHTML = `<div class="pr-top"><h2>Protein</h2><span><b>${sum} g</b>${goal ? ` <span class="muted">of ${goal} g</span>` : ''}</span></div>
    ${goal ? `<div class="pr-bar" role="progressbar" aria-label="Protein today" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(sum, goal)}"><i style="width:${Math.min(100, sum / goal * 100).toFixed(1)}%"></i></div>` : ''}
    <div class="grid"><button class="btn ghost" type="button" data-g="10">+10 g</button><button class="btn ghost" type="button" data-g="20">+20 g</button><button class="btn ghost" type="button" id="pr-own">Other</button></div>
    <div class="pr-links"><button class="btn-text" type="button" id="pr-foods">Common foods</button><button class="btn-text" type="button" id="pr-goal">How much protein?</button>${last ? `<button class="btn-text" type="button" id="pr-undo" aria-label="Take back the last ${last.g} g">Undo</button>` : ''}</div>`;
  const $ = s => el.querySelector(s);
  el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => add(+b.dataset.g));
  $('#pr-own').onclick = () => numberSheet({ title: 'Add protein', label: 'Grams of protein', max: 300, ok: 'Add', onOk: n => { if (n) add(n); } }).focus();
  $('#pr-foods').onclick = () => common(add);
  $('#pr-goal').onclick = () => goalSheet(goal, again);
  if (last) $('#pr-undo').onclick = async () => { day.protein.pop(); await food.saveDay(day, key); again(); };
}

// a short list for the quick counter; the numbers come from the food list (js/foods.js), so they match the diary
async function common(add) {
  await foods.load();
  menu({ title: 'Common foods', sub: 'About how much protein. Tap to add it.', actions: COMMON.map(([id, u]) => {
    const f = foods.get(id), g = Math.round(foods.entry(f, 1, u).lo[foods.PROTEIN]), name = f.n + ', ' + foods.amount(1, u);
    return { label: name, sub: 'about ' + g + ' g protein', run: () => add(g, name) };
  }) });
}

// "How much protein?": a range from body weight, always a range, and the person still types their own number.
// The weight comes from Settings; one typed here is used only for this sum (saving it would switch on the calorie estimate).
async function goalSheet(goal, again) {
  const kg = await db.getSetting('bodyKg', '');
  numberSheet({ title: 'How much protein?', label: 'My number, grams a day', value: goal || '', min: 20, max: 400, ok: 'Save',
    html: `<label class="pr-kg"><span>Body weight, kg</span><input class="search" id="pr-kg" inputmode="decimal" maxlength="5" placeholder="kg" autocomplete="off" value="${kg}"></label>
      <p class="pr-range" id="pr-range" role="status"></p>
      <p class="muted small">For healthy adults who train: 1.4 to 2.0 g for each kg of body weight a day (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC2117006/" target="_blank" rel="noopener">International Society of Sports Nutrition</a>). It is a guide, not a target. <b>Kidney disease or pregnant? Ask a doctor first.</b></p>`,
    wire: wrap => {
      const f = wrap.querySelector('#pr-kg'), out = wrap.querySelector('#pr-range');
      const paint = () => { const r = range(parseFloat(f.value.replace(',', '.'))); out.innerHTML = r ? `About <b>${r[0]} to ${r[1]} g</b> a day` : 'Type your weight to see a range.'; };
      f.addEventListener('input', paint); paint();
    },
    onOk: async n => { await db.setSetting('proteinGoal', n || 0); again(); } });
}
