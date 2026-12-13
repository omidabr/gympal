// Opening a shared plan link: show what is in it and let the person add it as their own copy.
import * as data from '../data.js';
import * as share from '../share.js';
import * as pd from '../plans-data.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function render(view, token) {
  const d = await data.load();
  const r = share.readLink(token || '', d.byId);
  if (!r) { view.innerHTML = '<h1>Shared plan</h1><div class="card"><p>This link does not look like a GymPal plan. Ask your friend to send it again.</p></div><a class="btn ghost full" href="#/plans">Go to Plans</a>'; return; }
  const { plan, dropped } = r;
  view.innerHTML = `<h1>Shared plan</h1><p class="muted">A friend sent you this plan. Adding it makes your own copy: you can change it, and nothing else on your phone is touched.</p>
    <section class="card"><b>${esc(plan.name)}</b>${plan.note ? `<p class="muted small">${esc(plan.note.split('\n')[0])}</p>` : ''}${plan.days.map(day => `<details class="sec day"><summary>${esc(day.name)} <span class="muted small">· ${day.items.length} exercise${day.items.length === 1 ? '' : 's'}${(day.warmup || []).length ? ' · warm-up' : ''}${(day.timers || []).length ? ' · timer' : ''}${day.extra ? ' · extra day' : ''}</span></summary>
      <div><ol class="plan-items">${day.items.map(it => `<li><span class="pi"><b>${esc(d.byId.get(it.id).name)}</b><small>${it.sets} × ${esc(it.reps.replace('-', '–'))}${it.rest ? ' · rest ' + it.rest + ' s' : ''}${it.note ? ' · ' + esc(it.note) : ''}</small></span></li>`).join('')}</ol></div></details>`).join('')}</section>
    ${dropped ? `<p class="muted small">${dropped} exercise${dropped === 1 ? ' was' : 's were'} left out because this version of GymPal does not have ${dropped === 1 ? 'it' : 'them'}.</p>` : ''}
    <button class="btn full" id="add">Add to my plans</button><a class="btn ghost full" href="#/plans">No thanks</a>`;
  view.querySelector('#add').onclick = async () => {
    const p = await pd.create(plan.name); p.days = plan.days; p.note = plan.note || ''; if (plan.home) p.home = true; await pd.save(p);
    location.hash = '#/plan/' + p.id;
  };
}
