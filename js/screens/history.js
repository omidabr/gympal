// History: finished workouts and timers, newest first. Tap one to look at it or fix it. "+ Log past workout" adds one by hand.
import { date } from '../persian.js';
import * as data from '../data.js';
import * as db from '../db.js';
import * as workout from './workout.js';
import * as undo from '../ui/undo.js';
import { askName } from '../ui/amount.js';
import * as weekly from '../ui/weekly.js';
import * as monthcal from '../ui/monthcal.js';
import * as pain from '../ui/pain.js';
import * as cardio from '../ui/cardio.js';
import * as cal from '../calories.js';
import * as today from './today.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const when = ts => date(new Date(ts), { weekday: 'short', day: 'numeric', month: 'short' });
import { mins, hasTime } from '../duration.js';
import * as pd from '../plans-data.js';
import * as tb from '../ui/tblock.js';
import * as cir from '../circuit.js';
import * as rir from '../ui/rir.js';
import * as body from '../body.js';
import * as cycle from '../cycle.js';
import * as U from '../units.js';
const dateVal = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const setsDone = w => (w.items || []).reduce((n, it) => n + it.sets.filter(s => s.done && !s.warmup).length, 0);

export async function render(view, id) {
  if (id) return detail(view, id);
  const [d, every] = await Promise.all([data.load(), db.getAll('workouts')]);
  const all = every.filter(w => w.finishedAt).sort((a, b) => b.startedAt - a.startedAt);
  const myKg = await cardio.bodyKg();
  const kcal = w => { const e = cal.estimate(w, w.bodyKg || myKg); return e ? ' · ~' + e.kcal + ' kcal' : ''; };
  // private pages, only for people who turned them on in Settings
  const [bodyOn, cycleOn] = await Promise.all([body.isOn(), cycle.isOn()]);
  const own = [bodyOn ? ['body', 'My body'] : null, cycleOn ? ['cycle', 'Cycle notes'] : null].filter(Boolean);
  let month = '';
  const rows = all.map((w, n) => {
    const m = date(new Date(w.startedAt), { month: 'long', year: 'numeric' });
    const head = m !== month ? `${n ? '</div>' : ''}<h2 class="label">${esc(m)}</h2><div class="list">` : ''; month = m;
    const info = w.type === 'timer' ? `${Math.round((w.timer?.seconds || 0) / 60) || '<1'} min timer${w.timer?.rounds != null ? ' · ' + w.timer.rounds + ' rounds' : ''}`
      : `${hasTime(w) ? mins(w) + ' min · ' : ''}${setsDone(w)} sets${kcal(w)}`;
    return head + `<a class="hrow" href="#/history/${esc(w.id)}" data-hold="workout" data-id="${esc(w.id)}"><div><b>${esc(w.name)}${(w.items || []).some(i => i.pain) ? '<i class="pdot" role="img" aria-label="Felt pain noted"></i>' : ''}</b><span class="muted small">${esc(when(w.startedAt))} · ${info}</span></div><i class="chev" aria-hidden="true">›</i></a>`;
  }).join('') + (all.length ? '</div>' : '');
  view.innerHTML = `<p><a href="#/today" class="back" data-back>‹ Back</a></p><h1>History</h1><div id="wk-card"></div><div id="mc"></div>${own.length ? `<div class="list">${own.map(([h, t]) => `<a class="hm-row" href="#/${h}"><span><b>${t}</b></span><span class="go" aria-hidden="true">›</span></a>`).join('')}</div>` : ''}<button class="btn ghost full" id="log-past">Log a past workout</button>
    ${rows || '<div class="empty"><p class="muted">Finished workouts will show up here.</p></div>'}`;
  weekly.mount(view.querySelector('#wk-card'), all, d);
  if (all.length) monthcal.mount(view.querySelector('#mc'), all);
  view.querySelector('#log-past').onclick = async () => {
    const now = Date.now();
    const w = { id: db.uid(), type: 'free', name: 'Workout', startedAt: now - 3600e3, finishedAt: now, lastSetAt: now, items: [] };
    await db.put('workouts', w); location.hash = '#/history/' + w.id;
  };
}

async function detail(view, id) {
  const [d, w] = await Promise.all([data.load(), db.get('workouts', id)]);
  if (!w || !w.finishedAt) { view.innerHTML = '<a href="#/history" class="back">‹ History</a><h1>Not found</h1><p class="muted">This workout may have been deleted.</p>'; return; }
  const save = () => db.put('workouts', w);
  const isTimer = w.type === 'timer';
  const openLines = new Set();   // a circuit: one line per move, tap it to fix its numbers

  function setRow(it, x, s, i) {
    const log = x.log || 'wr';
    const inp = (f, label, mode, ph) => `<input class="in" inputmode="${mode}" aria-label="${label} for set ${i + 1}" data-f="${f}" data-i="${i}" placeholder="${ph}" value="${esc(f === 'kg' ? U.show(s.kg) : s[f] ?? '')}">`;
    return `<div class="set${s.done ? ' done' : ''}"><span class="n">${s.warmup ? 'W' : it.sets.slice(0, i).filter(t => !t.warmup).length + 1}</span>${log === 'wr' ? inp('kg', 'Weight in ' + U.word(), 'decimal', U.unit()) : log === 'assist' ? inp('kg', 'Help in ' + U.word(), 'decimal', 'Help ' + U.unit()) : ''}${log === 'min' ? inp('min', 'Minutes', 'decimal', 'min') : log === 'time' ? inp('sec', 'Seconds', 'numeric', 'sec') : inp('reps', 'Reps', 'numeric', 'reps')}
      <button class="tickbtn${s.done ? ' on' : ''}" data-tick="${i}" aria-label="${s.done ? 'Counted: set ' : 'Not counted: set '}${i + 1}" aria-pressed="${!!s.done}"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></button>${rir.text(s) ? `<small class="muted rir-t">${rir.text(s)}</small>` : ''}</div>`;
  }
  function draw() {
    const t = w.timer;
    view.innerHTML = `<div id="hd"><a href="#/history" class="back">‹ History</a>
      <input class="search pe-name" id="h-name" value="${esc(w.name)}" aria-label="Workout name" maxlength="60">
      <div class="hmeta"><label>Date <input class="search" type="date" id="h-date" value="${dateVal(w.startedAt)}" max="${dateVal(Date.now())}"></label>
        <label>Minutes <input class="search" id="h-min" inputmode="numeric" value="${hasTime(w) ? mins(w) : ''}" placeholder="–" aria-label="Minutes"></label></div>
      ${isTimer && !(w.timer && w.timer.kind) ? '' : '<button class="btn ghost full" id="h-again" type="button">Do it again</button>'}${isTimer || w.planId || !w.items.length ? '' : '<button class="btn ghost full" id="h-keep" type="button">Keep in My workouts</button>'}
      ${isTimer ? `<div class="card"><b>${esc(w.name)}</b><p class="muted">Time ${Math.floor((t?.seconds || 0) / 60)}:${String((t?.seconds || 0) % 60).padStart(2, '0')}${t?.rounds != null ? ' · ' + t.rounds + ' rounds' : ''}${t && !t.completed ? ' · stopped early' : ''}</p></div>` : `
      ${w.items.map((it, idx) => { const x = d.byId.get(it.exerciseId); if (!x) return '';
        const isC = !!w.circuit, tag = isC ? 'details' : 'section';
        return `<${tag} class="card hx${isC ? ' hx-line' : ''}" data-idx="${idx}"${isC && openLines.has(idx) ? ' open' : ''}>${isC ? `<summary${data.langAttr()}>${esc(cir.line(it, x.name) || x.name + ' · not done')}</summary>` : `<div class="hx-head"><a href="#/ex/${encodeURIComponent(x.id)}"><b>${esc(x.name)}</b></a></div>`}${it.pain ? `<p class="pain-line small muted">${pain.ICON}<span>Felt pain: ${esc(it.pain.area)}${it.pain.note ? ' (' + esc(it.pain.note) + ')' : ''}</span></p>` : ''}
          <div class="sets">${it.sets.map((s, i) => setRow(it, x, s, i)).join('')}</div>
          <div class="box-actions"><button class="btn ghost" data-addset>Add set</button></div><div class="box-danger"><button class="btn-text" data-rmset ${it.sets.length < 2 ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete last set</button><button class="btn-text" data-rmex><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete exercise</button></div></${tag}>`; }).join('')}
      ${w.items.length ? '' : '<p class="muted">No exercises yet.</p>'}
      ${(w.timers || []).filter(t => t.result).map(t => `<div class="card"><b>${esc(t.name || 'Timer')}</b><p class="muted">${esc(pd.timerLine(t))} · ${esc(tb.resultText(t))}</p></div>`).join('')}
      <button class="btn ghost full" id="h-add">Add exercise</button>
      <p class="muted small">How did it feel?</p><div class="chips" id="h-feel">${['Easy', 'Good', 'Hard'].map(f => `<button class="chip${w.feel === f ? ' on' : ''}" data-f="${f}">${f}</button>`).join('')}</div>
      <div id="h-cal"></div><div id="h-cardio">${cardio.listHTML(w)}</div>`}
      <button class="btn-text pe-del" id="h-del"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete this workout</button></div>`;
    wire();
  }
  function wire() {
    const $ = s => view.querySelector(s);
    if ($('#h-again')) $('#h-again').onclick = () => today.repeat(w);
    if ($('#h-keep')) $('#h-keep').onclick = () => askName({ title: 'Keep this workout', text: 'You find it under My workouts.', placeholder: 'e.g. Shoulders and arms',
      onOk: async n => { await pd.keep(w, n, d); await save(); draw(); undo.notice('Kept in My workouts'); } });
    $('#h-name').oninput = e => { w.name = e.target.value.trim() || 'Workout'; save(); };
    $('#h-date').onchange = e => {
      if (!e.target.value) return;
      const old = new Date(w.startedAt), [y, m, dd] = e.target.value.split('-').map(Number);
      const len = w.finishedAt - w.startedAt;
      const nd = new Date(y, m - 1, dd, old.getHours(), old.getMinutes());
      w.startedAt = nd.getTime(); w.finishedAt = w.startedAt + len; if (w.lastSetAt) w.lastSetAt = w.finishedAt; save();
    };
    $('#h-min').oninput = e => { const v = Math.max(1, Math.min(600, parseInt(e.target.value, 10) || 0)); if (!v) return; delete w.noTimer; w.finishedAt = w.startedAt + v * 60000; if (w.lastSetAt) w.lastSetAt = w.finishedAt; save(); };
    $('#h-del').onclick = async () => {
      const snap = JSON.parse(JSON.stringify(w));
      await db.remove('workouts', w.id); location.hash = '#/history';
      undo.show('Workout deleted', () => db.put('workouts', snap));
    };
    if (isTimer) return;
    view.querySelectorAll('.hx').forEach(box => {
      const it = w.items[+box.dataset.idx];
      if (w.circuit) box.addEventListener('toggle', () => { if (box.open) openLines.add(+box.dataset.idx); else { openLines.delete(+box.dataset.idx); } });
      box.addEventListener('input', e => { const f = e.target.dataset.f; if (!f) return; it.sets[+e.target.dataset.i][f] = f === 'kg' ? U.toKg(e.target.value) : e.target.value; save(); const s = box.querySelector('summary'); if (s) { const x = d.byId.get(it.exerciseId); s.textContent = cir.line(it, x.name) || x.name + ' · not done'; } });
      box.addEventListener('click', async e => {
        const tk = e.target.closest('[data-tick]');
        if (tk) { const s = it.sets[+tk.dataset.tick]; s.done = !s.done; await save(); return draw(); }
        if (e.target.closest('[data-addset]')) { const p = it.sets[it.sets.length - 1] || {}; it.sets.push({ kg: p.kg ?? '', reps: p.reps ?? '', sec: p.sec ?? '', min: p.min ?? '', done: true }); await save(); return draw(); }
        if (e.target.closest('[data-rmset]')) {
          if (it.sets.length > 1) { const ii = w.items.indexOf(it), si = it.sets.length - 1, [gone] = it.sets.splice(si, 1); await save(); undo.show('Set deleted', () => workout.undoSet(w.id, ii, si, gone)); }
          return draw();
        }
        if (e.target.closest('[data-rmex]')) { const idx = +box.dataset.idx, [gone] = w.items.splice(idx, 1); openLines.clear(); await save(); undo.show('Exercise deleted', () => workout.undoItem(w.id, idx, gone)); return draw(); }
      });
    });
    $('#h-add').onclick = () => workout.openPicker(d, async x => {
      w.items.push({ exerciseId: x.id, sets: [1, 2, 3].map(() => ({ kg: '', reps: '', sec: '', min: '', done: true })) });
      await save(); draw();
    });
    const calBox = $('#h-cal');
    const fillCal = async () => { calBox.innerHTML = await cardio.cardHTML(w); cardio.wireKg(calBox, fillCal, keepKg); };
    // a weight typed here is also kept with this workout
    const keepKg = async () => { const kg = await cardio.bodyKg(); if (kg && !w.bodyKg) { w.bodyKg = +kg; await save(); } };
    cardio.wireCard(calBox, w, save, fillCal); fillCal();
    cardio.wire($('#h-cardio'), w, save, () => draw());
    $('#h-feel').onclick = async e => { const b = e.target.closest('.chip'); if (!b) return; w.feel = w.feel === b.dataset.f ? '' : b.dataset.f; await save(); draw(); };
  }
  draw();
}
