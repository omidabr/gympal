// Add your own exercise (Exercises tab, the round plus; Dec 13, Omid). It is saved on this phone only (setting customExercises,
// the same list a Strong/Hevy import adds to) and works like any other exercise: in plans, workouts, History and search.
// Asked: name, equipment, how it is logged, main muscle (Omid chose "name, equipment, how it's logged + main muscle").
import * as db from '../db.js';
import * as data from '../data.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const LOGS = [['wr', 'Weight × reps', 'Most gym moves'], ['reps', 'Reps only', 'Push-ups, bodyweight moves'], ['time', 'Time', 'Planks, stretches, holds']];

export async function render(view) {
  await data.load();
  const st = { eq: '', log: 'wr', group: '' };
  const chips = (attr, list, cur) => `<div class="chips wrap" role="group">${list.map(([k, t]) => `<button class="chip${cur === k ? ' on' : ''}" type="button" ${attr}="${esc(k)}" aria-pressed="${cur === k}">${esc(t)}</button>`).join('')}</div>`;
  const draw = () => {
    const name = view.querySelector('#nx-name') ? view.querySelector('#nx-name').value : '';
    view.innerHTML = `<div class="lib-title"><a href="#/exercises" class="back" data-back>‹ Exercises</a></div>
      <h1>Add an exercise</h1><p class="muted">It is saved on this phone only. You can use it in your plans and workouts like any other.</p>
      <label class="label" for="nx-name">Name</label>
      <input class="search" id="nx-name" maxlength="60" placeholder="e.g. Kettlebell swing" value="${esc(name)}" autocomplete="off">
      <h2 class="label">Equipment</h2>${chips('data-eq', data.EQUIPMENT.map(e => [e, e]), st.eq)}
      <h2 class="label">How do you log it?</h2><div class="wl-opts nx-log" role="radiogroup">${LOGS.map(([k, t, s]) =>
        `<button type="button" class="wl-opt${st.log === k ? ' on' : ''}" role="radio" aria-checked="${st.log === k}" data-log="${k}"><b>${t}</b><small>${s}</small></button>`).join('')}</div>
      <h2 class="label">Main muscle <span class="muted small">(optional)</span></h2>${chips('data-g', Object.entries(data.GROUPS), st.group)}
      <p class="muted small" id="nx-msg" hidden></p>
      <button class="btn full" type="button" id="nx-save">Add exercise</button>`;
    const q = s => view.querySelector(s);
    view.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { st.eq = st.eq === b.dataset.eq ? '' : b.dataset.eq; draw(); });
    view.querySelectorAll('[data-log]').forEach(b => b.onclick = () => { st.log = b.dataset.log; draw(); });
    view.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { st.group = st.group === b.dataset.g ? '' : b.dataset.g; draw(); });
    q('#nx-save').onclick = async () => {
      const n = q('#nx-name').value.trim().replace(/\s+/g, ' ');
      const msg = q('#nx-msg');
      if (!n) { msg.hidden = false; msg.textContent = 'Give it a name first.'; q('#nx-name').focus(); return; }
      const d = await data.load();
      const same = d.list.find(x => data.norm(x.nameEn) === data.norm(n) || data.norm(x.name) === data.norm(n));
      if (same && !msg.dataset.ok) { msg.hidden = false; msg.dataset.ok = '1'; msg.innerHTML = `There is already <a href="#/ex/${encodeURIComponent(same.id)}">${esc(same.name)}</a>. Tap Add exercise again to add yours anyway.`; return; }
      const ex = await saveOwn({ name: n, eq: st.eq, log: st.log, group: st.group });
      location.replace('#/ex/' + encodeURIComponent(ex.id));
    };
  };
  draw();
}

// save one own exercise (also used by the plan editor's "Not in the list?"); returns it. Callers load the data again.
export async function saveOwn({ name, eq = '', log = 'wr', group = '' }) {
  const ex = { id: 'custom-' + db.uid(), name, eq: eq || 'Other', log, custom: 1, made: 1, createdAt: Date.now(),
    muscles: group ? [[data.GROUPS[group], 'M', group]] : [] };
  const customs = (await db.getSetting('customExercises', [])) || [];
  await db.setSetting('customExercises', [...customs, ex]);
  data.reload();
  return ex;
}
