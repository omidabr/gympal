// Free workout: one page with a box per exercise. Progress is saved after every change to a set.
import * as data from '../data.js';
import * as db from '../db.js';
import * as rest from '../ui/rest.js';
import * as plates from '../ui/plates.js';
import * as gear from '../ui/gear.js';
import { videoLinkHTML } from '../ui/links.js';
import * as undo from '../ui/undo.js';
import { MAX_MS } from '../duration.js';
import * as pain from '../ui/pain.js';
import * as cardio from '../ui/cardio.js';
import * as cal from '../calories.js';
import * as wu from '../ui/warmup.js';
import * as ws from '../ui/warmsets.js';
import { askName } from '../ui/amount.js';
import * as pd from '../plans-data.js';
import * as ht from '../ui/holdtimer.js';
import * as tb from '../ui/tblock.js';
import * as cir from '../circuit.js';
import * as guided from './circuit.js';
import * as swap from '../ui/swap.js';
import * as rir from '../ui/rir.js';
import * as est from '../estimate.js';
import * as U from '../units.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ACTIVE = 'activeWorkout';
let timer = null, wakeLock = null;
const dropped = new Set();   // workouts closed without saving: a late save (leaving the page) must not bring them back

/* ---------- storage helpers ---------- */
export async function getActive() {
  const id = await db.getSetting(ACTIVE, null);
  if (!id) return null;
  const w = await db.get('workouts', id);
  return w && !w.finishedAt ? w : null;
}
// Undo helpers: put a deleted set or exercise back in the same place, in what is saved now.
export async function undoSet(wid, ii, si, set) {
  const cur = await db.get('workouts', wid); if (!cur || !cur.items[ii]) return;
  cur.items[ii].sets.splice(si, 0, set); await db.put('workouts', cur);
}
export async function undoItem(wid, idx, item) {
  const cur = await db.get('workouts', wid); if (!cur) return;
  cur.items.splice(idx, 0, item); await db.put('workouts', cur);
}
// sets for a newly added exercise: last time's numbers, else 3 empty sets
async function freshItem(x, exceptId) {
  const last = await lastSets(x.id, exceptId);
  const blank = () => ({ kg: '', reps: '', sec: '', min: '', done: false });
  const sets = last ? last.sets.map(s => ({ kg: s.kg ?? '', reps: s.reps ?? '', sec: s.sec ?? '', min: s.min ?? '', done: false })) : [blank(), blank(), blank()];
  return { item: { exerciseId: x.id, sets }, last };
}
// a free workout with the moves picked in the Free workout picker (or none)
export async function startFree(picked = []) {
  const existing = await getActive();
  if (existing) return existing;
  const now = Date.now();
  const items = [];
  for (const x of picked) items.push((await freshItem(x)).item);
  if (items.length) { const d = await data.load(); await gear.resolveAll(items, d.byId); }
  const w = { id: db.uid(), type: 'free', name: 'Free workout', startedAt: now, finishedAt: null, lastSetAt: null, items, waiting: true, ...(items.length ? { overview: true } : {}) };
  await db.put('workouts', w);
  await db.setSetting(ACTIVE, w.id);
  return w;
}

// add one exercise to the open workout from outside the workout page (hold an exercise > "Add to my workout")
export async function addToActive(x) {
  const w = await getActive(); if (!w || !x || w.circuit) return false;   // a circuit has its own fixed list of moves
  w.items.push((await freshItem(x, w.id)).item);
  const d = await data.load(); await gear.resolveAll(w.items, d.byId);
  await db.put('workouts', w); return true;
}
// close the open workout to start a new one: saved to History if a set was ticked, else dropped (nothing to keep)
export async function closeForNew(w) {
  if (summary(w).sets) return finishAt(w, w.lastSetAt || Date.now());
  dropped.add(w.id); await db.remove('workouts', w.id); await db.setSetting(ACTIVE, null); rest.cancel(); releaseWake();
}
// a workout that was only opened, never started: still the overview (or an empty free workout), clock off,
// nothing ticked or logged. Leaving it drops it, so it doesn't stay "in progress" (DESIGN.md "Opening is not starting").
export const untouched = w => !!w && !!w.waiting && (!!w.overview || !w.items.length) && !summary(w).sets
  && !wu.doneOf(w.warmup) && !ws.anyDone(w.items) && !(w.cardio || []).length && !(w.timers || []).some(t => t && t.result);
export async function dropUntouched() { const w = await getActive(); if (untouched(w)) await closeForNew(w); }
export async function finishAt(w, ts) {
  // timer never started = no time; a clock that was running never counts past 3 hours
  if (w.waiting) { w.noTimer = true; delete w.waiting; } else ts = Math.min(ts, w.startedAt + MAX_MS);
  delete w.fullCircuit;
  if (w.keepAs) { const n = w.keepAs; delete w.keepAs; try { await pd.keep(w, n, await data.load()); } catch (e) { console.warn('workout not kept', e); } }   // "Keep this workout" on the finish screen
  w.finishedAt = ts; await db.put('workouts', w); await db.setSetting(ACTIVE, null); rest.cancel(); releaseWake();
}
// start a workout from one day of a plan (sets pre-filled from last time, target and rest kept per exercise)
export async function startFromPlan(plan, day) {
  const existing = await getActive();
  if (existing) return null;
  const all = await db.getAll('workouts');
  const fin = all.filter(w => w.finishedAt).sort((a, b) => b.startedAt - a.startedAt);
  const lastFor = id => { for (const w of fin) { const it = w.items.find(i => i.exerciseId === id); const ss = it && it.sets.filter(x => x.done && !x.warmup); if (ss && ss.length) return ss; } return null; };
  const circuit = cir.isCircuit(day) ? JSON.parse(JSON.stringify(day.circuit)) : null;
  const items = circuit ? cir.workoutItems(circuit, await data.load(), id => { const l = lastFor(id); return l ? l[l.length - 1].kg : ''; }) : day.items.map(p => {
    const last = lastFor(p.id);
    const blank = () => ({ kg: '', reps: '', sec: '', min: '', done: false });
    const sets = Array.from({ length: p.sets }, (_, i) => last && last[Math.min(i, last.length - 1)] ? { kg: last[Math.min(i, last.length - 1)].kg ?? '', reps: last[Math.min(i, last.length - 1)].reps ?? '', sec: last[Math.min(i, last.length - 1)].sec ?? '', min: last[Math.min(i, last.length - 1)].min ?? '', done: false } : blank());
    return { exerciseId: p.id, sets, target: p.sets + ' × ' + p.reps.replace('-', '–') + (p.note ? ' · ' + p.note : ''), rest: p.rest || null, ...(typeof p.short === 'number' ? { short: p.short } : {}), ...(p.ss ? { ss: true } : {}), ...(p.side ? { side: 1 } : {}) };
  });
  const w = { id: db.uid(), type: 'plan', planId: plan.id, name: day.nameEn || day.name, startedAt: Date.now(), finishedAt: null, lastSetAt: null, items, waiting: true, overview: true };
  if (circuit) w.circuit = circuit;   // shown one move at a time (js/screens/circuit.js)
  if (plan.home) w.home = true;   // a home plan: the time guess counts less setup per exercise
  if (day.warmup && day.warmup.length) w.warmup = wu.forWorkout(day.warmup);   // the optional checklist, never logged as sets
  if (!circuit && day.timers && day.timers.length) w.timers = JSON.parse(JSON.stringify(day.timers));   // finishers: timer blocks after the exercises
  await db.put('workouts', w); await db.setSetting(ACTIVE, w.id);
  return w;
}
// repeat a finished workout: same exercises and set count, numbers pre-filled from it
export async function startFromWorkout(src) {
  const existing = await getActive();
  if (existing || !src) return null;
  let circuit = null;
  if (cir.isCircuit(src)) { circuit = JSON.parse(JSON.stringify(src.circuit)); delete circuit.at; delete circuit.skip; }
  const srcKg = id => { const it = src.items.find(i => i.exerciseId === id), ss = it ? it.sets.filter(s => s.done) : []; return ss.length ? ss[ss.length - 1].kg : ''; };
  const items = circuit ? cir.workoutItems(circuit, await data.load(), srcKg).map(it => { const o = src.items.find(i => i.exerciseId === it.exerciseId) || {}; return { ...it, ...(o.equip ? { equip: o.equip } : {}), ...(o.bar ? { bar: o.bar } : {}) }; }) : src.items.map(it => {
    const ss = it.sets.filter(s => s.done);
    const sets = (ss.length ? ss : it.sets).map(s => ({ kg: s.kg ?? '', reps: s.reps ?? '', sec: s.sec ?? '', min: s.min ?? '', done: false }));
    return { exerciseId: it.exerciseId, sets, ...(it.target ? { target: it.target } : {}), ...(it.rest ? { rest: it.rest } : {}), ...(it.equip ? { equip: it.equip } : {}), ...(it.bar ? { bar: it.bar } : {}), ...(it.ss ? { ss: true } : {}), ...(it.side ? { side: 1 } : {}) };
  });
  const w = { id: db.uid(), type: src.type, planId: src.planId, name: src.name, startedAt: Date.now(), finishedAt: null, lastSetAt: null, items, waiting: true, overview: true };
  if (circuit) w.circuit = circuit;
  if (src.home) w.home = true;
  // a plan workout gets the day's warm-up as the plan has it now (older workouts have none)
  const planWu = src.type === 'plan' ? await pd.dayWarmup(src.planId, src.name, data.trPlan).catch(() => null) : null;
  if (planWu || (src.warmup && src.warmup.length)) w.warmup = wu.forWorkout(planWu || src.warmup);
  if (src.timers && src.timers.length) { w.timers = src.timers.map(({ result, ...t }) => JSON.parse(JSON.stringify(t))); if (src.tShort) w.tShort = true; }
  await db.put('workouts', w); await db.setSetting(ACTIVE, w.id);
  return w;
}
export const doneCount =it => it.sets.filter(s => s.done).length;
export const itemDone = it => it.sets.length > 0 && doneCount(it) === it.sets.length;
export function summary(w) {
  const sets = w.items.reduce((n, it) => n + doneCount(it), 0);
  return { sets, exercises: w.items.filter(itemDone).length, total: w.items.length };
}
const fmtTime = ms => {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(r).padStart(2, '0');
};
// the clock is optional: it starts only when the person taps "Start timer", and stops at 3 hours
export const elapsed = w => w.waiting ? '' : fmtTime(Math.min(MAX_MS, Date.now() - w.startedAt));
const stopped = w => !w.waiting && Date.now() - w.startedAt >= MAX_MS;
const begin = w => { if (w.waiting) { w.waiting = false; w.startedAt = Date.now(); } };

// last finished workout that has done sets for this exercise
async function lastSets(exerciseId, exceptId) {
  const all = await db.getAll('workouts');
  const rows = all.filter(w => w.id !== exceptId && w.finishedAt).sort((a, b) => b.startedAt - a.startedAt);
  for (const w of rows) {
    const it = w.items.find(i => i.exerciseId === exerciseId);
    const sets = it && it.sets.filter(s => s.done && !s.warmup);
    if (sets && sets.length) return { sets, it };
  }
  return null;
}
const lastLine = (sets, log, left) => sets.map(s => (log === 'min' ? (s.min || 0) + ' min' : log === 'time' ? (s.sec || 0) + ' s' : log === 'reps' ? String(s.reps ?? '') : (s.kg !== '' && s.kg != null ? (log === 'assist' ? 'help ' + U.text(s.kg) + ' × ' : U.show(s.kg) + ' × ') : '') + (s.reps ?? '')) + (left ? rir.short(s) : '')).join(', ');

// "Last: 60 × 8, 60 × 8"; for a barbell the numbers are totals with the bar; other equipment last time is named
function lastText(last, it, log, left) {
  const tag = gear.lastTag(last.it, it);
  const head = tag ? 'Last (' + tag + ')' : log === 'wr' && it.equip === 'barbell' && (!last.it.equip || last.it.equip === 'barbell') ? 'Last (with the bar)' : 'Last';
  return head + ': ' + esc(lastLine(last.sets, log, left));
}

/* ---------- page ---------- */
export async function render(view, nav) {
  clearInterval(timer);
  const w = await getActive();
  if (!w) { location.hash = '#/today'; return; }
  const d = await data.load();
  // a plan workout started before its day had a warm-up: add the warm-up now (unticked; it is never logged)
  if (w.type === 'plan' && !w.warmup) { const pw = await pd.dayWarmup(w.planId, w.name, data.trPlan).catch(() => null); if (pw) { w.warmup = wu.forWorkout(pw); await db.put('workouts', w); } }
  if (w.circuit) return renderCircuit(view, w, d);
  // a new workout opens as an overview: every exercise closed, a big Start on top (DESIGN.md "Workout overview")
  if (w.overview && (!w.items.length || w.items.some(it => it.sets.some(x => x.done)))) delete w.overview;
  let openIdx = w.overview ? -1 : w.items.findIndex(it => !itemDone(it));
  let wuOpen = false, ordering = false, tOpen = -1;   // tOpen: the open timer block
  const irun = await db.getSetting('intervalRun', null);   // the warm-up box starts closed (it is optional)
  let plateCfg = await plates.load();
  if (await gear.resolveAll(w.items, d.byId)) await db.put('workouts', w);
  const rirOn = await rir.isOn();   // "reps in the tank", off until turned on in Settings
  let rirAsk = '';                  // the set just ticked, "<exercise>:<set>"
  const lastCache = new Map();
  for (const it of w.items) lastCache.set(it.exerciseId, await lastSets(it.exerciseId, w.id));
  const everyWorkout = await db.getAll('workouts');
  const painOf = id => pain.lastPain(everyWorkout, id, w.id);

  const save = () => dropped.has(w.id) ? Promise.resolve() : db.put('workouts', w).catch(e => console.warn('save failed', e));
  const steps = (await db.getSetting(U.stepsKey(), {})) || {};  // weight step per exercise id (long-press + or −)

  view.innerHTML = `<div class="wk">
    <div class="wk-top"><div>${w.type === 'plan' && data.planDayName(w.name) ? `<h1${data.langAttr()}>${esc(data.planDayName(w.name))}</h1>` : `<h1>${esc(w.name)}</h1>`}<span id="wk-timewrap"><span class="muted" id="wk-time"></span> · </span><span class="muted" id="wk-done"></span><span class="muted wk-left" id="wk-left"></span><p class="muted small" id="wk-stop" hidden>The timer stopped after 3 hours.</p></div><button class="wk-tbtn" type="button" data-open-timer aria-label="Open the timer"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 3h6"/></svg><span>Timer</span></button></div>
    <div id="ov"></div>
    <div id="boxes"></div>
    <div class="wk-tools"><button class="h-link" type="button" id="order" hidden>Change order</button></div>
    <button class="btn ghost full" id="add">Add exercise</button>
    <div id="cardio"></div>
    <button class="btn ghost full" id="begin" hidden>Start timer</button>
    <button class="btn full" id="finish">Finish workout</button>
    <button class="btn ghost full" id="notnow" hidden>Not now</button>
    <p class="muted small center" id="wk-foot">Your sets are saved as you tick them. You can leave and come back any time.</p>
  </div>`;
  const $ = s => view.querySelector(s);

  const pace = est.pace(everyWorkout);
  const tick = () => {
    if (!document.body.contains($('#wk-time') || document.body)) { clearInterval(timer); return; }
    const t = $('#wk-time'); if (!t) { clearInterval(timer); return; }
    t.textContent = elapsed(w); $('#wk-timewrap').hidden = !!w.waiting; $('#wk-stop').hidden = !stopped(w);
    if (stopped(w)) releaseWake();
    const s = summary(w); $('#wk-done').textContent = s.exercises + ' of ' + s.total + ' done';
    const left = est.leftMinutes(w, pace); $('#wk-left').textContent = left ? 'about ' + left + ' min left' : '';
  };
  timer = setInterval(tick, 1000); tick();
  keepAwake();

  function rowHTML(it, x, s, i) {
    const log = x.log || 'wr';
    const done = (s.done ? ' done' : '') + (!s.done && it.sets.findIndex(z => !z.done) === i ? ' cur' : '');
    // one field = big minus, the number (tap it for the number pad), big plus
    const inp = (f, label, mode, ph, val = s[f] ?? '') => `<div class="stepper"><button class="stbtn" type="button" data-step="-1" data-f="${f}" data-i="${i}" aria-label="Less ${label.toLowerCase()}, set ${i + 1}">−</button><input class="in${String(val).length > 3 ? ' lng' : ''}" inputmode="${mode}" aria-label="${label} for set ${i + 1}" data-f="${f}" data-i="${i}" placeholder="${ph}" value="${esc(val)}"><button class="stbtn" type="button" data-step="1" data-f="${f}" data-i="${i}" aria-label="More ${label.toLowerCase()}, set ${i + 1}">+</button></div>`;
    return `<div class="set${done}" data-set="${i}"><span class="n">${i + 1}</span><div class="fields">
      ${log === 'wr' ? inp('kg', gear.label(it), 'decimal', gear.placeholder(it), gear.shown(it, s.kg)) : log === 'assist' ? inp('kg', 'Help in ' + U.word(), 'decimal', 'Help ' + U.unit(), gear.shown(it, s.kg)) : ''}
      ${log === 'min' ? inp('min', 'Minutes', 'decimal', 'min') : log === 'time' ? inp('sec', 'Seconds', 'numeric', 'sec') : inp('reps', 'Reps', 'numeric', 'reps')}</div>
      <button class="tickbtn${s.done ? ' on' : ''}" data-tick="${i}" aria-label="${s.done ? 'Undo set ' : 'Done: set '}${i + 1}" aria-pressed="${!!s.done}"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></button><button class="morebtn" type="button" data-more="${i}" aria-label="More for set ${i + 1}" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button>${log === 'wr' && it.equip === 'barbell' ? `<button class="plates" data-pl="${i}" aria-label="Bar and plates">${esc(gear.totalLine(it, s.kg, plateCfg))}</button>` : ''}</div>${rirHTML(w.items.indexOf(it), i)}${log === 'assist' && i === 0 ? '<p class="small muted assist-hint">Less help = stronger.</p>' : ''}`;
  }

  // the question stands right under the set just ticked; if its box has closed (the exercise is done), under the closed box
  function rirHTML(idx, si = -1) {
    const [a, b] = rirAsk.split(':').map(Number);
    if (!rirAsk || a !== idx || (si >= 0 && si !== b)) return '';
    const s = w.items[a].sets[b]; return s && s.done ? rir.rowHTML(s, b, rirAsk) : '';
  }
  const wsHTML = it => ws.rowHTML(it, plateCfg, kg => plates.sides(kg, { ...plateCfg, bar: it.bar }));
  function boxesHTML() { return wu.boxHTML(w, d, wuOpen, ht) + exBoxesHTML() + (ordering ? '' : tb.boxesHTML(w, tOpen, irun)); }
  function exBoxesHTML() {
    if (!w.items.length) return '<div class="empty muted">Nothing here yet. Tap <b>Add exercise</b> and add all your exercises. The timer is optional: start it when you want.</div>';
    if (ordering) return '<p class="muted small">Move an exercise up or down. Only for this workout: your plan stays the same.</p>' + w.items.map((it, idx) => {
      const x = d.byId.get(it.exerciseId), last = idx === w.items.length - 1;
      return `<div class="ord-row" data-idx="${idx}"><span class="num">${idx + 1}</span><span class="nm"${data.langAttr()}>${esc(x ? x.name : it.exerciseId)}</span>
        <button class="ord-btn" type="button" data-mv="-1" ${idx ? '' : 'disabled'} aria-label="Move ${esc(x ? x.name : '')} up"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>
        <button class="ord-btn" type="button" data-mv="1" ${last ? 'disabled' : ''} aria-label="Move ${esc(x ? x.name : '')} down"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div>`;
    }).join('');
    const lab = pd.labels(w.items);
    return w.items.map((it, idx) => {
      const x = d.byId.get(it.exerciseId); if (!x) return '';
      const [gs, ge] = pd.groupOf(w.items, idx), grp = ge > gs ? ' grp' + (idx === gs ? ' g-first' : '') + (idx === ge ? ' g-last' : '') : '';
      const open = idx === openIdx, dn = doneCount(it), log = x.log || 'wr';
      const status = itemDone(it) ? '<span class="chk" aria-label="Done">✓</span>' : `<span class="muted small">${dn ? dn + ' of ' + it.sets.length + ' sets' : (it.target || it.sets.length + ' sets')}</span>`;
      let body = '';
      if (open) {
        const last = lastCache.get(it.exerciseId);
        const first = !last && dn === 0 && !it.sets.some(s => s.kg || s.reps || s.sec || s.min);
        body = `<div class="box-body">
          <div class="box-photo"><img src="./img/ex/${encodeURIComponent(x.id)}/0.jpg" alt="" width="96" height="96"><div>
            <div class="small muted">${it.insteadOf && d.byId.get(it.insteadOf) ? `Instead of <span${data.langAttr()}>${esc(d.byId.get(it.insteadOf).name)}</span><br>` : ''}${it.target ? 'Plan: ' + esc(it.target) + (it.rest && !(ge > gs && idx < ge) ? ' · rest ' + it.rest + ' s' : '') + '<br>' : ''}${last ? lastText(last, it, log, rirOn) : 'No history yet'}</div>
            <a class="small" href="#/ex/${encodeURIComponent(x.id)}">Guide ›</a> · ${videoLinkHTML(x)}</div></div>
          ${first ? `<p class="first">First time? Start light – stop with 3–4 reps still in the tank. <button class="link" data-what>What?</button></p><p class="first-what" hidden>"Reps in the tank" means how many more reps you could still do. If you could do 3–4 more with good form, the weight is right to start.</p>` : ''}
          ${ge > gs ? `<p class="small muted grp-line">${idx < ge ? 'Back to back: then ' + esc(lab[idx + 1]) + ', no rest' : 'Last of the group: rest' + (it.rest ? ' ' + it.rest + ' s' : '') + ' after it, then back to ' + esc(lab[gs])}</p>` : ''}
          ${pain.lineHTML(painOf(it.exerciseId), it.exerciseId)}
          ${log === 'wr' ? gear.headHTML(it) : ''}
          ${ws.wanted(w.items, idx, d.byId) ? wsHTML(it) : ''}
          <div class="sets">${it.sets.map((s, i) => rowHTML(it, x, s, i)).join('')}</div>
          ${log === 'time' ? holdBtnHTML(it) : ''}
          ${pain.buttonHTML(it)}
          <div class="box-actions"><button class="btn ghost" data-addset>Add set</button>${w.items.length > 1 || (x.alt || []).length ? swap.buttonHTML(it) : ''}</div><div class="box-danger"><button class="btn-text" data-rmset ${it.sets.length < 2 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete last set</button><button class="btn-text" data-rmex><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete exercise</button></div>
        </div>`;
      }
      return `<section class="box${open ? ' open' : ''}${itemDone(it) ? ' isdone' : ''}${grp}" data-idx="${idx}">
        <button class="box-head" data-open="${idx}" aria-expanded="${open}"><span class="num">${lab[idx]}</span><span class="nm"${data.langAttr()}>${esc(x.name)}</span>${status}</button>${body}${open ? '' : rirHTML(idx)}</section>`;
    }).join('');
  }
  // ---- countdown for a timed set (plank, yoga pose): the hold timer, set to the set's seconds; "per side" = two holds.
  // At zero the set is ticked (and its seconds filled in if empty), so the rest timer starts as usual.
  const fmtS = n => n >= 60 && n % 60 === 0 ? n / 60 + ' min' : n >= 60 ? Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0') : n + ' s';
  const twoSides = it => !!it.side || /\bper (side|leg|arm)\b/i.test(it.target || '') && !/\bsets? per side\b/i.test(it.target || '');
  const holdSecs = (it, si) => +it.sets[si].sec > 0 ? Math.round(+it.sets[si].sec) : (ht.secondsOf(String(it.target || '').replace(/^\d+\s*×\s*/, '')) || 30);
  function holdBtnHTML(it) {
    const si = it.sets.findIndex(z => !z.done); if (si < 0) return '';
    return `<button class="btn ghost full set-hold" type="button" data-sethold="${si}"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Timer for set ${si + 1} · ${fmtS(holdSecs(it, si))}${twoSides(it) ? ' per side' : ''}</button>`;
  }
  function openSetHold(it, si) {
    const x = d.byId.get(it.exerciseId), secs = holdSecs(it, si), two = twoSides(it), key = w.items.indexOf(it) + ':' + si;
    const step = /plank|bridge/i.test(it.exerciseId) ? 5 : 10;
    const holds = (two ? ['first side', 'other side'] : ['']).map((side, k) => ({ i: 'set:' + key + ':' + k, name: x.name + ' · set ' + (si + 1) + (side ? ' · ' + side : ''), secs, step, isDone: () => sides.has('set:' + key + ':' + k) || !!it.sets[si].done }));
    const sides = new Set();
    ht.open({ holds, start: 0, onChange: holdTick, onDone: async id => {
      sides.add(id);
      if (sides.size < holds.length || it.sets[si].done) return;
      if (!(+it.sets[si].sec > 0)) it.sets[si].sec = String(secs);
      await toggleTick(it, si);
    } });
  }
  // ---- one-hand logging: tick, step, swipe ----
  let swiped = false, stepPress = false;
  async function toggleTick(it, i) {
    const s = it.sets[i];
    s.done = !s.done; s.doneAt = s.done ? Date.now() : null; if (!s.done) delete s.rir;
    rirAsk = rirOn && s.done && rir.fits(d.byId.get(it.exerciseId)) ? w.items.indexOf(it) + ':' + i : '';
    // in a group (superset): go straight to the next exercise of the group; rest only after the group's last one
    const idx = w.items.indexOf(it), [gs, ge] = pd.groupOf(w.items, idx);
    let go = -1, rested = true;
    if (s.done && ge > gs) {
      for (let k = 1; k <= ge - gs; k++) { const j = gs + (idx - gs + k) % (ge - gs + 1); if (!itemDone(w.items[j])) { go = j; break; } }
      if (go > idx) rested = false;   // the next exercise of this round: no rest yet
    }
    if (s.done) { w.lastSetAt = Date.now(); rest.unlock(); if (rested) rest.start((ge > gs ? w.items[ge].rest : it.rest) || undefined); try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} }
    await save();
    if (s.done && go >= 0) openIdx = go;
    else if (s.done && itemDone(it)) { const next = w.items.findIndex(x => !itemDone(x)); openIdx = next; }
    paint();
  }
  const fmt = n => String(Math.round(n * 100) / 100);
  async function stepField(it, f, i, dir) {
    const x = d.byId.get(it.exerciseId), step = f === 'kg' ? stepFor(it, x) : f === 'sec' ? 5 : 1;
    // weight works on the number shown (plates only for a barbell)
    const val = z => parseFloat(String(f === 'kg' ? gear.shown(it, z.kg) : z[f]).replace(',', '.'));
    const cur = val(it.sets[i]);
    const prev = i > 0 ? val(it.sets[i - 1]) : NaN;
    const base = isNaN(cur) ? (isNaN(prev) ? 0 : prev) : cur;
    const next = fmt(Math.max(0, base + dir * step));
    it.sets[i][f] = f === 'kg' ? gear.stored(it, next) : next;
    await save(); paint();
  }
  const stepFor = (it, x) => steps[x.id] || U.stepDefault(it.equip);
  function stepSheet(it) {
    const x = d.byId.get(it.exerciseId), cur = stepFor(it, x), wrap = document.createElement('div');
    wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Weight step">
      <div class="sheet-head"><h2>Weight step</h2></div><p class="muted small">How much + and − change the weight for ${esc(x.name)}.</p>
      <div class="chips wrap">${U.stepList().map(n => `<button class="chip${n === cur ? ' on' : ''}" type="button" data-n="${n}" style="min-height:48px">${n} ${U.unit()}</button>`).join('')}</div></section>`;
    document.body.appendChild(wrap);
    wrap.querySelector('.scrim').onclick = () => wrap.remove();
    wrap.querySelectorAll('[data-n]').forEach(b => b.onclick = async () => { steps[x.id] = +b.dataset.n; await db.setSetting(U.stepsKey(), steps); wrap.remove(); });
  }
  // the ... menu on a set: the same things as the tick button and the left swipe
  function setMenu(it, i) {
    const s = it.sets[i], wrap = document.createElement('div');
    wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Set ${i + 1}">
      <div class="sheet-head"><h2>Set ${i + 1}</h2></div>
      <button class="row" type="button" data-a="done"><span><b>${s.done ? 'Mark as not done' : 'Mark as done'}</b></span></button>
      ${rirOn && s.done && rir.fits(d.byId.get(it.exerciseId)) ? `<p class="label">Reps in the tank</p>${rir.chipsHTML(s, '')}` : ''}
      <button class="row" type="button" data-a="del" ${it.sets.length < 2 ? 'disabled' : ''}><span><b>Delete set</b><small>${it.sets.length < 2 ? 'A workout needs at least one set' : 'You can undo this'}</small></span></button></section>`;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.querySelector('.scrim').onclick = close;
    wrap.querySelectorAll('[data-rir]').forEach(b => b.onclick = async () => { rir.tap(s, +b.dataset.rir); await save(); close(); paint(); });
    wrap.querySelector('[data-a=done]').onclick = () => { close(); toggleTick(it, i); };
    wrap.querySelector('[data-a=del]').onclick = async () => {
      close(); if (it.sets.length < 2) return;
      const ii = w.items.indexOf(it), [gone] = it.sets.splice(i, 1); rirAsk = '';
      await save(); undo.show('Set deleted', () => undoSet(w.id, ii, i, gone)); paint();
    };
  }
  // long-press on + or − (weight only) changes the step for this exercise
  let lpTimer = 0;
  $('#boxes').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-step][data-f="kg"]'); if (!b) return;
    clearTimeout(lpTimer); lpTimer = setTimeout(() => { stepPress = true; document.addEventListener('pointerup', () => setTimeout(() => { stepPress = false; }, 60), { once: true, capture: true }); stepSheet(itemOf(b)); }, 550);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('#boxes').addEventListener(ev, () => clearTimeout(lpTimer));
  $('#boxes').addEventListener('contextmenu', e => { if (e.target.closest('[data-step]')) e.preventDefault(); });
  // swipe a set row: right = done, left = delete (with Undo)
  let sw = null;
  $('#boxes').addEventListener('pointerdown', e => {
    const row = e.target.closest('.set'); if (!row || e.target.closest('.plates') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    sw = { row, x: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, on: false };
  });
  $('#boxes').addEventListener('pointermove', e => {
    if (!sw || e.pointerId !== sw.x) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; } if (Math.abs(dx) < 14) return; sw.on = true; try { sw.row.setPointerCapture(e.pointerId); } catch (er) {} clearTimeout(lpTimer); }
    sw.dx = dx; sw.row.style.transform = `translateX(${Math.max(-120, Math.min(120, dx))}px)`;
    sw.row.classList.toggle('sw-r', dx > 0); sw.row.classList.toggle('sw-l', dx < 0);
  });
  const endSwipe = async e => {
    if (!sw || e.pointerId !== sw.x) return;
    const { row, dx, on } = sw; sw = null;
    row.style.transform = ''; row.classList.remove('sw-r', 'sw-l');
    if (!on) return;
    swiped = true; setTimeout(() => { swiped = false; }, 400);
    const it = itemOf(row), i = +row.dataset.set;
    if (dx > 70 && !it.sets[i].done) return toggleTick(it, i);
    if (dx < -70 && it.sets.length > 1) {
      const ii = w.items.indexOf(it), [gone] = it.sets.splice(i, 1); rirAsk = '';
      await save(); undo.show('Set deleted', () => undoSet(w.id, ii, i, gone)); paint();
    }
  };
  $('#boxes').addEventListener('pointerup', endSwipe); $('#boxes').addEventListener('pointercancel', endSwipe);
  function ovHTML() {
    if (!w.overview || ordering) return '';
    const n = w.items.length, wuN = (w.warmup || []).length;
    const own = pd.hasShort(w.fullItems || w.items), nShort = own ? (w.fullItems || w.items).filter(it => it.short > 0).length : Math.max(3, Math.ceil(n / 2));
    const canShort = w.type === 'plan' && (w.fullItems || n > 3 || own);
    const tN = tb.visible(w).length;
    return `<div class="ov"><p class="muted">${wuN ? 'Warm-up + ' : ''}${n} exercise${n === 1 ? '' : 's'}${tN ? ' + ' + (tN === 1 ? 'a timer' : tN + ' timers') : ''}. Tap one to start with it, or Start to go in order.</p>
      <button class="btn full ov-go" type="button" id="ov-go"><svg viewBox="0 0 24 24" class="fill" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg>Start</button>
      ${canShort ? `<button class="h-link" type="button" id="ov-short">${w.fullItems ? 'Back to the full version' : (own ? 'Short version (' + nShort + ' exercises, fewer sets)' : 'Short version (first ' + nShort + ')')}</button>` : ''}
      ${swap.needsGym(w.items, d) ? '<button class="h-link" type="button" id="ov-home">No gym today?</button>' : ''}</div>`;
  }
  function paint() {
    $('#ov').innerHTML = ovHTML(); $('#boxes').innerHTML = boxesHTML(); $('#cardio').innerHTML = cardio.listHTML(w);
    const ov = !!w.overview && !ordering;
    $('#begin').hidden = !w.waiting || ov || ordering;
    $('#order').hidden = w.items.length < 2; $('#order').textContent = ordering ? 'Done' : 'Change order';
    $('#add').hidden = ordering; $('#finish').hidden = ov || ordering; $('#notnow').hidden = !ov; $('#wk-foot').hidden = ov || ordering;
    $('#cardio').hidden = ordering;
    rest.next(nextSaid());
    tick();
  }
  // for the spoken end of a rest: the open exercise and its next set, else the first one not done. English, like the voice.
  function nextSaid() {
    const it = w.items[openIdx] && !itemDone(w.items[openIdx]) ? w.items[openIdx] : w.items.find(z => !itemDone(z)), x = it && d.byId.get(it.exerciseId);
    return x ? (x.nameEn || x.name) + ', set ' + (it.sets.findIndex(s => !s.done) + 1) : '';
  }
  // leave the overview: with Start (clock on, first exercise open) or by opening one exercise
  async function leaveOverview(idx, clock) {
    if (!w.overview) return;
    delete w.overview; if (clock) begin(w);
    openIdx = idx; wuOpen = false; await save();
  }
  $('#ov').addEventListener('click', async e => {
    if (e.target.closest('#ov-go')) { rest.unlock(); await leaveOverview(w.items.findIndex(it => !itemDone(it)), true); paint(); return; }
    if (e.target.closest('#ov-home')) return swap.openHome(w.items, d, swapHome);
    if (e.target.closest('#ov-short')) {
      if (w.fullItems) { w.items = w.fullItems; delete w.fullItems; delete w.tShort; }
      else { if (w.timers) w.tShort = true; w.fullItems = w.items; w.items = pd.shortItems(w.items, it => it.sets.length, (it, k) => ({ ...it, sets: it.sets.slice(0, k), ...(it.target ? { target: it.target.replace(/^\d+ ×/, k + ' ×') } : {}) })); }
      await save(); paint();
    }
  });
  $('#order').addEventListener('click', () => { ordering = !ordering; if (ordering) openIdx = -1; paint(); });
  $('#notnow').addEventListener('click', async () => { await closeForNew(w); location.hash = '#/today'; });
  cardio.wire($('#cardio'), w, save, () => paint());
  paint();

  // the running hold timer's time on its button (without redrawing the page)
  function holdTick() {
    view.querySelectorAll('.wu-timer').forEach(b => { const on = ht.runningIndex() === +b.dataset.hold; b.classList.toggle('run', on); b.querySelector('span').textContent = on ? ht.leftText() : b.dataset.t; });
  }
  const itemOf = el => w.items[+el.closest('.box').dataset.idx];

  $('#boxes').addEventListener('click', async e => {
    const t = e.target;
    const rb = t.closest('[data-rir]');
    if (rb) { const [a, b] = rb.dataset.rk.split(':').map(Number); rir.tap(w.items[a].sets[b], +rb.dataset.rir); await save(); return paint(); }
    if (t.closest('[data-wuopen]')) { wuOpen = !wuOpen; if (wuOpen) { openIdx = -1; tOpen = -1; } return paint(); }   // one box open at a time
    const to = t.closest('[data-topen]');
    if (to) { const i = +to.dataset.topen; if (w.overview) await leaveOverview(-1, false); tOpen = tOpen === i ? -1 : i; if (tOpen >= 0) { openIdx = -1; wuOpen = false; } return paint(); }
    const ts = t.closest('[data-tstart]');
    if (ts) { if (w.overview) await leaveOverview(-1, false); begin(w); await save(); return tb.start(w, +ts.dataset.tstart); }
    const hb = t.closest('[data-hold]');
    if (hb) {   // timer for a hold; in a plank block the timer steps through the block's holds
      const i = +hb.dataset.hold, g = wu.groups(w.warmup).find(x => x.idx.includes(i));
      const holds = g.idx.map(j => ({ i: j, name: wu.nameOf(w.warmup[j], d), secs: ht.secondsOf(w.warmup[j].amount), cue: w.warmup[j].cue || '', step: wu.PLANKS.has(w.warmup[j].ex) ? 5 : 10, isDone: () => !!w.warmup[j].done })).filter(h => h.secs);
      const k = Math.max(0, holds.findIndex(h => h.i === i));
      if (holds.length) ht.open({ holds, start: k, onDone: async j => { w.warmup[j].done = true; await save(); paint(); }, onChange: holdTick });
      return;
    }
    const wst = t.closest('[data-wus]');
    if (wst) { const it = itemOf(wst), i = +wst.dataset.wus; it.wu = it.wu || []; it.wu[i] = !it.wu[i]; await save(); return paint(); }   // a tick only: not a set, no rest timer
    const wt = t.closest('[data-wu]');
    if (wt) { const x = w.warmup[+wt.dataset.wu]; x.done = !x.done; await save(); return paint(); }   // a tick only: no set, no rest timer
    const mv = t.closest('[data-mv]');
    if (mv) {
      const i = +mv.closest('.ord-row').dataset.idx, j = i + +mv.dataset.mv;
      if (j < 0 || j >= w.items.length) return;
      [w.items[i], w.items[j]] = [w.items[j], w.items[i]]; rirAsk = '';
      if (w.fullItems) delete w.fullItems;   // the short version can't be undone after a move
      delete w.overview;   // a change of order counts as starting: the workout is kept
      await save(); paint();
      view.querySelector(`.ord-row[data-idx="${j}"] [data-mv="${mv.dataset.mv}"]`)?.focus();
      return;
    }
    const op = t.closest('[data-open]');
    if (op) { const i = +op.dataset.open; if (w.overview) { await leaveOverview(i, false); return paint(); } openIdx = openIdx === i ? -1 : i; if (openIdx >= 0) { wuOpen = false; tOpen = -1; } return paint(); }
    if (t.closest('[data-pl]') || t.closest('[data-gear]')) { const it = itemOf(t); return gear.openSheet(it, d.byId.get(it.exerciseId), async () => { plateCfg = await plates.load(); await save(); paint(); }); }
    if (t.closest('[data-what]')) { $('#boxes .first-what').hidden = false; return; }
    if (swiped) { swiped = false; return; }
    const mo = t.closest('[data-more]');
    if (mo) return setMenu(itemOf(mo), +mo.dataset.more);
    if (t.closest('[data-pain]')) { const it = itemOf(t); return pain.openSheet(it, d.byId.get(it.exerciseId).name, async () => { await save(); paint(); }); }
    if (stepPress) { stepPress = false; return; }
    const sh = t.closest('[data-sethold]');
    if (sh) return openSetHold(itemOf(sh), +sh.dataset.sethold);
    const tk = t.closest('[data-tick]');
    if (tk) return toggleTick(itemOf(tk), +tk.dataset.tick);
    const sb = t.closest('[data-step]');
    if (sb) return stepField(itemOf(sb), sb.dataset.f, +sb.dataset.i, +sb.dataset.step);
    if (t.closest('[data-addset]')) {
      const it = itemOf(t), prev = it.sets[it.sets.length - 1];
      it.sets.push(prev ? { kg: prev.kg ?? '', reps: prev.reps ?? '', sec: prev.sec ?? '', min: prev.min ?? '', done: false } : { kg: '', reps: '', sec: '', min: '', done: false });
      await save(); return paint();
    }
    if (t.closest('[data-rmset]')) {
      const it = itemOf(t), ii = w.items.indexOf(it);
      if (it.sets.length > 1) { const si = it.sets.length - 1, [gone] = it.sets.splice(si, 1); await save(); undo.show('Set deleted', () => undoSet(w.id, ii, si, gone)); }
      return paint();
    }
    const bs = t.closest('[data-busy]');
    if (bs) return busy(+bs.closest('.box').dataset.idx);
    const rm = t.closest('[data-rmex]');
    if (rm) {
      const idx = +rm.closest('.box').dataset.idx, [gone] = w.items.splice(idx, 1); rirAsk = '';
      openIdx = w.items.findIndex(x => !itemDone(x)); await save(); undo.show('Exercise deleted', () => undoItem(w.id, idx, gone)); return paint();
    }
  });
  // ---- machine is busy: do it later, or something similar, today only (js/ui/swap.js) ----
  // Undo puts the whole list back as it was; not once another set was ticked, so a tick is never lost
  const ticks = items => items.reduce((n, z) => n + doneCount(z), 0);
  const undoList = (before, full, tShort) => async () => {
    const cur = await db.get('workouts', w.id); if (!cur) return;
    if (ticks(cur.items) !== ticks(before)) return undo.notice('You already ticked a set, so this stays');
    cur.items = before; if (full) cur.fullItems = full; else delete cur.fullItems;   // short or full version, as it was
    if (tShort) cur.tShort = true; else delete cur.tShort;
    await db.put('workouts', cur);
  };
  async function changeList(what, change) {
    const before = JSON.parse(JSON.stringify(w.items)), full = w.fullItems && JSON.parse(JSON.stringify(w.fullItems)), tShort = w.tShort;
    rirAsk = ''; await change(); await gear.resolveAll(w.items, d.byId);
    await save(); paint(); undo.show(what, undoList(before, full, tShort));
  }
  // no gym today: the moves the person ticked, one by one (also in the full version behind a short one)
  const swapHome = pick => changeList(pick.size === 1 ? 'Swapped for today' : pick.size + ' exercises swapped for today', async () => {
    const full = w.fullItems, spots = [...pick].sort((a, b) => b[0] - a[0]);
    for (const [i, y] of spots) {
      const it = w.items[i], from = d.byId.get(it.exerciseId), last = await lastSets(y.id, w.id), k = full ? full.findIndex(z => z.exerciseId === it.exerciseId) : -1;
      lastCache.set(y.id, last);
      if (k >= 0) full[k] = swap.swapped(full[k], from, y, last && last.sets);
      swap.replaceAt(w.items, i, from, y, last && last.sets);
    }
    if (full) await gear.resolveAll(full, d.byId);
  });
  function busy(idx) {
    swap.openBusy(w.items, idx, d, {
      onMove: () => changeList('Moved to the end', async () => { swap.toEnd(w.items, idx); openIdx = w.items.findIndex(z => !itemDone(z)); }),
      onSwap: y => changeList('Swapped for today', async () => {
        const last = await lastSets(y.id, w.id); lastCache.set(y.id, last);
        openIdx = swap.replaceAt(w.items, idx, d.byId.get(w.items[idx].exerciseId), y, last && last.sets);
      }),
    });
  }
  // typing saves too (so a half-filled set is never lost)
  $('#boxes').addEventListener('input', e => {
    const el = e.target.closest('.in'); if (!el) return;
    const it = itemOf(el), s = it.sets[+el.dataset.i]; el.classList.toggle('lng', el.value.length > 3);
    s[el.dataset.f] = el.dataset.f === 'kg' ? gear.stored(it, el.value) : el.value.replace(',', '.');
    if (el.dataset.f === 'kg') { const wb = el.closest('.box').querySelector('[data-wus-box]'); if (wb) wb.outerHTML = wsHTML(it); }
    if (el.dataset.f === 'kg') { const pl = el.closest('.set').querySelector('.plates'); if (pl) pl.textContent = gear.totalLine(it, s.kg, plateCfg); }
    clearTimeout(render._t); render._t = setTimeout(save, 400);
  });
  addEventListener('pagehide', save, { once: true });

  $('#add').addEventListener('click', () => openPicker(d, async x => {
    const { item, last } = await freshItem(x, w.id);
    lastCache.set(x.id, last);
    w.items.push(item);
    await gear.resolveAll(w.items, d.byId);
    if (w.overview) await leaveOverview(-1, false);   // adding an exercise counts as starting: it is kept
    openIdx = w.items.length - 1; wuOpen = false;
    await save(); paint();
    setTimeout(() => $('#boxes .box.open')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }));

  $('#begin').addEventListener('click', async () => { begin(w); await save(); paint(); });
  $('#finish').addEventListener('click', () => finishScreen(view, w, save, d));
}

/* ---------- circuit day: one move at a time (js/screens/circuit.js) ---------- */
async function renderCircuit(view, w, d) {
  if (await gear.resolveAll(w.items, d.byId)) await db.put('workouts', w);
  const save = () => dropped.has(w.id) ? Promise.resolve() : db.put('workouts', w).catch(e => console.warn('save failed', e));
  const tick = () => { const t = view.querySelector('#wk-time'); if (t) t.textContent = elapsed(w); if (stopped(w)) releaseWake(); };
  timer = setInterval(tick, 1000); keepAwake();
  guided.render(view, w, d, { save, tick, begin: () => begin(w), finish: () => { guided.leave(); return finishScreen(view, w, save, d); },
    notNow: async () => { await closeForNew(w); location.hash = '#/today'; } });
}

/* ---------- finish ---------- */
async function finishScreen(view, w, save, d) {
  clearInterval(timer);
  const calHTML = await cardio.cardHTML(w);
  const s = summary(w);
  const skipped = w.items.filter(it => doneCount(it) === 0).map(it => d.byId.get(it.exerciseId)?.name).filter(Boolean);
  const dur = w.waiting ? '' : fmtTime(Math.min(MAX_MS, (w.lastSetAt || Date.now()) - w.startedAt));
  let feel = w.feel || '';
  view.innerHTML = `<h1>${s.sets ? 'Nice work' : 'Finish workout'}</h1>
    <div class="card"><div class="stats">${dur ? `<div><b>${dur}</b><span class="muted small">time</span></div>` : ''}<div><b>${s.sets}</b><span class="muted small">sets</span></div><div><b>${s.exercises}</b><span class="muted small">exercises done</span></div></div>
      ${skipped.length ? `<p class="muted small">Not started: ${skipped.map(esc).join(', ')}</p>` : ''}
      ${w.circuit && s.sets ? `<ul class="cg-lines">${w.items.map(it => cir.line(it, d.byId.get(it.exerciseId)?.name || it.exerciseId)).filter(Boolean).map(l => `<li${data.langAttr()}>${esc(l)}</li>`).join('')}</ul>` : ''}
      ${s.sets ? '' : '<p class="muted">No sets were ticked. You can still save, or discard this workout.</p>'}</div>
    <div id="fin-cal">${calHTML}</div>
    <div id="fin-cardio">${cardio.listHTML(w)}</div>
    <p class="muted small">How did it feel? (optional)</p>
    <div class="chips" id="feel">${['Easy', 'Good', 'Hard'].map(f => `<button class="chip${feel === f ? ' on' : ''}" data-f="${f}">${f}</button>`).join('')}</div>
    ${w.planId || !s.sets ? '' : '<button class="row fin-keep" type="button" id="keep"></button>'}
    <button class="btn full" id="save">Save workout</button>
    <button class="btn ghost full" id="back">Back to workout</button>
    <button class="btn-text" id="discard"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Discard workout</button>`;
  view.querySelector('#feel').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; feel = feel === b.dataset.f ? '' : b.dataset.f; view.querySelectorAll('#feel .chip').forEach(c => c.classList.toggle('on', c.dataset.f === feel)); });
  const redraw = async () => { view.querySelector('#fin-cal').innerHTML = await cardio.cardHTML(w); view.querySelector('#fin-cardio').innerHTML = cardio.listHTML(w); cardio.wireKg(view.querySelector('#fin-cal'), redraw); };
  cardio.wireCard(view.querySelector('#fin-cal'), w, save, redraw);
  cardio.wire(view.querySelector('#fin-cardio'), w, save, redraw);
  // a workout put together on the spot can be kept under My workouts. It is made when you save, so it has the final list.
  const kb = view.querySelector('#keep');
  if (kb) {
    const paint = () => { kb.innerHTML = w.keepAs ? `<span><b>Keeping it as “${esc(w.keepAs)}”</b><small>Tap to undo</small></span><i class="on" aria-hidden="true">✓</i>` : '<span><b>Keep this workout</b><small>Give it a name and do it again any day</small></span><i aria-hidden="true">›</i>'; };
    paint();
    kb.onclick = () => {
      if (w.keepAs) { delete w.keepAs; save(); paint(); return; }
      askName({ title: 'Keep this workout', text: 'You find it under My workouts.', placeholder: 'e.g. Shoulders and arms', onOk: n => { w.keepAs = n; save(); paint(); } });
    };
  }
  view.querySelector('#back').onclick = () => {
    if (w.circuit) { const n = cir.steps(w).length; if ((w.circuit.at || 0) >= n) w.circuit.at = n - 1; save(); }   // back to the last step
    render(view);
  };
  scrollTo(0, 0);
  view.querySelector('#save').onclick = async () => {
    w.feel = feel;
    const kg = await cardio.bodyKg(); if (kg) w.bodyKg = +kg;  // kept with the workout, so History shows the same estimate later
    const kept = !!w.keepAs;
    await finishAt(w, w.lastSetAt || Date.now());
    sessionStorageFlash(kept ? 'Saved, and kept in My workouts' : 'Workout saved');
    location.hash = '#/today';
  };
  view.querySelector('#discard').onclick = async () => {
    const snap = JSON.parse(JSON.stringify(w));
    await db.remove('workouts', w.id); await db.setSetting(ACTIVE, null); rest.cancel(); releaseWake(); location.hash = '#/today';
    undo.show('Workout discarded', async () => { await db.put('workouts', snap); await db.setSetting(ACTIVE, snap.id); });
  };
}
let flash = '';
function sessionStorageFlash(t) { flash = t; }
export function takeFlash() { const f = flash; flash = ''; return f; }

/* ---------- exercise picker ---------- */
export function openPicker(d, onPick, opts = {}) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
    <section class="sheet picker" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="${esc(opts.title || 'Add exercise')}">
      <div class="sheet-head"><h2>${esc(opts.title || 'Add exercise')}</h2><button class="btn ghost" id="pk-close">Close</button></div>
      <input class="search" id="pk-q" type="search" placeholder="Search, e.g. chest, squat, butt" autocomplete="off">
      ${opts.own ? '<button class="btn ghost full" id="pk-own" type="button">' + esc(opts.ownLabel || 'Not in the list? Type your own') + '</button>' : ''}
      <ul class="exlist pk-list" id="pk-list"></ul></section>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  const q = wrap.querySelector('#pk-q'), list = wrap.querySelector('#pk-list');
  const paint = () => {
    const r = data.search(d, { q: q.value }).list.slice(0, 40);
    list.innerHTML = r.map(x => `<li><button class="exrow pick" data-id="${esc(x.id)}"><img src="./img/ex/${encodeURIComponent(x.id)}/0.jpg" alt="" loading="lazy" width="64" height="64"><span class="t"${data.langAttr()}><b>${esc(x.name)}</b>${data.enName(x)}<small>${esc(data.mainLine(x))}</small></span></button></li>`).join('') || '<li class="empty muted">Nothing found.</li>';
  };
  q.addEventListener('input', paint); paint();
  wrap.querySelector('.scrim').onclick = close; wrap.querySelector('#pk-close').onclick = close;
  if (opts.own) wrap.querySelector('#pk-own').onclick = () => { close(); opts.own(); };
  list.addEventListener('click', e => { const b = e.target.closest('.pick'); if (!b) return; close(); onPick(d.byId.get(b.dataset.id)); });
  setTimeout(() => q.focus(), 50);
}

/* ---------- Free workout picker: tick several moves, then start ---------- */
// onDone(list of exercises in the order they were ticked); an empty list = start empty.
// opts: title, note, goLabel(n) for the button, emptyLabel + onEmpty(ticked) for the link under it (used by the plan editor)
export function openMultiPicker(d, onDone, opts = {}) {
  const picked = [];   // exercise ids, in tick order
  let group = '', shown = 40;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
    <section class="sheet picker mpick" style="z-index:41;padding-bottom:0" role="dialog" aria-modal="true" aria-label="${esc(opts.title || 'Pick your moves')}">
      <div class="sheet-head"><h2>${esc(opts.title || 'Pick your moves')}</h2><button class="btn ghost" id="pk-close">Close</button></div>
      ${opts.note ? `<p class="muted small">${esc(opts.note)}</p>` : ''}
      <input class="search" id="pk-q" type="search" placeholder="Search, e.g. chest, squat, butt" autocomplete="off">
      <div class="chips" id="pk-chips"></div>
      <ul class="exlist pk-list" id="pk-list"></ul>
      <div class="mp-foot"><button class="btn full" id="pk-go" type="button"></button><button class="h-link mp-empty" id="pk-empty" type="button">${esc(opts.emptyLabel || 'Start empty, add moves later')}</button></div></section>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  const $ = s => wrap.querySelector(s);
  const q = $('#pk-q'), list = $('#pk-list');
  const chip = (g, label) => `<button class="chip${group === g ? ' on' : ''}" type="button" data-g="${g}" aria-pressed="${group === g}">${esc(label)}</button>`;
  const paintChips = () => { $('#pk-chips').innerHTML = chip('', 'All') + Object.entries(data.GROUPS).map(([g, l]) => chip(g, l)).join(''); };
  const paintFoot = () => {
    const n = picked.length, b = $('#pk-go');
    b.disabled = !n; b.textContent = n ? (opts.goLabel ? opts.goLabel(n) : `Start with ${n} move${n === 1 ? '' : 's'}`) : 'Tick the moves you want';
  };
  const paint = () => {
    const all = data.search(d, { q: q.value, group: group || null }).list;
    list.innerHTML = all.slice(0, shown).map(x => {
      const on = picked.includes(x.id);
      return `<li><button class="exrow pick mp-row${on ? ' on' : ''}" type="button" data-id="${esc(x.id)}" aria-pressed="${on}"><img src="./img/ex/${encodeURIComponent(x.id)}/0.jpg" alt="" loading="lazy" width="64" height="64"><span class="t"${data.langAttr()}><b>${esc(x.name)}</b>${data.enName(x)}<small>${esc(data.mainLine(x))}</small></span><i class="mp-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></i></button></li>`;
    }).join('') + (all.length > shown ? '<li><button class="btn ghost full" id="pk-more" type="button">Show more</button></li>' : '')
      || '<li class="empty muted">Nothing found. Try another word, or tap All.</li>';
  };
  q.addEventListener('input', () => { shown = 40; paint(); });
  $('#pk-chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; group = b.dataset.g; shown = 40; paintChips(); paint(); });
  list.addEventListener('click', e => {
    if (e.target.closest('#pk-more')) { shown += 40; paint(); return; }
    const b = e.target.closest('.pick'); if (!b) return;
    const id = b.dataset.id, i = picked.indexOf(id);
    if (i < 0) picked.push(id); else picked.splice(i, 1);
    b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', String(i < 0));
    paintFoot();
  });
  $('.scrim').onclick = close; $('#pk-close').onclick = close;
  $('#pk-go').onclick = () => { close(); onDone(picked.map(id => d.byId.get(id)).filter(Boolean)); };
  // opts.onEmpty: the link under the button does something else (the plan editor: add your own exercise, keeping the ticked ones)
  $('#pk-empty').onclick = () => { close(); if (opts.onEmpty) opts.onEmpty(picked.map(id => d.byId.get(id)).filter(Boolean)); else onDone([]); };
  paintChips(); paint(); paintFoot();
}

/* ---------- screen stays on ---------- */
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) {}
}
function releaseWake() { try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && timer) keepAwake(); });
export function leave() { clearInterval(timer); timer = null; releaseWake(); ht.stop(); guided.leave(); }
