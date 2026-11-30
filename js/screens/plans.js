// Plans: your own plans (edit them) and example plans (copy them), each day can be started from here.
import * as data from '../data.js';
import * as workout from './workout.js';
import * as rest from '../ui/rest.js';
import * as db from '../db.js';
import * as pd from '../plans-data.js';
import * as calendar from '../ui/calendar.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function render(view) {
  const [d, { mine: own, examples, all }, active, chosen] = await Promise.all([data.load(), pd.loadAll(), workout.getActive(), db.getSetting('myPlan', 'omid-3day')]);
  const dayHTML = (p, day, di) => `<details class="sec day">
      <summary>${esc(day.name)} <span class="muted small">· ${day.items.length} exercise${day.items.length === 1 ? '' : 's'}</span></summary>
      <div><ol class="plan-items">${day.items.map(it => {
        const x = d.byId.get(it.id); if (!x) return '';
        return `<li><a href="#/ex/${encodeURIComponent(it.id)}"><b>${esc(x.name)}</b><small>${it.sets} × ${esc(String(it.reps).replace('-', '–'))}${it.rest ? ' · rest ' + it.rest + ' s' : ''}${it.note ? ' · ' + esc(it.note) : ''}</small></a></li>`;
      }).join('')}</ol>
      ${!day.items.length ? `<p class="muted small">No exercises yet.</p>${p.example ? '' : `<a class="btn ghost full" href="#/plan/${esc(p.id)}">Add exercises</a>`}`
        : active ? '<p class="muted small">You already have a workout open. Finish it first, then start this day.</p><a class="btn ghost full" href="#/workout">Continue workout</a>'
        : `<button class="btn full" data-start="${esc(p.id)}:${di}">Start this day</button>`}</div></details>`;
  const card = p => `<section class="card" data-plan="${esc(p.id)}"><b>${esc(p.name)}</b>${p.note ? `<p class="muted small">${esc(p.note)}</p>` : ''}
      <div class="chips wrap"><button class="chip${chosen === p.id ? ' on' : ''}" data-mine="${esc(p.id)}">${chosen === p.id ? 'My plan ✓' : 'Use as my plan'}</button>
      ${p.example ? `<button class="chip" data-copy="${esc(p.id)}">Copy and edit</button>` : `<a class="chip" href="#/plan/${esc(p.id)}">Edit</a>`}
      <button class="chip" data-cal="${esc(p.id)}">Add to calendar</button></div>
      <div class="list">${p.days.map((day, di) => dayHTML(p, day, di)).join('')}</div></section>`;
  view.innerHTML = `<div id="plans"><h1>Plans</h1>
    <button class="btn ghost full" id="new-plan">Create a plan</button>
    ${own.length ? `<h2 class="label">My plans</h2>${own.map(card).join('')}` : '<p class="muted">Make your own plan, or copy an example and change it.</p>'}
    <h2 class="label">Examples</h2>${examples.map(card).join('')}</div>`;
  const [, hp, hd] = location.hash.replace(/^#\//, '').split('/');
  if (hp) {
    const sec = [...view.querySelectorAll('[data-plan]')].find(x => x.dataset.plan === hp);
    const det = sec && sec.querySelectorAll('details')[+hd || 0];
    if (det) { det.open = true; sec.scrollIntoView(); }
  }
  view.querySelector('#plans').addEventListener('click', async e => {
    if (e.target.closest('#new-plan')) { const p = await pd.create(); location.hash = '#/plan/' + p.id; return; }
    const cal = e.target.closest('[data-cal]');
    if (cal) return calendar.openSheet(all.find(x => x.id === cal.dataset.cal), d);
    const cp = e.target.closest('[data-copy]');
    if (cp) { const p = await pd.copyOf(examples.find(x => x.id === cp.dataset.copy)); location.hash = '#/plan/' + p.id; return; }
    const m = e.target.closest('[data-mine]');
    if (m) { await db.setSetting('myPlan', m.dataset.mine === chosen ? null : m.dataset.mine); return render(view); }
    const b = e.target.closest('[data-start]'); if (!b) return;
    const [pid, di] = b.dataset.start.split(':');
    const plan = all.find(p => p.id === pid);
    rest.unlock();
    await workout.startFromPlan(plan, plan.days[+di]);
    location.hash = '#/workout';
  });
}
