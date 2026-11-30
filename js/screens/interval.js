// Interval timers: Tabata, EMOM, AMRAP, For time.
// Everything runs on real times (start time + pause time), so it stays right after a phone lock or reload.
// Work = black full screen, Rest = white full screen (the phase is visible without colour too: the word is big).
import * as db from '../db.js';
import * as rest from '../ui/rest.js';

const RUN = 'intervalRun';
const PREP = 5; // "get ready" seconds before the first round

export const TYPES = {
  tabata: { name: 'Tabata', blurb: 'Work and rest rounds, like 8 × 20 s on / 10 s off.', fields: [
    { k: 'rounds', l: 'Rounds', min: 1, max: 50, step: 1, d: 8 },
    { k: 'work', l: 'Work', min: 5, max: 300, step: 5, d: 20, u: 's' },
    { k: 'rest', l: 'Rest', min: 0, max: 300, step: 5, d: 10, u: 's' },
    { k: 'sets', l: 'Sets', min: 1, max: 20, step: 1, d: 1 },
    { k: 'setRest', l: 'Rest between sets', min: 0, max: 600, step: 15, d: 60, u: 's', show: c => c.sets > 1 },
  ] },
  emom: { name: 'EMOM', blurb: 'Every minute on the minute: start a new round at the top of each minute.', fields: [
    { k: 'every', l: 'Every', min: 1, max: 10, step: 1, d: 1, u: 'min' },
    { k: 'rounds', l: 'Rounds', min: 1, max: 60, step: 1, d: 10 },
  ] },
  amrap: { name: 'AMRAP', blurb: 'As many rounds as possible in the time. Tap to count your rounds.', fields: [
    { k: 'minutes', l: 'Minutes', min: 1, max: 90, step: 1, d: 10, u: 'min' },
  ] },
  fortime: { name: 'For time', blurb: 'The clock counts up. Tap Finish when you are done.', fields: [
    { k: 'cap', l: 'Time cap', min: 0, max: 90, step: 1, d: 0, u: 'min', zero: 'None' },
  ] },
};

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = sec => { const s = Math.max(0, Math.ceil(sec - 1e-9)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const isIOS = rest.isIOS;

let viewEl = null, st = null, iv = null, wake = null;
let P = [], starts = [], total = 0, lastIdx = null, lastKey = '', endArm = 0, setup = null;

/* ---------- plan of phases ---------- */
function phases(type, c) {
  const L = [{ kind: 'prep', dur: PREP, label: 'Get ready' }];
  if (type === 'tabata') {
    for (let s = 1; s <= c.sets; s++) for (let r = 1; r <= c.rounds; r++) {
      L.push({ kind: 'work', dur: c.work, label: 'Work', r, s });
      if (r < c.rounds && c.rest > 0) L.push({ kind: 'rest', dur: c.rest, label: 'Rest', r, s });
      if (r === c.rounds && s < c.sets && c.setRest > 0) L.push({ kind: 'rest', dur: c.setRest, label: 'Rest between sets', r, s, brk: true });
    }
  } else if (type === 'emom') {
    for (let r = 1; r <= c.rounds; r++) L.push({ kind: 'work', dur: c.every * 60, label: 'Go', r });
  } else if (type === 'amrap') L.push({ kind: 'work', dur: c.minutes * 60, label: 'AMRAP' });
  else L.push({ kind: 'work', dur: c.cap ? c.cap * 60 : null, label: 'For time' });
  return L;
}
function layout() {
  P = phases(st.type, st.cfg); starts = []; let t = 0;
  for (const p of P) { starts.push(t); t += p.dur == null ? Infinity : p.dur; }
  total = t;
}
const workTotal = (type, c) => { const L = phases(type, c); return L.some(p => p.dur == null) ? null : L.reduce((n, p) => n + (p.kind === 'prep' ? 0 : p.dur), 0); };
const elapsed = () => ((st.pausedAt || Date.now()) - st.t0 - st.pauseAcc) / 1000;
const persist = () => db.setSetting(RUN, st).catch(() => {});

/* ---------- voice ---------- */
function say(t) {
  if (!st || !st.speech || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(t)); } catch (e) {}
}
function cueText(p) {
  const c = st.cfg;
  if (p.kind === 'rest') return p.brk ? 'Rest. Next set ' + (p.s + 1) : 'Rest';
  if (st.type === 'tabata') return p.r === c.rounds && p.s === c.sets ? 'Last round' : (p.r === 1 && p.s === 1 ? 'Go' : 'Work');
  if (st.type === 'emom') return p.r === c.rounds ? 'Last round' : p.r === 1 ? 'Go' : 'Round ' + p.r;
  return 'Go';
}

/* ---------- screen wake ---------- */
async function getWake() { try { if ('wakeLock' in navigator && !wake) wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
function releaseWake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
const onVisible = () => { if (document.visibilityState === 'visible') { tick(); if (st && !st.pausedAt) getWake(); } };

/* ---------- entry points ---------- */
export async function render(view, type) {
  viewEl = view; leaveTimers();
  const run = await db.getSetting(RUN, null);
  if (run && TYPES[run.type]) { st = run; begin(); return; }
  const pend = await db.getSetting('intervalPending', null);
  if (pend && TYPES[pend.type]) { await db.setSetting('intervalPending', null); setup = { type: pend.type, cfg: clean(pend.type, pend.cfg), speech: pend.speech !== false }; await start(); return; }
  if (type === 'saved') return drawSaved();
  if (!TYPES[type]) { location.hash = '#/today'; return; }
  await drawSetup(type);
}
export function leave() { leaveTimers(); viewEl = null; }
function leaveTimers() { clearInterval(iv); iv = null; releaseWake(); document.removeEventListener('visibilitychange', onVisible); }
export const getRun = () => db.getSetting(RUN, null);

/* ---------- saved setups ---------- */
const SAVED = 'savedTimers';
const clean = (type, c = {}) => { const o = {}; TYPES[type].fields.forEach(f => { o[f.k] = Number.isFinite(c[f.k]) ? Math.min(f.max, Math.max(f.min, c[f.k])) : f.d; }); return o; };
function summary(type, c) {
  if (type === 'tabata') return c.rounds + ' × ' + c.work + ' s work / ' + c.rest + ' s rest' + (c.sets > 1 ? ', ' + c.sets + ' sets' : '');
  if (type === 'emom') return c.rounds + ' × every ' + c.every + ' min';
  if (type === 'amrap') return c.minutes + ' min';
  return c.cap ? 'cap ' + c.cap + ' min' : 'no cap';
}
async function drawSaved() {
  const list = ((await db.getSetting(SAVED, [])) || []).filter(x => x && TYPES[x.type]);
  viewEl.innerHTML = `<div id="iset"><a href="#/today" class="back">‹ Back</a><h1>Saved timers</h1>
    ${list.length ? list.map(x => `<div class="card saved-t"><div><b>${esc(x.name)}</b><span class="muted small">${esc(TYPES[x.type].name)} · ${esc(summary(x.type, clean(x.type, x.cfg)))}</span></div>
      <button class="btn" data-go="${esc(x.id)}">Start</button><button class="linkbtn danger" data-del="${esc(x.id)}">Delete</button></div>`).join('')
      : '<p class="muted">Nothing saved yet. Open Tabata, AMRAP, EMOM or For time, set it up, and tap <b>Save this setup</b>.</p>'}</div>`;
  let arm = '';
  viewEl.querySelectorAll('[data-go]').forEach(b => b.onclick = async () => {
    const x = list.find(y => y.id === b.dataset.go); if (!x) return;
    rest.unlock();
    await db.setSetting('intervalPending', { type: x.type, cfg: clean(x.type, x.cfg), speech: await db.getSetting('timerSpeech', true) });
    location.hash = '#/interval/' + x.type;
  });
  viewEl.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (arm !== b.dataset.del) { arm = b.dataset.del; b.textContent = 'Tap again to delete'; return; }
    await db.setSetting(SAVED, list.filter(y => y.id !== b.dataset.del)); drawSaved();
  });
}

/* ---------- setup ---------- */
async function drawSetup(type) {
  const T = TYPES[type];
  const saved = await db.getSetting('intervalCfg-' + type, {});
  const speech = await db.getSetting('timerSpeech', true);
  const cfg = {}; T.fields.forEach(f => { cfg[f.k] = Number.isFinite(saved[f.k]) ? Math.min(f.max, Math.max(f.min, saved[f.k])) : f.d; });
  setup = { type, cfg, speech, name: '' };
  paintSetup();
}
function paintSetup() {
  const { type, cfg, speech } = setup, T = TYPES[type];
  const val = f => { const v = cfg[f.k]; return v === 0 && f.zero ? f.zero : v + (f.u ? ' ' + f.u : ''); };
  const wt = workTotal(type, cfg);
  viewEl.innerHTML = `<div id="iset"><a href="#/today" class="back">‹ Back</a><h1>${esc(T.name)}</h1><p class="muted">${esc(T.blurb)}</p>
    ${T.fields.filter(f => !f.show || f.show(cfg)).map(f => `<div class="stp"><span>${esc(f.l)}</span>
      <button class="stp-b" data-k="${f.k}" data-d="-1" aria-label="Less ${esc(f.l)}">−</button><b>${esc(val(f))}</b><button class="stp-b" data-k="${f.k}" data-d="1" aria-label="More ${esc(f.l)}">+</button></div>`).join('')}
    <p class="itotal">${wt == null ? (cfg.cap ? 'Stops at ' + cfg.cap + ' min' : 'No time limit') : 'Total ' + mmss(wt)}</p>
    <label class="voice"><input type="checkbox" id="voice" ${speech ? 'checked' : ''}> <span>Voice: says "Go", "Rest" and "10 seconds"</span></label>
    <button class="btn full big" id="istart">Start</button>
    <div class="save-row"><input class="search" id="sv-name" maxlength="40" placeholder="Name this setup" aria-label="Name this setup" value="${esc(setup.name || '')}"><button class="btn ghost" id="sv-go">Save this setup</button></div>
    <p class="muted small" id="sv-msg"></p><p class="center"><a class="small" href="#/interval/saved">Saved timers</a></p></div>`;
  viewEl.querySelectorAll('.stp-b').forEach(b => b.onclick = () => {
    const f = T.fields.find(x => x.k === b.dataset.k);
    cfg[f.k] = Math.min(f.max, Math.max(f.min, cfg[f.k] + f.step * +b.dataset.d));
    paintSetup();
  });
  viewEl.querySelector('#voice').onchange = e => { setup.speech = e.target.checked; db.setSetting('timerSpeech', setup.speech); };
  viewEl.querySelector('#istart').onclick = () => start();
  const nm = viewEl.querySelector('#sv-name');
  nm.oninput = () => { setup.name = nm.value; };
  viewEl.querySelector('#sv-go').onclick = async () => {
    const name = nm.value.trim() || (T.name + ' · ' + summary(type, cfg));
    const list = (await db.getSetting(SAVED, [])) || [];
    list.push({ id: db.uid(), name, type, cfg: { ...cfg }, createdAt: Date.now() });
    await db.setSetting(SAVED, list); setup.name = '';
    viewEl.querySelector('#sv-msg').textContent = 'Saved as "' + name + '". Find it under Saved on the + sheet.'; nm.value = '';
  };
}
async function start() {
  const { type, cfg, speech } = setup;
  await db.setSetting('intervalCfg-' + type, cfg);
  st = { id: db.uid(), type, cfg: { ...cfg }, speech, t0: Date.now(), pauseAcc: 0, pausedAt: null, count: 0 };
  persist(); rest.unlock(); say('Get ready'); begin();
}

/* ---------- running ---------- */
function begin() {
  layout(); lastIdx = null; lastKey = ''; endArm = 0;
  drawRun();
  clearInterval(iv); iv = setInterval(tick, 100);
  document.addEventListener('visibilitychange', onVisible);
  if (!st.pausedAt) getWake();
  tick();
}
function drawRun() {
  const T = TYPES[st.type];
  viewEl.innerHTML = `<div class="irun prep" id="irun">
    <div class="i-top"><span id="i-label"></span><span id="i-sub"></span></div>
    <div class="i-time" id="i-time"></div>
    <div class="i-next" id="i-next"></div>
    ${st.type === 'amrap' ? '<div class="i-count"><button class="i-btn" id="i-minus" aria-label="One round less">−</button><div><b id="i-rounds">0</b><span>rounds</span></div><button class="i-btn pri" id="i-plus">+1 round</button></div>' : ''}
    ${st.type === 'fortime' ? '<button class="i-btn pri i-finish" id="i-finish">Finish</button>' : ''}
    <div class="i-bar"><button class="i-btn" id="i-pause">Pause</button><button class="i-btn" id="i-end">End</button></div>
    <div class="i-foot" id="i-total"></div>${isIOS ? '<div class="i-foot">Keep this screen open for beeps</div>' : ''}</div>`;
  const $ = s => viewEl.querySelector(s);
  $('#i-pause').onclick = () => {
    rest.unlock();
    if (st.pausedAt) { st.pauseAcc += Date.now() - st.pausedAt; st.pausedAt = null; getWake(); }
    else { st.pausedAt = Date.now(); releaseWake(); }
    persist(); tick();
  };
  $('#i-end').onclick = () => {
    if (Date.now() < endArm) return finish(false);
    endArm = Date.now() + 3000; $('#i-end').textContent = 'Tap again to end'; setTimeout(() => { const b = viewEl && viewEl.querySelector('#i-end'); if (b && Date.now() >= endArm) b.textContent = 'End'; }, 3100);
  };
  const plus = $('#i-plus'); if (plus) { plus.onclick = () => { st.count++; persist(); tick(); }; $('#i-minus').onclick = () => { st.count = Math.max(0, st.count - 1); persist(); tick(); }; }
  const fin = $('#i-finish'); if (fin) fin.onclick = () => finish(true);
}
function tick() {
  if (!viewEl || !st) return;
  const el = viewEl.querySelector('#irun'); if (!el) return;
  const e = elapsed();
  if (total !== Infinity && e >= total) return finish(true, e - total);
  let idx = 0; while (idx + 1 < P.length && e >= starts[idx + 1]) idx++;
  const ph = P[idx], within = e - starts[idx], left = ph.dur == null ? null : ph.dur - within;
  if (idx !== lastIdx) {
    if (lastIdx !== null && !st.pausedAt && within < 2) { rest.phase(); say(cueText(ph)); }
    else if (lastIdx === null && ph.kind !== 'prep' && !st.pausedAt && within < 2) say(cueText(ph));
    lastIdx = idx;
  }
  if (left != null && !st.pausedAt) {
    const n = Math.ceil(left - 1e-9);
    if (n >= 1 && n <= 3 && ph.dur > 3) { const k = idx + ':' + n; if (k !== lastKey) { lastKey = k; rest.blip(); } }
    if (n === 10 && ph.dur >= 30) { const k = idx + ':10'; if (k !== lastKey) { lastKey = k; say('10 seconds'); } }
  }
  // paint
  const c = st.cfg;
  el.className = 'irun ' + ph.kind;
  const q = s => el.querySelector(s);
  q('#i-label').textContent = st.pausedAt ? 'Paused' : ph.kind === 'prep' ? 'Get ready' : ph.kind === 'rest' ? (ph.brk ? 'Rest between sets' : 'Rest') : (st.type === 'tabata' ? 'Work' : TYPES[st.type].name);
  q('#i-sub').textContent = ph.kind === 'prep' ? '' : st.type === 'tabata' ? 'Round ' + ph.r + ' of ' + c.rounds + (c.sets > 1 ? ' · Set ' + ph.s + ' of ' + c.sets : '') : st.type === 'emom' ? 'Round ' + ph.r + ' of ' + c.rounds : st.type === 'fortime' && c.cap ? 'Cap ' + mmss(c.cap * 60) : '';
  q('#i-time').textContent = ph.dur == null || (st.type === 'fortime' && ph.kind !== 'prep') ? mmss(Math.floor(within)) : mmss(left);
  const nx = P[idx + 1];
  q('#i-next').textContent = nx ? 'Next: ' + (nx.kind === 'rest' ? 'Rest ' + mmss(nx.dur) : nx.kind === 'work' && st.type === 'tabata' ? 'Work ' + mmss(nx.dur) : nx.kind === 'work' && st.type === 'emom' ? 'Round ' + nx.r : TYPES[st.type].name) : (ph.kind === 'prep' ? '' : 'Last one');
  const rr = q('#i-rounds'); if (rr) rr.textContent = st.count;
  const pb = q('#i-pause'); if (pb) pb.textContent = st.pausedAt ? 'Resume' : 'Pause';
  const tt = q('#i-total'); if (tt) tt.textContent = total === Infinity ? '' : 'Time left ' + mmss(total - e);
}

/* ---------- finish ---------- */
async function finish(completed, late = 0) {
  clearInterval(iv); iv = null; releaseWake(); document.removeEventListener('visibilitychange', onVisible);
  const run = st, T = TYPES[run.type], c = run.cfg;
  const e = Math.min(elapsed(), total);
  const secs = Math.max(0, Math.round(e - PREP));
  st = null; endArm = 0;
  await db.setSetting(RUN, null).catch(() => {});
  if (completed && late < 5) { rest.signal(); if (run.speech && 'speechSynthesis' in window) { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance('Done')); } catch (x) {} } }
  const desc = run.type === 'tabata' ? c.rounds + ' × ' + c.work + '/' + c.rest + (c.sets > 1 ? ' × ' + c.sets + ' sets' : '')
    : run.type === 'emom' ? c.rounds + ' × ' + c.every + ' min' : run.type === 'amrap' ? c.minutes + ' min' : (c.cap ? 'cap ' + c.cap + ' min' : '');
  const name = T.name + (desc ? ' · ' + desc : '');
  if (secs >= 5 && viewEl) {
    const now = Date.now();
    await db.put('workouts', { id: run.id, type: 'timer', name, startedAt: run.t0, finishedAt: now, lastSetAt: null, items: [],
      timer: { kind: run.type, cfg: c, seconds: secs, rounds: run.type === 'amrap' ? run.count : null, completed: !!completed } }).catch(() => {});
  }
  if (!viewEl) return;
  viewEl.innerHTML = `<div id="idone"><h1>${completed ? 'Done' : 'Stopped'}</h1><div class="card"><b>${esc(name)}</b>
    <p class="muted">Time ${mmss(secs)}${run.type === 'amrap' ? ' · ' + run.count + ' round' + (run.count === 1 ? '' : 's') : ''}</p></div>
    <button class="btn full" id="again">Do it again</button><a class="btn ghost full" href="#/today">Back to Today</a></div>`;
  viewEl.querySelector('#again').onclick = () => drawSetup(run.type);
}
