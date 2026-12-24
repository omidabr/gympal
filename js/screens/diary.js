// The food diary (#/food/diary, one day at a time) and "Add food" (#/food/add/<day>/<meal>). DESIGN.md "Food diary".
import { date as dateText } from '../persian.js';
import * as db from '../db.js';
import * as food from '../food.js';
import * as foods from '../foods.js';
import * as amount from '../ui/amount.js';
import * as own from '../ui/ownfood.js';
import * as undo from '../ui/undo.js';
import * as energy from './foodenergy.js';
import * as calc from './foodcalc.js';
import { menu } from '../ui/hold.js';

const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const asDate = key => new Date(key + 'T12:00');
const move = (key, n) => { const d = asDate(key); d.setDate(d.getDate() + n); return food.today(d); };
const dayName = key => key === food.today() ? 'Today' : key === move(food.today(), -1) ? 'Yesterday' : dateText(asDate(key), { weekday: 'long' }, 'en-GB');

// one line of a list: name, small text under it, protein on the right
export const row = (attr, name, sub, right) => `<button class="hm-row" type="button" ${attr}><span>${name}${sub ? `<small>${sub}</small>` : ''}</span>${right ? `<span class="go">${right}</span>` : ''}</button>`;
export const itemRow = (e, attr) => row(attr, foods.nameHTML(e), foods.enUnder(e) + foods.esc(foods.amount(e.q, e.u)), foods.range(e, foods.PROTEIN) + ' g');

export async function render(view, date) {
  const today = food.today(), key = isDate(date) && date < today ? date : today;
  const [, day, macros, grams, goal, need] = await Promise.all([foods.load(), food.getDay(key), foods.showMacros(), foods.inGrams(), db.getSetting('proteinGoal', 0), energy.mine()]);
  const items = foods.dayItems(day), total = Math.round(foods.dayProtein(day)), quick = foods.quick(day);
  view.innerHTML = `<p><a href="#/food" class="back" data-back>‹ Back</a></p><h1>Food diary</h1>
    <div class="fd-day"><button class="btn ghost" type="button" id="fd-prev" aria-label="Day before">‹</button>
      <p><b>${dayName(key)}</b><small>${dateText(asDate(key), { day: 'numeric', month: 'long' }, 'en-GB')}</small></p>
      <button class="btn ghost" type="button" id="fd-next" aria-label="Day after" ${key === today ? 'disabled' : ''}>›</button></div>
    <div class="fd-total"><p class="pr-top"><span>Protein</span><span><b>about ${total} g</b>${+goal ? ` <span class="muted">of ${+goal} g</span>` : ''}</span></p>
      ${quick && items.length ? `<p class="muted small">With ${quick} g from the + buttons.</p>` : ''}
      ${macros ? `<p class="muted small">${foods.macroLine(items)}${foods.hasGaps(items) ? '. Some of your own foods have no calories typed in.' : ''}</p>` : ''}
      ${macros && need ? `<p class="muted small">My range: ${need} kcal a day</p>` : ''}</div>
    ${foods.MEALS.map(([id, name]) => {
      const list = day.meals[id] || [];
      return `<section class="fd-meal"><div class="pr-top"><h2>${name}</h2>${list.length ? `<span class="muted">${Math.round(foods.sum(list, foods.PROTEIN))} g</span>` : ''}</div>
        ${list.length ? `<div class="list">${list.map(e => itemRow(e, `data-e="${e.id}" data-meal="${id}"`)).join('')}</div>` : ''}
        <div class="pr-links"><a class="btn-text" href="#/food/add/${key}/${id}" aria-label="Add food to ${name}">+ Add food</a>${list.length ? `<button class="btn-text" type="button" data-save="${id}" aria-label="Save ${name} as a meal">Save as a meal</button>` : ''}</div></section>`;
    }).join('')}
    <p class="muted small">The numbers are averages, so real food differs a little. Dishes with a range count as the middle of it. Source: <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">USDA FoodData Central</a>.</p>`;
  const go = n => location.replace('#/food/diary/' + move(key, n));
  view.querySelector('#fd-prev').onclick = () => go(-1);
  view.querySelector('#fd-next').onclick = () => go(1);
  view.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
    const meal = b.dataset.meal, e = day.meals[meal].find(x => x.id === b.dataset.e), f = foods.get(e.f);
    const remove = async () => {
      const at = day.meals[meal].indexOf(e);
      await foods.change(key, meal, l => l.filter(x => x.id !== e.id));
      undo.refresh(); undo.show('Removed', () => foods.change(key, meal, l => [...l.slice(0, at), e, ...l.slice(at)]));
    };
    if (!f) { menu({ title: e.n, sub: 'This food is no longer in your list.', actions: [{ label: 'Remove from this day', run: remove }] }); return; }
    amount.open(f, { grams, macros, q: e.q, u: e.u, ok: 'Save', onRemove: remove,
      onOk: async n => { if (n.q !== e.q || n.u !== e.u) await foods.change(key, meal, l => l.map(x => x.id === e.id ? { ...n, id: e.id } : x)); undo.refresh(); } });
  });
  view.querySelectorAll('[data-save]').forEach(b => b.onclick = () => amount.askName({ title: 'Save as a meal', text: 'Next time you add all of it with one tap.', placeholder: 'e.g. My usual breakfast',
    onOk: async n => { await foods.saveMeal(n, day.meals[b.dataset.save]); undo.notice('Saved. You find it under Add food.'); } }));
}

/* ---------- Add food ---------- */
let open = null;   // the group left open and the search, so adding a second food goes on where you were
export async function renderAdd(view, date, meal) {
  const recipe = date === 'recipe', key = isDate(date) ? date : food.today();
  if (!recipe && !foods.mealName(meal)) meal = 'snacks';
  const where = recipe ? 'recipe' : key + meal;
  if (!open || open.where !== where) open = { where, q: '', group: '' };
  const here = open, title = recipe ? 'Add an ingredient' : 'Add to ' + foods.mealName(meal).toLowerCase();
  const [{ list, groups }, meals, macros, gramsOn] = await Promise.all([foods.load(), foods.myMeals(), foods.showMacros(), foods.inGrams()]);
  const often = recipe ? [] : await foods.often(), mine = list.filter(f => f.own), grams = gramsOn || recipe;
  const line = f => {
    const u = foods.units(f, grams)[0], q = u === 'g' ? 100 : 1, e = foods.entry(f, q, u);
    return row(`data-f="${foods.esc(f.id)}"`, foods.nameHTML(f), foods.enUnder(f) + foods.esc(foods.amount(q, u)), foods.range(e, foods.PROTEIN) + ' g');
  };
  const group = (id, name, fs) => `<details class="sec" data-g="${id}" ${here.group === id ? 'open' : ''}><summary>${name}</summary><div class="fd-in">${here.group === id ? fs.map(line).join('') : ''}</div></details>`;
  const inGroup = id => id === 'own' ? mine : list.filter(f => !f.own && groups[f.g] === id);
  view.innerHTML = `<p><a href="${recipe ? '#/food/recipe' : '#/food/diary/' + key}" class="back" data-back>‹ Back</a></p><h1>${title}</h1>
    <input class="search" id="fd-q" type="search" placeholder="Search food" aria-label="Search food" autocomplete="off" value="${foods.esc(here.q)}">
    <p class="muted small">The number on the right is protein.</p>
    <div id="fd-found"></div>
    <div id="fd-browse">
      ${often.length ? `<h2 class="label">Often eaten</h2><div class="list">${often.map((o, i) => row(`data-o="${i}"`, foods.nameHTML(o.f), foods.enUnder(o.f) + foods.esc(foods.amount(o.q, o.u)), foods.range(foods.entry(o.f, o.q, o.u), foods.PROTEIN) + ' g')).join('')}</div>` : ''}
      ${meals.length && !recipe ? `<h2 class="label">Saved meals</h2><div class="list">${meals.map(m => `<div class="fd-saved">${row(`data-m="${m.id}"`, `<b>${foods.esc(m.name)}</b>`, m.items.length + (m.items.length === 1 ? ' food' : ' foods'), Math.round(foods.sum(m.items, foods.PROTEIN)) + ' g')}<button class="fd-dots" type="button" data-mm="${m.id}" aria-label="Options for ${foods.esc(m.name)}">⋯</button></div>`).join('')}</div>` : ''}
      <h2 class="label">All foods</h2><div class="list">${mine.length ? group('own', 'My foods', mine) : ''}${groups.map(g => group(g, g, inGroup(g))).join('')}</div>
    </div>
    <p><button class="btn ghost full" type="button" id="fd-own">Add your own food</button></p>`;
  const $ = s => view.querySelector(s);
  const put = async (entries, what) => {
    if (recipe) { await calc.add(entries); undo.notice(what + ' added'); return; }
    const ids = new Set(entries.map(e => e.id));
    await foods.change(key, meal, l => [...l, ...entries]);
    if (here === open) undo.show(what + ' added', () => foods.change(key, meal, l => l.filter(e => !ids.has(e.id))));
  };
  const pick = (f, last) => amount.open(f, { grams, macros, q: last && last.q, u: last && last.u, ok: recipe ? 'Add to the recipe' : 'Add to ' + foods.mealName(meal).toLowerCase(),
    onOk: e => put([e], f.n), onEdit: f.own ? () => own.open({ food: f, macros, onSaved: undo.refresh, onDeleted: gone }) : null });
  const gone = f => { undo.refresh(); const { own: o, key: k, ...raw } = f; undo.show('Food deleted', () => foods.saveFood(raw)); };
  const find = () => {
    here.q = $('#fd-q').value;
    const on = !!here.q.trim(), found = foods.search(list, here.q).slice(0, 40);
    $('#fd-browse').hidden = on;
    $('#fd-found').innerHTML = !on ? '' : found.length ? `<div class="list">${found.map(line).join('')}</div>` : '<p>Not in the list. You can add it yourself, with the numbers from the packet.</p>';
  };
  $('#fd-q').addEventListener('input', find); find();
  view.querySelectorAll('[data-g]').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) { here.group = d.dataset.g; d.querySelector('.fd-in').innerHTML = inGroup(d.dataset.g).map(line).join(''); view.querySelectorAll('[data-g]').forEach(x => { if (x !== d) x.open = false; }); }
    else if (here.group === d.dataset.g) here.group = '';
  }));
  // one listener on what was just drawn: it goes away with the next screen
  const box = document.createElement('div'); box.append(...view.childNodes); view.append(box);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-f],[data-o],[data-m],[data-mm]'); if (!b) return;
    const d = b.dataset;
    if (d.f) pick(foods.get(d.f));
    else if (d.o) pick(often[+d.o].f, often[+d.o]);
    else if (d.m) { const m = meals.find(x => x.id === d.m); put(foods.copies(m.items), m.name); }
    else { const m = meals.find(x => x.id === d.mm); menu({ title: m.name, sub: m.items.map(x => x.n).join(' · '), actions: [
      { label: 'Change the name', run: () => amount.askName({ title: 'Change the name', placeholder: 'Name', value: m.name, onOk: async n => { await foods.putMeal({ ...m, name: n }); undo.refresh(); } }) },
      { label: 'Delete this saved meal', sub: 'Your diary stays as it is', run: async () => { await foods.removeMeal(m.id); undo.refresh(); undo.show('Meal deleted', () => foods.putMeal(m)); } }] }); }
  });
  $('#fd-own').onclick = () => own.open({ name: here.q.trim(), macros, onSaved: async f => { await foods.load(); here.q = ''; undo.refresh(); pick(foods.get(f.id)); }, onDeleted: gone });
}
