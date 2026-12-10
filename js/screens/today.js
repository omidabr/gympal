// Home (Today): "Your plan" (the suggested day big, the other days below), two tiles, two recent rows.
// Design: DESIGN.md "Home (simplified Dec 10)". Exercises are only in the bottom bar.
import { notice } from '../ui/undo.js';
import * as db from '../db.js';
import * as workout from './workout.js';
import * as rest from '../ui/rest.js';
import * as interval from './interval.js';
import * as pd from '../plans-data.js';
import * as data from '../data.js';
import * as backup from '../backup.js';
import * as update from '../ui/update.js';
import { freeWorkout } from '../ui/freestart.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hm = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const DAY = 24 * 3600 * 1000;
const startOfDay = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
import { mins, hasTime } from '../duration.js';
import * as est from '../estimate.js';
const svg = (d, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true"${fill ? ' class="fill"' : ''}>${d}</svg>`;
const I = {
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="M6 4l14 8-14 8z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>', pulse: '<path d="M3 12h3l3-7 4 14 3-7h5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
};

// the day to do next: the day after the last one finished from this plan
function pickDay(plan, fin) {
  const lastDone = fin.find(x => x.planId === plan.id);
  const lastIdx = lastDone ? plan.days.findIndex(x => (x.nameEn || x.name) === lastDone.name) : -1;
  return (lastIdx + 1) % plan.days.length;
}
// "Day 1 · Monday · Upper" -> "Upper"
function dayTitle(name) {
  const t = String(name).replace(/^day\s*\d+\s*[·\-–:]?\s*/i, '').replace(/^(mon|tues|wednes|thurs|fri|satur|sun)day\s*[·\-–:]?\s*/i, '').trim();
  return t || name;
}
// "Short version": the first half of the day's exercises (at least 3), all their sets
const shortDay = day => ({ ...day, items: day.items.slice(0, Math.max(3, Math.ceil(day.items.length / 2))) });

export async function todayInfo() {
  const [pl, myPlan, all] = await Promise.all([pd.loadAll(), db.getSetting('myPlan', undefined), db.getAll('workouts'), data.load()]);
  const plan = data.trPlan(pl.all.find(p => p.id === (myPlan === undefined ? 'omid-3day' : myPlan)));
  if (!plan || !plan.days.length) return null;
  const fin = all.filter(x => x.finishedAt && x.type !== 'timer').sort((a, b) => b.startedAt - a.startedAt);
  const idx = pickDay(plan, fin), day = plan.days[idx];
  const doneToday = fin.length && startOfDay(fin[0].startedAt) === startOfDay(Date.now());
  const pace = est.pace(all);
  return { plan, idx, day, doneToday, pace, mins: est.minutes(day, pace) };
}
export async function startToday(short) {
  const i = await todayInfo(); if (!i || !i.day.items.length) return false;
  rest.unlock();
  return !!(await workout.startFromPlan(i.plan, short ? shortDay(i.day) : i.day)) || true;
}

export async function render(view) {
  const [w, flash, info, all, irun, bk, name] = await Promise.all([
    workout.getActive(), Promise.resolve(workout.takeFlash()), todayInfo(), db.getAll('workouts'),
    interval.getRun(), backup.due(), db.getSetting('userName', '')]);
  const now = new Date();
  const date = now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  const nm = String(name || '').trim();

  let hero, yourPlan = false;
  const pill = (label, ic, attrs) => `<${attrs.href ? 'a' : 'button'} class="pill" ${attrs.href ? `href="${attrs.href}"` : 'type="button"'} ${attrs.id ? `id="${attrs.id}"` : ''}>${svg(ic, true)}${label}</${attrs.href ? 'a' : 'button'}>`;
  if (w) {
    const sm = workout.summary(w), idle = Date.now() - (w.lastSetAt || w.startedAt);
    if (idle > 45 * 60 * 1000 && w.lastSetAt) {
      hero = { label: 'STILL TRAINING?', title: 'Finish at ' + hm(w.lastSetAt), meta: 'Your last set was at ' + hm(w.lastSetAt) + '.', link: '<a class="h-link" href="#/workout">Continue workout</a>', pill: pill('Finish', I.play, { id: 'fin-at' }), go: 'fin' };
    } else {
      hero = { label: 'IN PROGRESS', title: 'Continue workout', meta: `${w.waiting ? '' : workout.elapsed(w) + ' · '}${sm.sets} sets done · ${sm.total} exercise${sm.total === 1 ? '' : 's'}`, link: '', pill: pill('Continue', I.play, { href: '#/workout' }), go: '#/workout' };
    }
  } else if (irun && interval.TYPES[irun.type]) {
    hero = { label: 'TIMER RUNNING', title: interval.TYPES[irun.type].name, meta: 'Tap to go back to it', link: '', pill: pill('Open', I.play, { href: '#/interval/' + irun.type }), go: '#/interval/' + irun.type };
  } else if (info) {
    const { plan, idx, day } = info, multi = plan.days.length > 1;
    const label = 'UP NEXT' + (multi ? ' · DAY ' + (idx + 1) : '');
    if (day.items.length) {
      hero = { label, title: day.title || dayTitle(day.name), trT: !!day.title, meta: `${(day.warmup || []).length ? 'Warm-up + ' : ''}${day.items.length} exercise${day.items.length === 1 ? '' : 's'} · ~${info.mins} min`,
        link: day.items.length > 3 ? '<button class="h-link" type="button" id="h-short">Short version</button>' : '', pill: pill('Start', I.play, { id: 'h-go' }), go: 'start' };
    } else {
      hero = { label, title: day.title || dayTitle(day.name), trT: !!day.title, meta: 'No exercises yet', link: '', pill: pill('Add', I.plus, { href: '#/plan/' + encodeURIComponent(plan.id) }), go: '#/plan/' + encodeURIComponent(plan.id) };
    }
    yourPlan = true;
  } else {
    hero = { label: 'NO PLAN YET', title: 'Build your plan', meta: 'Pick exercises, sets and rest for each day', link: '<a class="h-link" href="#/plans">or copy an example</a>', pill: pill('Build', I.plus, { id: 'h-build' }), go: 'build' };
  }

  const recent = all.filter(x => x.finishedAt).sort((a, b) => b.startedAt - a.startedAt).slice(0, 2);
  const rows = recent.map(x => {
    const day = new Date(x.startedAt).toLocaleDateString([], { weekday: 'short' });
    const len = x.type === 'timer' ? Math.max(1, Math.round((x.timer?.seconds || 0) / 60)) : mins(x);
    return `<button class="hm-row" type="button" data-repeat="${esc(x.id)}"><span><b>${esc(x.name)}</b><small>${esc(day)}${x.type !== 'timer' && !hasTime(x) ? '' : ' · ' + len + ' min'}</small></span><span class="go">Repeat ›</span></button>`;
  }).join('') || '<button class="hm-row" type="button" data-free><span><b>Nothing yet</b><small>Your workouts show up here</small></span><span class="go">Start ›</span></button>';

  // the other days of your plan: smaller rows under the suggested one, any of them can be started
  let others = '';
  if (yourPlan) {
    const { plan, idx } = info;
    others = plan.days.map((day, i) => {
      if (i === idx) return '';
      const t = esc(day.title || dayTitle(day.name)), L = day.title ? data.langAttr() : '';
      const head = plan.days.length > 1 ? `Day ${i + 1} · <span${L}>${t}</span>` : `<span${L}>${t}</span>`;
      if (!day.items.length) return `<a class="hm-row" href="#/plan/${encodeURIComponent(plan.id)}"><span><b>${head}</b><small>No exercises yet</small></span><span class="go">Add ›</span></a>`;
      const n = day.items.length, m = est.minutes(day, info.pace);
      return `<button class="hm-row" type="button" data-day="${i}"><span><b>${head}</b><small>${n} exercise${n === 1 ? '' : 's'} · ~${m} min</small></span><span class="go">Start ›</span></button>`;
    }).join('');
  }
  const planHead = yourPlan ? `<div class="hm-rhead hm-phead"><h2>Your plan <small${info.plan.tr ? data.langAttr() : ''}>${esc(info.plan.name)}</small></h2><a href="#/plans">Change</a></div>` : '';

  const upd = update.isWaiting() && !w ? '<button class="upd" type="button" id="upd">New version ready · <b>Refresh</b></button>' : '';
  const chev = '<i class="chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></i>';
  view.innerHTML = `${upd}<header class="hm-head"><div><span class="hm-date">${esc(date)}</span><h1 class="hm-hello">Hi ${esc(nm || 'there')}</h1></div>
      <a href="#/settings" class="hm-gear" aria-label="${bk ? 'Settings (a backup is due)' : 'Settings'}">${svg(I.gear)}${bk ? '<i class="hm-dot" aria-hidden="true"></i>' : ''}</a></header>
    ${planHead}<section class="hero" id="hero" aria-label="${yourPlan ? 'Suggested next day' : 'Main action'}"><div><span class="h-label">${esc(hero.label)}</span><b class="h-title"${hero.trT ? data.langAttr() : ''}>${esc(hero.title)}</b><span class="h-meta">${esc(hero.meta)}</span></div>
      <div class="h-foot"><span>${hero.link}</span>${hero.pill}</div></section>
    ${others ? `<div class="list hm-days">${others}</div>` : ''}
    <div class="hm-tiles">
      <button class="hm-tile" type="button" id="t-free">${svg(I.plus)}${chev}<span><b>Free workout</b><small>Pick your moves</small></span></button>
      <button class="hm-tile" type="button" id="t-int">${svg(I.timer)}${chev}<span><b>Timer & intervals</b><small>Stopwatch · Tabata · EMOM</small></span></button>
    </div>
    <div class="hm-recent"><div class="hm-rhead"><h2>Recent</h2><a href="#/history">See all</a></div><div class="list">${rows}</div></div>`;
  if (flash) notice(flash);

  const go = async fn => { rest.unlock(); await fn(); location.hash = '#/workout'; };
  const hero$ = view.querySelector('#hero');
  const act = () => {
    if (hero.go === 'start') return go(() => startToday(false));
    if (hero.go === 'build') return view.querySelector('#h-build').onclick();
    if (hero.go === 'fin') return view.querySelector('#fin-at').onclick();
    location.hash = hero.go;
  };
  hero$.addEventListener('click', e => { if (!e.target.closest('a,button')) act(); });
  const q = s => view.querySelector(s);
  if (q('#upd')) q('#upd').onclick = () => update.apply();
  if (q('#h-go')) q('#h-go').onclick = () => go(() => startToday(false));
  if (q('#h-short')) q('#h-short').onclick = () => go(() => startToday(true));
  if (q('#h-build')) q('#h-build').onclick = async () => { const p = await pd.create('My plan'); await db.setSetting('myPlan', p.id); location.hash = '#/plan/' + encodeURIComponent(p.id); };
  if (q('#fin-at')) q('#fin-at').onclick = async () => { await workout.finishAt(w, w.lastSetAt); location.hash = '#/history/' + w.id; };
  q('#t-free').onclick = () => freeWorkout();
  q('#t-int').onclick = () => document.dispatchEvent(new CustomEvent('gp-timers'));
  view.querySelectorAll('[data-free]').forEach(b => b.onclick = () => freeWorkout());
  view.querySelectorAll('[data-day]').forEach(b => b.onclick = () => go(() => workout.startFromPlan(info.plan, info.plan.days[+b.dataset.day])));
  view.querySelectorAll('[data-repeat]').forEach(b => b.onclick = async () => {
    const x = all.find(y => y.id === b.dataset.repeat); if (!x) return;
    if (x.type === 'timer') {
      if (irun) { location.hash = '#/interval/' + irun.type; return; }
      const kind = x.timer && x.timer.kind;
      if (!interval.TYPES[kind]) { location.hash = '#/history/' + x.id; return; }
      await db.setSetting('intervalPending', { type: kind, cfg: x.timer.cfg || {}, speech: await db.getSetting('timerSpeech', true) });
      rest.unlock(); location.hash = '#/interval/' + kind; return;
    }
    go(() => workout.startFromWorkout(x));
  });
}
