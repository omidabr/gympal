// The recipe calculator (#/food/recipe): ingredients and the number of portions give the protein in one portion. DESIGN.md "Food diary".
// The recipe you are working on is kept (setting `recipeDraft`) until you clear it; "Save to my foods" makes it one of your own foods.
import * as db from '../db.js';
import * as foods from '../foods.js';
import * as amount from '../ui/amount.js';
import * as undo from '../ui/undo.js';
import { itemRow } from './diary.js';

const draft = async () => { const d = (await db.getSetting('recipeDraft', null)) || {}; return { items: d.items || [], portions: d.portions || 4 }; };
const save = d => db.setSetting('recipeDraft', d);
export async function add(entries) { const d = await draft(); d.items.push(...entries); await save(d); }

export async function render(view) {
  const [, d, macros] = await Promise.all([foods.load(), draft(), foods.showMacros()]);
  view.innerHTML = `<p><a href="#/food" class="back" data-back>‹ Back</a></p><h1>Recipe calculator</h1>
    <p class="muted">Add what goes in the pot and say how many portions it makes.</p>
    ${d.items.length ? `<div class="list">${d.items.map(e => itemRow(e, `data-e="${e.id}"`)).join('')}</div>` : ''}
    <p><a class="btn ghost full" href="#/food/add/recipe">Add an ingredient</a></p>
    ${d.items.length ? `<div class="pr-kg fd-f"><span>Portions</span>${amount.stepper('rc-n', d.portions, 'Portions')}</div>
      <p class="fd-sum" id="rc-sum" role="status"></p>
      <button class="btn full" type="button" id="rc-save">Save to my foods</button>
      <div class="pr-links fd-mid"><button class="btn-text" type="button" id="rc-clear">Start a new recipe</button></div>` : ''}
    <p class="muted small">Weigh food the way the list names it: "raw" and "dry" before cooking, "cooked" after.</p>`;
  if (!d.items.length) return;
  const $ = s => view.querySelector(s);
  // one portion as a food: lo and hi differ only when an ingredient is itself a range
  const one = () => ({ lo: [0, 1, 2, 3].map(i => part(e => e.lo[i])), hi: [0, 1, 2, 3].map(i => part(e => (e.hi || e.lo)[i])) });
  const part = get => d.items.reduce((n, e) => n + (get(e) || 0), 0) / d.portions;
  const paint = () => {
    const n = st.read(), ok = n >= 1 && n <= 50; $('#rc-save').disabled = !ok;
    if (!ok) { $('#rc-sum').textContent = 'Type a number of portions from 1 to 50.'; return; }
    if (n !== d.portions) { d.portions = n; save(d); }
    const p = one();
    $('#rc-sum').innerHTML = `<b>${foods.range(p, foods.PROTEIN)} g protein in one portion</b><small>${Math.round(foods.sum(d.items, foods.PROTEIN))} g in the whole recipe${macros ? '<br>One portion: ' + foods.macroLine([p], 'about') : ''}</small>`;
  };
  const st = amount.wireStepper($('.stepper'), { step: () => 1, min: () => 1, max: () => 50, onChange: () => paint() });
  paint();
  view.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
    const i = d.items.findIndex(x => x.id === b.dataset.e), e = d.items[i], f = foods.get(e.f);
    const remove = async () => { d.items.splice(i, 1); await save(d); undo.refresh(); undo.show('Removed', async () => { d.items.splice(i, 0, e); await save(d); }); };
    if (!f) { remove(); return; }
    amount.open(f, { grams: true, macros, q: e.q, u: e.u, ok: 'Save', onRemove: remove, onOk: async n => { d.items[i] = { ...n, id: e.id }; await save(d); undo.refresh(); } });
  });
  $('#rc-save').onclick = () => amount.askName({ title: 'Save to my foods', text: 'You can then add one portion of it to your diary.', placeholder: 'e.g. Lentil soup',
    onOk: async n => { const p = one(); await foods.saveFood({ n, u: 'portion', lo: p.lo, ...(p.hi.some((x, i) => x !== p.lo[i]) ? { hi: p.hi } : {}) }); undo.notice('Saved. You find it under Add food, My foods.'); } });
  $('#rc-clear').onclick = async () => { await save({ items: [], portions: 4 }); undo.refresh(); undo.show('Recipe cleared', () => save(d)); };
}
