// Plans: your own plans (edit them) and example plans (copy them), each day can be started from here.
import { idFrom as hevyId } from '../hevy.js';
import * as data from '../data.js';
import * as workout from './workout.js';
import * as rest from '../ui/rest.js';
import * as db from '../db.js';
import * as pd from '../plans-data.js';
import * as calendar from '../ui/calendar.js';
import * as langSw from '../ui/lang.js';
import * as wu from '../ui/warmup.js';
import * as cir from '../circuit.js';
import * as guided from './circuit.js';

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
  const [d, { mine, linked, examples: ex, all }, active, chosen] = await Promise.all([data.load(), pd.loadAll(), workout.getActive(), pd.myPlanId()]);
  const examples = ex.map(data.trPlan);   // example plans in the chosen language; your own plans stay as you typed them
  const own = [...linked.map(data.trPlan), ...mine];   // a plan added from a link (Pegah's) is listed with your own
  const orig = planId ? all.find(p => p.id === decodeURIComponent(planId)) : null;
  if (planId && !orig) { location.hash = '#/plans'; return; }
  const out = orig ? detail(view, data.trPlan(orig), orig, { d, active, chosen, dayIdx }) : list(view, { own, examples, chosen });
  langSw.wire(view, () => render(view));
  return out;
}

// the round plus on Plans → "Add by link": the list opens with the link box open
let addBox = false;
export const wantAddBox = () => { addBox = true; };

/* ---- the list: only the name and one sentence, tap to open ---- */
function list(view, { own, examples, chosen }) {
  const row = p => `<a class="plan-row" href="#/plans/${encodeURIComponent(p.id)}" data-hold="plan" data-id="${esc(p.id)}"><span${p.tr ? data.langAttr() : ''}><b>${esc(p.name)}</b><small>${esc(oneLine(p))}</small></span>${chosen === p.id ? '<em class="plan-mine">My plan</em>' : ''}</a>`;
  view.innerHTML = `<div id="plans"><div class="lib-title"><h1>Plans</h1>${langSw.switchHTML()}</div>
    ${chosen ? '' : '<p class="muted">No plan yet. Make your own, or open a ready-made plan below and tap “Use as my plan”.</p>'}
    <div class="plan-add"><button class="btn ghost" id="new-plan">${chosen ? 'Create a plan' : 'Make your plan'}</button><button class="btn ghost" id="get-toggle" aria-expanded="false" aria-controls="get-box">Add by link</button></div>
    <div class="card get-box" id="get-box" hidden><b>Add a plan by link</b>
      <p class="muted small">Paste the link a friend sent you (GymPal or Hevy), or type the plan's code.</p>
      <input class="search" id="get-code" maxlength="20000" placeholder="Link or code" aria-label="Plan link or code" autocapitalize="none" autocomplete="off" spellcheck="false">
      <button class="btn full" type="button" id="get-open">Open</button><p class="muted small" id="get-msg" hidden></p></div>
    ${own.length ? `<h2 class="label">My plans</h2><div class="list">${own.map(row).join('')}</div>` : chosen ? '<p class="muted">Make your own plan, or open an example and copy it.</p>' : ''}
    <h2 class="label">Examples</h2><div class="list">${examples.map(row).join('')}<a class="plan-row" href="#/stretch"><span><b>Stretching</b><small>5 or 10 minutes, with a timer.</small></span></a></div>
    <p class="muted small center">Hold a plan for more options: share, copy, delete.</p></div>`;
  view.querySelector('#new-plan').onclick = async () => { const p = await pd.create(); location.hash = '#/plan/' + p.id; };
  // iPhone: a link opened from WhatsApp goes to Safari, not to the Home Screen app, so the link (or a short code) can be pasted here
  const open = () => {
    const v = view.querySelector('#get-code').value.trim(), m = v.match(/#\/(import|get)\/([^\s#?]+)/);
    if (m) { location.hash = '#/' + m[1] + '/' + m[2]; return; }
    const hv = hevyId(v); if (hv) { location.hash = '#/hevy/' + hv; return; }   // a Hevy routine link (Dec 21)
    if (/^[a-z0-9-]{2,40}$/i.test(v)) { location.hash = '#/get/' + encodeURIComponent(v.toLowerCase()); return; }
    const msg = view.querySelector('#get-msg'); msg.hidden = false; msg.textContent = v ? 'That is not a GymPal or Hevy plan link, or a code.' : 'Paste the link or type the code first.';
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
function detail(view, p, orig, { d, active, chosen, dayIdx }) {
  const L = p.tr ? data.langAttr() : '';
  const dayHTML = (day, di) => `<details class="sec day">
      <summary data-hold="day" data-id="${esc(p.id + '|' + di)}"><span${L}>${esc(day.name)}</span> <span class="muted small">· ${cir.countText(day)}${day.extra ? ' · extra day, not in the order' : ''}</span></summary>
      <div>${cir.isCircuit(day) ? guided.planHTML(day, d, L) : `${wu.planHTML(day.warmup, d, L)}<ol class="plan-items">${day.items.map((it, ii) => {
        const x = d.byId.get(it.id); if (!x) return '';
        const lab = pd.labels(day.items)[ii];   // 1, 2a, 2b, 3 … (2a and 2b are done back to back)
        return `<li><a href="#/ex/${encodeURIComponent(it.id)}" data-hold="ex" data-id="${esc(it.id)}" data-l="${esc(lab)}"><b>${esc(x.name)}</b><small>${it.sets} × ${esc(String(it.reps).replace('-', '–'))}${it.rest && !it.ss ? ' · rest ' + it.rest + ' s' : ''}${it.ss ? ' · then the next one, no rest' : ''}${it.note ? ` · <span${L}>${esc(it.note)}</span>` : ''}</small></a></li>`;
      }).join('')}</ol>`}
      ${(cir.isCircuit(day) ? [] : day.timers || []).map(t => `<p class="pl-timer"><span class="pl-ti" aria-hidden="true">⏱</span><span><b${L}>${esc(t.name || 'Timer')}</b> <small class="muted">${esc(pd.timerLine(t))}${t.short ? ' · also in the short version' : ''}</small>${(t.cfg && t.cfg.moves || []).length ? `<small class="muted"${L}>${t.cfg.moves.map(m => esc(data.moveName(m))).join(' · ')}</small>` : ''}</span></p>`).join('')}
      ${!day.items.length ? `<p class="muted small">No exercises yet.</p>${p.example ? '' : `<a class="btn ghost full" href="#/plan/${esc(p.id)}">Add exercises</a>`}`
        : active ? '<p class="muted small">You already have a workout open. Finish it first, then start this day.</p><a class="btn ghost full" href="#/workout">Continue workout</a>'
        : `<button class="btn ghost full" data-start="${di}">Start this day</button>`}</div></details>`;
  view.innerHTML = `<div id="plans"><div class="lib-title"><a href="#/plans" class="back">‹ Plans</a>${langSw.switchHTML('sm')}</div>
    <h1${L}>${esc(p.name)}</h1>${p.note ? noteHTML(p.note, L) : `<p class="muted">${esc(oneLine(p))}</p>`}
    <button class="btn full" id="p-mine">${chosen === p.id ? 'This is my plan ✓' : 'Use as my plan'}</button>
    ${p.example ? '<button class="btn ghost full" id="p-copy">Copy and edit</button>' : `<a class="btn ghost full" href="#/plan/${esc(p.id)}">Edit plan</a>`}
    <button class="btn ghost full" id="p-cal">Add to calendar</button>
    <h2 class="label">Days</h2><div class="list">${p.days.map(dayHTML).join('')}</div>
    <p class="muted small center">Hold a day for options: start it now.</p></div>`;
  const det = view.querySelectorAll('details')[+dayIdx];
  if (dayIdx !== undefined && det) { det.open = true; det.scrollIntoView(); }
  const $ = s => view.querySelector(s);
  $('#p-mine').onclick = async () => { await db.setSetting('myPlan', chosen === p.id ? null : p.id); render(view); };
  if ($('#p-copy')) $('#p-copy').onclick = async () => { const c = await pd.copyOf(p); location.hash = '#/plan/' + c.id; };
  $('#p-cal').onclick = () => calendar.openSheet(orig, d);   // English day names: the calendar reads the weekday from them
  view.querySelectorAll('[data-start]').forEach(b => b.onclick = async () => {
    rest.unlock();
    await workout.startFromPlan(p, p.days[+b.dataset.start]);
    location.hash = '#/workout';
  });
}
