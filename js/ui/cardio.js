// Warm-up and cool-down (treadmill, bike, rowing, cross-trainer, stretching) on a workout, plus the calorie card.
// Saved on the workout as `cardio: [{id, kind: 'warm'|'cool', act, min, effort}]` and `effort` (1–10, the exercises part).
import * as db from '../db.js';
import * as cal from '../calories.js';
import * as undo from './undo.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const EFFORT_HELP = '1 = very easy · 5 = breathing harder, can still talk · 10 = all-out';
const effortChips = (cur, attr) => `<div class="chips wrap effort" role="group" aria-label="Effort from 1 to 10">${Array.from({ length: 10 }, (_, i) => i + 1).map(n => `<button class="chip${cur === n ? ' on' : ''}" type="button" ${attr}="${n}" aria-pressed="${cur === n}">${n}</button>`).join('')}</div>`;

export const bodyKg = () => db.getSetting('bodyKg', '');

// the list shown on the workout page and the finish screen
export function listHTML(w) {
  const rows = (w.cardio || []).map(c => `<button class="row cd-row" type="button" data-cd="${esc(c.id)}"><span><b>${c.kind === 'cool' ? 'Cool-down' : 'Warm-up'} · ${esc(cal.ACTS[c.act]?.name || '')}</b><small>${c.min} min · effort ${c.effort}/10</small></span><i aria-hidden="true">›</i></button>`).join('');
  return `<div class="cd-list">${rows}</div><button class="btn ghost full" type="button" data-cdadd>Add warm-up or cool-down</button>`;
}
// wire clicks inside `root` (rows open the editor, the button adds one); onChange() after every save
export function wire(root, w, save, onChange) {
  root.addEventListener('click', e => {
    const r = e.target.closest('[data-cd]');
    if (r) return openSheet(w, (w.cardio || []).find(c => c.id === r.dataset.cd), save, onChange);
    if (e.target.closest('[data-cdadd]')) return openSheet(w, null, save, onChange);
  });
}

export function openSheet(w, item, save, onChange) {
  const isNew = !item;
  const c = item ? { ...item } : { id: db.uid(), kind: (w.items || []).some(it => it.sets.some(s => s.done)) ? 'cool' : 'warm', act: 'walk', min: 10, effort: 4 };
  const wrap = document.createElement('div');
  const draw = () => {
    wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" aria-label="${isNew ? 'Add warm-up or cool-down' : 'Edit'}">
      <div class="sheet-head"><h2>${isNew ? 'Warm-up or cool-down' : (c.kind === 'cool' ? 'Cool-down' : 'Warm-up')}</h2></div>
      <div class="chips" role="group" aria-label="When">${[['warm', 'Warm-up'], ['cool', 'Cool-down']].map(([k, t]) => `<button class="chip${c.kind === k ? ' on' : ''}" type="button" data-k="${k}" aria-pressed="${c.kind === k}">${t}</button>`).join('')}</div>
      <p class="label">Activity</p>
      <div class="chips wrap" role="group" aria-label="Activity">${Object.entries(cal.ACTS).map(([k, a]) => `<button class="chip${c.act === k ? ' on' : ''}" type="button" data-a="${k}" aria-pressed="${c.act === k}">${a.name}</button>`).join('')}</div>
      <p class="label">Minutes</p>
      <div class="stepper cd-min"><button class="stbtn" type="button" data-m="-1" aria-label="One minute less">−</button><input class="in" id="cd-min" inputmode="numeric" aria-label="Minutes" value="${c.min}"><button class="stbtn" type="button" data-m="1" aria-label="One minute more">+</button></div>
      <p class="label">Effort</p>${effortChips(c.effort, 'data-e')}
      <p class="muted small">${EFFORT_HELP}</p>
      <button class="btn full" type="button" id="cd-save">${isNew ? 'Add' : 'Save'}</button>
      ${isNew ? '' : '<button class="btn-text" type="button" id="cd-del"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete</button>'}</section>`;
  };
  draw(); document.body.appendChild(wrap);
  const close = () => wrap.remove();
  const readMin = () => { const v = parseInt(wrap.querySelector('#cd-min').value, 10); c.min = Math.max(1, Math.min(180, v || 1)); };
  wrap.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('.scrim')) return close();
    const k = t.closest('[data-k]'), a = t.closest('[data-a]'), ef = t.closest('[data-e]'), m = t.closest('[data-m]');
    if (k || a || ef || m) {
      readMin();
      if (k) c.kind = k.dataset.k; if (a) c.act = a.dataset.a; if (ef) c.effort = +ef.dataset.e; if (m) c.min = Math.max(1, Math.min(180, c.min + +m.dataset.m));
      return draw();
    }
    if (t.closest('#cd-save')) {
      readMin(); w.cardio = w.cardio || [];
      const i = w.cardio.findIndex(x => x.id === c.id);
      if (i >= 0) w.cardio[i] = c; else w.cardio.push(c);
      await save(); close(); onChange();
    }
    if (t.closest('#cd-del')) {
      const i = w.cardio.findIndex(x => x.id === c.id); if (i < 0) return close();
      const [gone] = w.cardio.splice(i, 1);
      await save(); close(); onChange();
      undo.show('Deleted', async () => { const cur = await db.get('workouts', w.id); if (!cur) return; cur.cardio = cur.cardio || []; cur.cardio.splice(i, 0, gone); await db.put('workouts', cur); if (w !== cur) { w.cardio = cur.cardio; } onChange(); });
    }
  });
}

// the calorie card on the finish screen: effort for the exercises, the estimate, and how it is worked out
export async function cardHTML(w) {
  const kg = w.bodyKg || await bodyKg();
  const e = cal.estimate(w, kg);
  return `<div class="card cal-card"><b>Calories · estimate</b>
    ${kg ? `<p class="cal-num">${e ? `${e.kcal} kcal <span class="muted">± ${Math.round((e.hi - e.lo) / 2)}</span>` : '–'}</p>
      ${e ? `<p class="muted small">Somewhere between ${e.lo} and ${e.hi} kcal.</p>` : '<p class="muted small">Tick some sets or add a warm-up to see an estimate.</p>'}`
    : `<p class="muted small">Add your body weight to see an estimate. It stays on this phone.</p>
      <input class="search" id="cal-kg" inputmode="decimal" maxlength="5" aria-label="Your body weight in kilos" placeholder="Body weight, kg">`}
    <p class="label">How hard were the exercises? (optional)</p>${effortChips(w.effort || 0, 'data-eff')}
    <p class="muted small">${EFFORT_HELP}</p>
    ${e ? detailsHTML(e) : ''}</div>`;
}
export function detailsHTML(e) {
  return `<details class="cal-how"><summary class="small">How is this worked out?</summary><div class="small muted">
    <ul>${e.parts.map(p => `<li>${esc(p.name)}: ${p.min} min, about ${p.kcal} kcal</li>`).join('')}</ul>
    <p>Calories = activity value × your body weight × time. The activity values are averages from the Compendium of Physical Activities, a list made by researchers. Your effort moves the value up or down.</p>
    <p>Real numbers differ from person to person, so this is a rough guide: weight training can be off by up to about 40 %, cardio by about 25 %. Exercise time comes from the workout timer, or from your first to your last ticked set. Cardio minutes that fall inside that time are taken out, so nothing counts twice.</p></div></details>`;
}
export function wireCard(root, w, save, redraw) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-eff]'); if (!b) return;
    const n = +b.dataset.eff; w.effort = w.effort === n ? undefined : n; if (!w.effort) delete w.effort;
    await save(); redraw();
  });
  wireKg(root, redraw);
}
// the body weight box (only there until a weight is saved); wired again after every redraw
export function wireKg(root, redraw, onKg = async () => {}) {
  const kgIn = root.querySelector('#cal-kg');
  if (kgIn) kgIn.addEventListener('change', async () => {
    const v = parseFloat(kgIn.value.replace(',', '.'));
    if (v >= 25 && v <= 300) { await db.setSetting('bodyKg', String(Math.round(v * 10) / 10)); await onKg(); redraw(); }
    else kgIn.value = '';
  });
}
