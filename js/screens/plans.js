// Workouts (#/plans): your usual plan, your single workouts, and other plans. Any day of any of them can be done today.
import { idFrom as hevyId } from '../hevy.js';
import * as data from '../data.js';
import * as workout from './workout.js';
import * as db from '../db.js';
import * as pd from '../plans-data.js';
import * as calendar from '../ui/calendar.js';
import * as langSw from '../ui/lang.js';
import * as wu from '../ui/warmup.js';
import * as cir from '../circuit.js';
import * as guided from './circuit.js';
import * as est from '../estimate.js';
import { startDay } from '../ui/freestart.js';
import { menu } from '../ui/hold.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// one short sentence for the list: the first sentence of the note, else a count
const oneLine = p => {
  const n = String(p.note || '').trim();
  if (n) { const m = n.match(/^.*?[.!?](?=\s|$)/); return m ? m[0] : n; }
  const ex = p.days.reduce((t, d) => t + d.items.length, 0);
  return p.days.length + ' day' + (p.days.length === 1 ? '' : 's') + ' · ' + ex + ' exercise' + (ex === 1 ? '' : 's');
};

export async function render(view) {
  const [, planId, dayIdx] = location.hash.replace(/^#\//, '').split('/');
  const [d, { mine, singles, linked, examples: ex, all }, chosen, done] = await Promise.all([data.load(), pd.loadAll(), pd.myPlanId(), db.getAll('workouts')]);
  const examples = ex.map(data.trPlan);   // example plans in the chosen language; your own plans stay as you typed them
  const own = [...linked.map(data.trPlan), ...mine];   // a plan added from a link (Pegah's) is listed with your own
  const orig = planId ? all.find(p => p.id === decodeURIComponent(planId)) : null;
  if (planId && !orig) { location.hash = '#/plans'; return; }
  const out = orig ? detail(view, data.trPlan(orig), orig, { d, chosen, dayIdx }) : list(view, { own, singles: singles.map(data.trPlan), examples, chosen, pace: est.pace(done) });
  langSw.wire(view, () => render(view));
  return out;
}

// "New" and the round plus: one workout, or a plan of a few of them
export const newActions = () => [
  { label: 'One workout', sub: 'Exercises for one day, on its own', run: async () => {
    workout.openMultiPicker(await data.load(), async list => { const p = await pd.createSingle('', { items: list.map(pd.newItem) }); location.hash = '#/plan/' + p.id; },
      { goLabel: n => `Add ${n} exercise${n === 1 ? '' : 's'}` }); } },
  { label: 'A plan', sub: 'A few workouts, one after the other', run: async () => { const p = await pd.create(); location.hash = '#/plan/' + p.id; } },
];

// the round plus on Workouts → "Add by link": the list opens with the link box open
let addBox = false;
export const wantAddBox = () => { addBox = true; };

/* ---- the list: only the name and one sentence, tap to open ---- */
function list(view, { own, singles, examples, chosen, pace }) {
  const row = p => `<a class="plan-row" href="#/plans/${encodeURIComponent(p.id)}" data-hold="plan" data-id="${esc(p.id)}"><span${p.tr ? data.langAttr() : ''}><b>${esc(p.name)}</b><small>${esc(sub(p))}</small></span>${p.example && !p.code && p.id !== chosen ? '<em class="plan-mine">Example</em>' : ''}</a>`;
  const usual = [...own, ...examples].find(p => p.id === chosen), others = [...own, ...examples].filter(p => p !== usual);
  // your usual plan: its days in a line; a single workout: how much and how long; other plans: their first sentence
  const sub = p => p === usual ? p.days.map(x => x.title || pd.dayTitle(x.name)).join(' · ')
    : singles.includes(p) ? cir.countText(p.days[0]) + (p.days[0].items.length ? ' · ~' + est.minutes(p.days[0], pace, !!p.home) + ' min' : '') : oneLine(p);
  view.innerHTML = `<div id="plans"><div class="lib-title"><h1>Workouts</h1>${langSw.switchHTML()}</div>
    <div class="plan-add"><button class="btn ghost" id="new-plan">New</button><button class="btn ghost" id="get-toggle" aria-expanded="false" aria-controls="get-box">Add by link</button></div>
    <div class="card get-box" id="get-box" hidden><b>Add by link</b>
      <p class="muted small">Paste the link a friend sent you (GymPal or Hevy), or type a code.</p>
      <input class="search" id="get-code" maxlength="20000" placeholder="Link or code" aria-label="Link or code" autocapitalize="none" autocomplete="off" spellcheck="false">
      <button class="btn full" type="button" id="get-open">Open</button><p class="muted small" id="get-msg" hidden></p></div>
    <h2 class="label">My usual plan</h2>${usual ? `<div class="list">${row(usual)}</div>` : '<p class="muted">None. You can train without one, or open a plan below and tap “Use as my usual plan”.</p>'}
    ${singles.length ? `<h2 class="label">My workouts</h2><div class="list">${singles.map(row).join('')}</div>` : ''}
    <h2 class="label">${usual ? 'Other plans' : 'Plans'}</h2><div class="list">${others.map(row).join('')}<a class="plan-row" href="#/stretch"><span><b>Stretching</b><small>5 or 10 minutes, with a timer.</small></span></a></div>
    <p class="muted small center">Hold a workout or plan for more options: share, copy, delete.</p></div>`;
  view.querySelector('#new-plan').onclick = () => menu({ title: 'New', actions: newActions() });
  // iPhone: a link opened from WhatsApp goes to Safari, not to the Home Screen app, so the link (or a short code) can be pasted here
  const open = () => {
    const v = view.querySelector('#get-code').value.trim(), m = v.match(/#\/(import|get)\/([^\s#?]+)/);
    if (m) { location.hash = '#/' + m[1] + '/' + m[2]; return; }
    const hv = hevyId(v); if (hv) { location.hash = '#/hevy/' + hv; return; }   // a Hevy routine link (Dec 21)
    if (/^[a-z0-9-]{2,40}$/i.test(v)) { location.hash = '#/get/' + encodeURIComponent(v.toLowerCase()); return; }
    const msg = view.querySelector('#get-msg'); msg.hidden = false; msg.textContent = v ? 'That is not a GymPal or Hevy link, or a code.' : 'Paste the link or type the code first.';
  };
  view.querySelector('#get-toggle').onclick = e => {
    const box = view.querySelector('#get-box'), show = box.hidden; box.hidden = !show; e.currentTarget.setAttribute('aria-expanded', show);
    if (show) view.querySelector('#get-code').focus();
  };
  view.querySelector('#get-open').onclick = open;
  if (addBox) { addBox = false; view.querySelector('#get-toggle').click(); view.querySelector('#get-box').scrollIntoView({ block: 'center' }); }
  view.querySelector('#get-code').onkeydown = e => { if (e.key === 'Enter') open(); };
}

// the plan's note keeps its lines: only its first line shows; the rest (rules, safety, tips) is behind "Read before you start" (Omid, Dec 12: keep the page clean)
function noteHTML(note, L) {
  const n = String(note).trim(), i = n.indexOf('\n');
  const lead = i < 0 ? n : n.slice(0, i).trim(), more = i < 0 ? '' : n.slice(i).trim();
  return `<p class="muted pl-note"${L}>${esc(lead)}</p>` + (more ? `<details class="sec pl-more"><summary><span class="warn-i" aria-hidden="true">⚠</span>&nbsp;Read before you start</summary><div class="muted pl-note"${L}>${esc(more)}</div></details>` : '');
}

/* ---- one plan: description, actions, days with their exercises ---- */
function detail(view, p, orig, { d, chosen, dayIdx }) {
  const L = p.tr ? data.langAttr() : '', single = pd.isSingle(orig) && chosen !== p.id;
  const dayHTML = (day, di) => `<details class="sec day"${single ? ' open' : ''}>
      <summary data-hold="day" data-id="${esc(p.id + '|' + di)}"><span${L}>${single ? 'Exercises' : esc(day.name)}</span> <span class="muted small">· ${cir.countText(day)}${day.extra ? ' · extra day, not in the order' : ''}</span></summary>
      <div>${cir.isCircuit(day) ? guided.planHTML(day, d, L) : `${wu.planHTML(day.warmup, d, L)}<ol class="plan-items">${day.items.map((it, ii) => {
        const x = d.byId.get(it.id); if (!x) return '';
        const lab = pd.labels(day.items)[ii];   // 1, 2a, 2b, 3 … (2a and 2b are done back to back)
        return `<li><a href="#/ex/${encodeURIComponent(it.id)}" data-hold="ex" data-id="${esc(it.id)}" data-l="${esc(lab)}"><b>${esc(x.name)}</b><small>${it.sets} × ${esc(String(it.reps).replace('-', '–'))}${it.rest && !it.ss ? ' · rest ' + it.rest + ' s' : ''}${it.ss ? ' · then the next one, no rest' : ''}${it.note ? ` · <span${L}>${esc(it.note)}</span>` : ''}</small></a></li>`;
      }).join('')}</ol>`}
      ${(cir.isCircuit(day) ? [] : day.timers || []).map(t => `<p class="pl-timer"><span class="pl-ti" aria-hidden="true">⏱</span><span><b${L}>${esc(t.name || 'Timer')}</b> <small class="muted">${esc(pd.timerLine(t))}${t.short ? ' · also in the short version' : ''}</small>${(t.cfg && t.cfg.moves || []).length ? `<small class="muted"${L}>${t.cfg.moves.map(m => esc(data.moveName(m))).join(' · ')}</small>` : ''}</span></p>`).join('')}
      ${!day.items.length ? `<p class="muted small">No exercises yet.</p>${p.example ? '' : `<a class="btn ghost full" href="#/plan/${esc(p.id)}">Add exercises</a>`}`
        : single ? '' : `<button class="btn ghost full" data-start="${di}">Do it today</button>`}</div></details>`;
  view.innerHTML = `<div id="plans"><div class="lib-title"><a href="#/plans" class="back">‹ Workouts</a>${langSw.switchHTML('sm')}</div>
    <h1${L}>${esc(p.name)}</h1>${p.note ? noteHTML(p.note, L) : `<p class="muted">${esc(single ? cir.countText(p.days[0]) : oneLine(p))}</p>`}
    ${single ? (p.days[0].items.length ? '<button class="btn full" data-start="0">Do it today</button>' : '')
      : `<button class="btn full" id="p-mine">${chosen === p.id ? 'This is my usual plan ✓' : 'Use as my usual plan'}</button>`}
    ${p.example ? '<button class="btn ghost full" id="p-copy">Copy and edit</button>' : `<a class="btn ghost full" href="#/plan/${esc(p.id)}">${single ? 'Edit workout' : 'Edit plan'}</a>`}
    ${single ? '' : '<button class="btn ghost full" id="p-cal">Add to calendar</button>'}
    ${single ? '' : `<h2 class="label">Days</h2>${chosen && chosen !== p.id ? '<p class="muted small">You can do any of these today. Your usual plan stays as it is.</p>' : ''}`}<div class="list${single ? ' secs' : ''}">${p.days.map(dayHTML).join('')}</div>
    ${single ? '' : '<p class="muted small center">Hold a day for options.</p>'}</div>`;
  const det = view.querySelectorAll('details')[+dayIdx];
  if (dayIdx !== undefined && det) { det.open = true; det.scrollIntoView(); }
  const $ = s => view.querySelector(s);
  if ($('#p-mine')) $('#p-mine').onclick = async () => { await db.setSetting('myPlan', chosen === p.id ? null : p.id); render(view); };
  if ($('#p-copy')) $('#p-copy').onclick = async () => { const c = await pd.copyOf(p); location.hash = '#/plan/' + c.id; };
  if ($('#p-cal')) $('#p-cal').onclick = () => calendar.openSheet(orig, d);   // English day names: the calendar reads the weekday from them
  view.querySelectorAll('[data-start]').forEach(b => b.onclick = () => startDay(p, p.days[+b.dataset.start]));
}
