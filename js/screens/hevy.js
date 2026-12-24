// #/hevy/<routine id>: a plan from a Hevy routine link. Shows what GymPal found, lets you fix a match, then makes a new plan
// or adds the routine as a day to one of your plans. Exercises GymPal doesn't have become your own exercises (this phone only).
import * as data from '../data.js';
import * as db from '../db.js';
import * as pd from '../plans-data.js';
import * as hevy from '../hevy.js';
import * as workout from './workout.js';
import { saveOwn } from './newex.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const back = '<a href="#/plans" class="back">‹ Workouts</a>';
const WHY = {
  'not-set-up': 'Hevy links are not set up in this version of GymPal yet.',
  offline: 'Needs internet. Try again when you are online.',
  'no-routine': 'Hevy could not find this routine. It may have been deleted or made private: ask your friend to share it again.',
  failed: 'Hevy did not answer. Try again in a minute. If it keeps failing, Hevy may have changed something on their side.',
};

export async function render(view, id) {
  view.innerHTML = `${back}<h1>From Hevy</h1><p class="muted">Reading the routine…</p>`;
  let routine, d;
  try { [routine, d] = await Promise.all([hevy.fetchRoutine(id), data.load()]); }
  catch (e) {
    view.innerHTML = `${back}<h1>From Hevy</h1><div class="card"><p>${esc(WHY[e.message] || WHY.failed)}</p></div>
      ${e.message === 'offline' || e.message === 'failed' ? '<button class="btn full" id="hv-retry">Try again</button>' : ''}<a class="btn ghost full" href="#/plans">Go to Workouts</a>`;
    const r = view.querySelector('#hv-retry'); if (r) r.onclick = () => render(view, id);
    return;
  }
  const list = hevy.rows(routine, d), title = String(routine.title || '').replace(/\s+/g, ' ').trim() || 'Hevy routine';
  const { mine } = await pd.loadAll();
  if (!list.length) { view.innerHTML = `${back}<h1>${esc(title)}</h1><div class="card"><p>This routine has no exercises.</p></div>`; return; }

  const draw = () => {
    const own = list.filter(r => !r.match).length;
    view.innerHTML = `${back}<h1>${esc(title)}</h1>
      <p class="muted">From Hevy · ${list.length} exercise${list.length === 1 ? '' : 's'}. Check the names GymPal picked: tap one to change it.</p>
      <ol class="list hv-list">${list.map((r, i) => `<li><button class="pe-row" data-i="${i}"><b>${esc(r.match ? r.match.name : r.e.name)}</b>
        <small>${r.match ? (data.norm(r.match.name) === data.norm(r.e.name) ? '' : 'Hevy: ' + esc(r.e.name) + ' · ') : 'New: added as your own exercise · '}${r.item.sets} × ${esc(r.item.reps.replace('-', '–'))}${r.item.rest && !r.item.ss ? ' · rest ' + r.item.rest + ' s' : ''}${r.item.ss ? ' · back to back with the next' : ''}${r.item.note ? ' · ' + esc(r.item.note) : ''}</small></button></li>`).join('')}</ol>
      ${own ? `<p class="muted small">${own} exercise${own === 1 ? ' is' : 's are'} not in GymPal: ${own === 1 ? 'it' : 'they'} will be added as your own (no guide or picture). Tap ${own === 1 ? 'it' : 'one'} to pick a GymPal exercise instead.</p>` : ''}
      ${routine.notes ? `<details class="sec"><summary>Notes from the routine</summary><p class="small">${esc(routine.notes).replace(/\n/g, '<br>')}</p></details>` : ''}
      <button class="btn full" id="hv-one">Add to My workouts</button><button class="btn ghost full" id="hv-new">Make a new plan</button>
      ${mine.length ? `<p class="label">Or add it as a new day to</p><div class="list">${mine.map(p => `<button class="plan-row" data-to="${esc(p.id)}"><span><b>${esc(p.name)}</b><small>${p.days.length} day${p.days.length === 1 ? '' : 's'} now</small></span></button>`).join('')}</div>` : ''}
      <p class="muted small">Hevy routines are one workout each: open your other Hevy links to add more days. Weights from the routine are kept in the note.</p>`;
    view.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      const r = list[+b.dataset.i];
      workout.openPicker(d, x => { r.match = { id: x.id, name: x.name }; draw(); },
        { title: 'Hevy: ' + r.e.name, ownLabel: 'Keep it as my own exercise', own: () => { r.match = null; draw(); } });
    });
    view.querySelector('#hv-one').onclick = () => add(null, true);
    view.querySelector('#hv-new').onclick = () => add(null);
    view.querySelectorAll('[data-to]').forEach(b => b.onclick = () => add(b.dataset.to));
  };

  let busy = false;
  async function add(planId, single) {
    if (busy) return; busy = true;
    const items = [];
    for (const r of list) {
      let exId = r.match && r.match.id;
      if (!exId) {   // the same own exercise is used again, never made twice
        const dd = await data.load(), same = dd.list.find(x => x.custom && data.norm(x.name) === data.norm(r.e.name));
        exId = same ? same.id : (await saveOwn(hevy.ownOf(r.e))).id;
      }
      items.push({ id: exId, ...r.item });
    }
    const day = { name: title.slice(0, 60), items };
    if (single) { const s = await pd.createSingle(day.name, day, routine.notes ? { note: routine.notes.slice(0, 3000) } : {}); location.hash = '#/plan/' + s.id; return; }
    let p;
    if (planId) { p = (await db.getAll('plans')).find(x => x.id === planId); }
    if (p) p.days.push(day);
    else { p = await pd.create(title.slice(0, 60)); p.days = [day]; if (routine.notes) p.note = routine.notes.slice(0, 3000); }
    await pd.save(p);
    location.hash = '#/plan/' + p.id;
  }
  draw();
}
