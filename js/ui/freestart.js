// "Another workout" (Home and the Start sheet): do something else today, your usual plan stays as it is. New moves, one of your
// kept workouts, or a day of another plan (DESIGN.md "Workouts beside the plan").
// Free workout (its "Pick moves for today", and the phone shortcut): pick the moves first, then start.
// If a workout is already open, ask first instead of quietly opening it.
import * as workout from '../screens/workout.js';
import * as data from '../data.js';
import * as rest from './rest.js';
import * as db from '../db.js';
import * as pd from '../plans-data.js';
import * as cir from '../circuit.js';
import * as est from '../estimate.js';
import { menu } from './hold.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const toWorkout = () => { if (location.hash === '#/workout') dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = '#/workout'; };

// "continue" | "new" | null (closed)
function askOpen(w, d) {
  return new Promise(res => {
    const name = (w.type === 'plan' && data.planDayName(w.name)) || w.name;
    const sets = workout.summary(w).sets;
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
      <section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-labelledby="fo-t">
        <div class="sheet-head"><h2 id="fo-t">A workout is still open</h2><button class="btn ghost" id="fo-close">Close</button></div>
        <p class="muted">You have <b>${esc(name)}</b> open${sets ? ` with ${sets} set${sets === 1 ? '' : 's'} done` : ', with no sets ticked yet'}.</p>
        <button class="btn full" id="fo-cont" type="button">Continue ${esc(name)}</button>
        <button class="btn ghost full" id="fo-new" type="button">${sets ? 'Finish it and start a new one' : 'Close it and start a new one'}</button>
        <p class="muted small">${sets ? 'It is saved to History with the sets you ticked.' : 'Nothing was ticked, so nothing is saved.'}</p>
      </section>`;
    document.body.appendChild(wrap);
    const done = v => { wrap.remove(); res(v); };
    wrap.querySelector('.scrim').onclick = () => done(null);
    wrap.querySelector('#fo-close').onclick = () => done(null);
    wrap.querySelector('#fo-cont').onclick = () => done('continue');
    wrap.querySelector('#fo-new').onclick = () => done('new');
  });
}

// a workout is open: ask first. true = go on with a new one
async function mayStart() {
  const [w, d] = await Promise.all([workout.getActive(), data.load()]);
  if (!w) return true;
  const c = await askOpen(w, d);
  if (c === 'continue') toWorkout();
  return c === 'new';
}
// the open workout is closed only once the new one really starts (closing the picker keeps it)
async function start(fn) {
  rest.unlock();
  const cur = await workout.getActive();
  if (cur) await workout.closeForNew(cur);
  await fn();
  toWorkout();
}
const pickMoves = d => workout.openMultiPicker(d, picked => start(() => workout.startFree(picked)));

export async function freeWorkout() { if (await mayStart()) pickMoves(await data.load()); }

// open one day of any plan, or a single workout. The plan in use is never changed by this.
export async function startDay(plan, day) { rest.unlock(); if (await mayStart()) await start(() => workout.startFromPlan(plan, day)); }

export async function anotherWorkout() {
  rest.unlock();
  if (!await mayStart()) return;
  const [d, pl, chosen, all] = await Promise.all([data.load(), pd.loadAll(), pd.myPlanId(), db.getAll('workouts')]);
  const pace = est.pace(all), full = p => p.days.some(x => x.items.length);
  const singles = pl.singles.map(data.trPlan).filter(full);
  const plans = [...pl.mine, ...pl.linked, ...pl.examples].filter(p => p.id !== chosen).map(data.trPlan).filter(full);
  const mins = (p, day) => cir.countText(day) + ' · ~' + est.minutes(day, pace, !!p.home) + ' min';
  const days = p => p.days.filter(x => x.items.length);
  const row = (p, kind, i, sub) => `<button class="row" type="button" data-${kind}="${i}"><span><b${p.tr ? data.langAttr() : ''}>${esc(p.name)}</b><small>${esc(sub)}</small></span><i aria-hidden="true">›</i></button>`;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
    <section class="sheet aw" style="z-index:41;padding-bottom:calc(var(--safe-b) + 24px)" role="dialog" aria-modal="true" aria-labelledby="aw-t">
      <div class="sheet-head"><div><h2 id="aw-t">${chosen ? 'Another workout' : 'Start a workout'}</h2><p class="muted small">${chosen ? 'Just for today. Your usual plan stays as it is.' : 'Just for today.'}</p></div><button class="btn ghost" type="button" id="aw-close">Close</button></div>
      <button class="btn full" type="button" id="aw-pick">Pick moves for today</button>
      ${singles.length ? `<p class="label">My workouts</p><div class="list sheet-list">${singles.map((p, i) => row(p, 'one', i, mins(p, p.days[0]))).join('')}</div>` : ''}
      ${plans.length ? `<p class="label">${chosen ? 'From other plans' : 'From a plan'}</p><div class="list sheet-list">${plans.map((p, i) => { const n = days(p).length; return row(p, 'plan', i, n + ' workout' + (n === 1 ? '' : 's')); }).join('')}</div>` : ''}
    </section>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove(), open = (p, day) => start(() => workout.startFromPlan(p, day));
  wrap.querySelector('.scrim').onclick = close; wrap.querySelector('#aw-close').onclick = close;
  wrap.querySelector('#aw-pick').onclick = () => { close(); pickMoves(d); };
  wrap.querySelectorAll('[data-one]').forEach(b => b.onclick = () => { const p = singles[+b.dataset.one]; close(); open(p, p.days[0]); });
  wrap.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => {
    const p = plans[+b.dataset.plan], list = days(p); close();
    if (list.length === 1) { open(p, list[0]); return; }
    menu({ title: p.name, sub: 'Which one today?', actions: list.map(day => ({ label: day.name, sub: mins(p, day), run: () => open(p, day) })) });
  });
}
