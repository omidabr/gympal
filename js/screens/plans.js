// Plans: for now a read-only list of example plans (yours first). The plan editor comes in a later step.
import * as data from '../data.js';
import * as workout from './workout.js';
import * as rest from '../ui/rest.js';
import * as db from '../db.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function render(view) {
  const [d, plans, active, mine] = await Promise.all([data.load(), fetch('./data/example-plans.json').then(r => r.json()), workout.getActive(), db.getSetting('myPlan', 'omid-3day')]);
  const dayHTML = (p, day, di) => `<details class="sec day">
      <summary>${esc(day.name)} <span class="muted small">· ${day.items.length} exercises</span></summary>
      <div><ol class="plan-items">${day.items.map(it => {
        const x = d.byId.get(it.id); if (!x) return '';
        return `<li><a href="#/ex/${encodeURIComponent(it.id)}"><b>${esc(x.name)}</b><small>${it.sets} × ${esc(it.reps.replace('-', '–'))}${it.rest ? ' · rest ' + it.rest + ' s' : ''}${it.note ? ' · ' + esc(it.note) : ''}</small></a></li>`;
      }).join('')}</ol>
      ${active ? '<p class="muted small">You already have a workout open. Finish it first, then start this day.</p><a class="btn ghost full" href="#/workout">Continue workout</a>'
        : `<button class="btn full" data-start="${esc(p.id)}:${di}">Start this day</button>`}</div></details>`;
  view.innerHTML = `<div id="plans"><h1>Plans</h1>
    <p class="muted">Example plans to look at and start. Making and editing your own plans comes next.</p>
    ${plans.map(p => `<section class="card" data-plan="${esc(p.id)}"><b>${esc(p.name)}</b><p class="muted small">${esc(p.note)}</p><button class="chip${mine === p.id ? ' on' : ''}" data-mine="${esc(p.id)}">${mine === p.id ? 'My plan ✓' : 'Use as my plan'}</button>${p.days.map((day, di) => dayHTML(p, day, di)).join('')}</section>`).join('')}</div>`;
  const [, hp, hd] = location.hash.replace(/^#\//, '').split('/');
  if (hp) {
    const sec = [...view.querySelectorAll('[data-plan]')].find(x => x.dataset.plan === hp);
    const det = sec && sec.querySelectorAll('details')[+hd || 0];
    if (det) { det.open = true; sec.scrollIntoView(); }
  }
  view.querySelector('#plans').addEventListener('click', async e => {
    const m = e.target.closest('[data-mine]');
    if (m) { await db.setSetting('myPlan', m.dataset.mine === mine ? null : m.dataset.mine); return render(view); }
    const b = e.target.closest('[data-start]'); if (!b) return;
    const [pid, di] = b.dataset.start.split(':');
    const plan = plans.find(p => p.id === pid);
    rest.unlock();
    await workout.startFromPlan(plan, plan.days[+di]);
    location.hash = '#/workout';
  });
}
