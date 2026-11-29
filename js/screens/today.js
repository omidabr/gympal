// Today: greeting, week strip, what's next from your plan, and your last workout.
import * as data from '../data.js';
import * as db from '../db.js';
import * as workout from './workout.js';
import * as rest from '../ui/rest.js';
import * as interval from './interval.js';
import * as pd from '../plans-data.js';
import * as backup from '../backup.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hm = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const DAY = 24 * 3600 * 1000;
const startOfDay = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };

function ago(ts) {
  const days = Math.round((startOfDay(Date.now()) - startOfDay(ts)) / DAY);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 14 ? days + ' days ago' : Math.round(days / 7) + ' weeks ago';
}
function weekStrip(done) {
  const now = new Date(), today = startOfDay(now.getTime());
  const monday = today - ((now.getDay() + 6) % 7) * DAY;
  const names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return `<div class="week" aria-label="This week">${names.map((n, i) => {
    const t = monday + i * DAY;
    const did = done.has(t);
    return `<div class="wd${did ? ' did' : ''}${t === today ? ' now' : ''}"><span>${n}</span><i>${did ? '✓' : ''}</i></div>`;
  }).join('')}</div>`;
}
function stats(all) {
  const fin = all.filter(x => x.finishedAt);
  const today = startOfDay(Date.now()), monday = today - ((new Date().getDay() + 6) % 7) * DAY;
  const weeks = new Set(fin.map(x => { const s = startOfDay(x.startedAt); return s - ((new Date(s).getDay() + 6) % 7) * DAY; }));
  let streak = 0, w = weeks.has(monday) ? monday : monday - 7 * DAY;
  while (weeks.has(w)) { streak++; w -= 7 * DAY; }
  const thisWeek = fin.filter(x => x.startedAt >= monday).length;
  return `<div class="tiles" aria-label="Your numbers"><div><b>${thisWeek}</b><span>This week</span></div><div><b>${streak}</b><span>${streak === 1 ? 'Week' : 'Weeks'} in a row</span></div><div><b>${fin.length}</b><span>Total</span></div></div>`;
}
function saved(mine, favs, d) {
  const ex = favs.map(id => d.byId.get(id)).filter(Boolean);
  const plans = mine.length ? mine.slice(0, 3).map(p => `<a class="card hrow" href="#/plan/${esc(p.id)}"><div><b>${esc(p.name)}</b><span class="muted small">${p.days.length} day${p.days.length === 1 ? '' : 's'}</span></div><i class="chev" aria-hidden="true">›</i></a>`).join('')
    : '<p class="muted small">Plans you make or copy show up here.</p>';
  const exs = ex.length ? ex.slice(0, 5).map(x => `<a class="card hrow" href="#/ex/${encodeURIComponent(x.id)}"><div><b>${esc(x.name)}</b><span class="muted small">${esc(data.mainLine(x))}</span></div><i class="chev" aria-hidden="true">›</i></a>`).join('')
    : '<p class="muted small">Tap the bookmark on an exercise to save it here.</p>';
  return `<h2 class="label">My plans</h2>${plans}<p class="center"><a class="small" href="#/plans">${mine.length > 3 ? 'See all plans' : 'Plans'}</a></p>
    <h2 class="label">Saved exercises</h2>${exs}<p class="center"><a class="small" href="#/exercises">${ex.length > 5 ? 'See all exercises' : 'Browse exercises'}</a></p>`;
}
function minutes(day) {
  const secs = day.items.reduce((n, it) => n + it.sets * (40 + (it.rest || 90)), 0);
  return Math.max(5, Math.round(secs / 300) * 5);
}

export async function render(view, keep) {
  if (!keep) view.dataset.day = '';
  const [w, flash, pl, myPlan, all, d, irun, favs] = await Promise.all([
    workout.getActive(), Promise.resolve(workout.takeFlash()),
    pd.loadAll(), db.getSetting('myPlan', undefined),
    db.getAll('workouts'), data.load(), interval.getRun(), db.getSetting('bookmarks', []),
  ]);
  const plans = pl.all;
  const bk = await backup.due();
  const fin = all.filter(x => x.finishedAt && x.type !== 'timer').sort((a, b) => b.startedAt - a.startedAt);
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const date = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const done = new Set(all.filter(x => x.finishedAt).map(x => startOfDay(x.startedAt)));

  let main = '';
  if (w) {
    const sm = workout.summary(w);
    const idle = Date.now() - (w.lastSetAt || w.startedAt);
    main = idle > 45 * 60 * 1000
      ? `<div class="card cont"><b>Still training?</b>
           <span class="muted">${w.lastSetAt ? 'Your last set was at ' + hm(w.lastSetAt) + '.' : 'You started at ' + hm(w.startedAt) + ' and have not ticked a set.'}</span>
           ${w.lastSetAt ? `<button class="btn full" id="fin-at">Finish at ${hm(w.lastSetAt)}</button>` : ''}
           <a class="btn ghost full" href="#/workout">Continue workout</a></div>`
      : `<a class="card cont" href="#/workout"><b>Continue workout</b><span class="muted">${workout.elapsed(w)} · ${sm.sets} sets done · ${sm.total} exercise${sm.total === 1 ? '' : 's'}</span><span class="btn full">Continue</span></a>`;
  } else {
    const plan = plans.find(p => p.id === (myPlan === undefined ? 'omid-3day' : myPlan));
    if (plan) {
      const lastDone = fin.find(x => x.planId === plan.id);
      const lastIdx = lastDone ? plan.days.findIndex(x => x.name === lastDone.name) : -1;
      const sel = Number.isInteger(+view.dataset.day) && view.dataset.day !== '' ? +view.dataset.day : (lastIdx + 1) % plan.days.length;
      const day = plan.days[sel] || plan.days[0];
      main = `<div class="card next" id="next"><a class="next-link" href="#/plans/${esc(plan.id)}/${plan.days.indexOf(day)}"><span class="muted small">Up next · ${esc(plan.name)}</span>
          <b class="big-name">${esc(day.name)}</b>
          <span class="muted">${day.items.length} exercises · about ${minutes(day)} min</span><i class="chev" aria-hidden="true">›</i></a>
        ${day.items.length ? `<button class="btn full" id="go" data-day="${plan.days.indexOf(day)}">Start workout</button>` : `<a class="btn full" href="#/plan/${esc(plan.id)}">Add exercises</a>`}
        ${plan.days.length > 1 ? `<div class="chips">${plan.days.map((x, i) => `<button class="chip${x === day ? ' on' : ''}" data-pick="${i}">${esc(x.name.split('·')[0].trim())}</button>`).join('')}</div>` : ''}
        <a class="small" href="#/plans">Change plan</a></div>`;
    } else if (!fin.length) {
      main = `<div class="card"><b>Welcome to GymPal</b><p class="muted">A free gym guide. No ads, no account, your data stays on your phone.</p>
        <button class="btn full" id="free">Start a workout now</button>
        <a class="btn ghost full" href="#/plans">Use an example plan</a>
        <p class="center"><a class="small" href="#/exercises">Just browse exercises</a></p></div>`;
    } else {
      main = `<div class="card"><b>What are you doing today?</b>
        <button class="btn full" id="free">Start a workout now</button>
        <a class="btn ghost full" href="#/plans">Pick a plan</a></div>
        <h2 class="small muted">Recent</h2>${fin.slice(0, 3).map(x => `<div class="card recent"><div><b>${esc(x.name)}</b><span class="muted small">${ago(x.startedAt)} · ${x.items.length} exercises</span></div>
          <button class="chip" data-repeat="${esc(x.id)}">Repeat</button></div>`).join('')}`;
    }
  }
  const last = fin[0];
  const lastLine = last ? `<p class="muted small">Last workout: ${esc(last.name)}, ${ago(last.startedAt)} · ${last.items.length} exercise${last.items.length === 1 ? '' : 's'}</p>` : '';

  view.innerHTML = `<a href="#/settings" class="gear" aria-label="Settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg></a>
    <h1>${hello}</h1><p class="muted today-date">${esc(date)}</p>
    ${flash ? `<p class="toast" role="status">${esc(flash)} ✓</p>` : ''}${weekStrip(done)}${stats(all)}${irun && interval.TYPES[irun.type] ? `<a class="card cont" href="#/interval/${esc(irun.type)}"><b>${esc(interval.TYPES[irun.type].name)} timer is running</b><span class="btn full">Open timer</span></a>` : ''}${main}${bk ? '<div class="card" id="bk-card"><b>Back up your workouts</b><p class="muted small">It has been a while. A backup file keeps your history safe if you lose or change your phone.</p><button class="btn full" id="bk-go">Back up now</button><button class="linkbtn" id="bk-later">Not now</button></div>' : ''}${w || !(plans.find(p => p.id === (myPlan === undefined ? 'omid-3day' : myPlan))) ? '' : lastLine}${saved(pl.mine, favs || [], d)}`;

  const bgo = view.querySelector('#bk-go');
  if (bgo) { bgo.onclick = async () => { try { if (await backup.download()) render(view, true); } catch (e) {} }; view.querySelector('#bk-later').onclick = async () => { await backup.snooze(); render(view, true); }; }
  const go = async fn => { rest.unlock(); await fn(); location.hash = '#/workout'; };
  view.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { view.dataset.day = b.dataset.pick; render(view, true); });
  const goBtn = view.querySelector('#go');
  if (goBtn) goBtn.onclick = () => { const plan = plans.find(p => p.id === (myPlan === undefined ? 'omid-3day' : myPlan)); go(() => workout.startFromPlan(plan, plan.days[+goBtn.dataset.day])); view.dataset.day = ''; };
  const free = view.querySelector('#free');
  if (free) free.onclick = () => go(() => workout.startFree());
  view.querySelectorAll('[data-repeat]').forEach(b => b.onclick = () => go(() => workout.startFromWorkout(all.find(x => x.id === b.dataset.repeat))));
}
