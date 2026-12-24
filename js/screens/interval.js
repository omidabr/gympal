// Interval timers: Tabata, EMOM, AMRAP, For time.
// Everything runs on real times (start time + pause time), so it stays right after a phone lock or reload.
// Work = black full screen, Rest = white full screen (the phase is visible without colour too: the word is big).
import * as db from '../db.js';
import * as rest from '../ui/rest.js';
import * as data from '../data.js';
import * as workout from './workout.js';
import * as undo from '../ui/undo.js';
import * as tb from '../ui/tblock.js';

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
  mix: { name: 'Mix', blurb: 'Several timers in a row, with a rest between.', fields: [] },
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
  if (type === 'mix') {
    const bl = c.blocks || [];
    bl.forEach((b, bi) => {
      if (bi > 0 && c.rest > 0) L.push({ kind: 'rest', dur: c.rest, label: 'Rest', bb: true, ty: 'mix', bi, bn: bl.length });
      phases(b.type, b.cfg).slice(1).forEach(p => L.push({ ...p, ty: b.type, cfg: b.cfg, bi, bn: bl.length }));
    });
    return L;
  }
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
// t = English words, m = a move name (said in the exercise language when the phone has that voice, else in English)
function say(t, m) {
  if (!st || !st.speech || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const l = data.lang(), own = l !== 'en' && m && (data.moveName(m) !== m || st.trMoves);   // a translated move: say it in that language
    const voice = own ? speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith(l)) : null;
    const u = new SpeechSynthesisUtterance(voice || st.trMoves ? t : t + (m ? (t ? '. ' : '') + m : '')); u.lang = 'en'; if (u.text) speechSynthesis.speak(u);
    if (voice) { const v = new SpeechSynthesisUtterance(data.moveName(m)); v.voice = voice; v.lang = voice.lang; speechSynthesis.speak(v); }
  } catch (e) {}
}
const mvName = m => (m ? data.moveName(m) : m);
// a stretching routine names its rounds by exercise id, so each one has its picture and its name in the chosen language
let byId = new Map();
const partOf = (ph, c) => (ph && ph.r && c && c.ids && c.ids[ph.r - 1] || '').split(':');
const idName = ([id, side], en) => { const x = byId.get(id); return x ? (en ? x.nameEn || x.name : '\u2068' + x.name + '\u2069') + (side ? ', ' + side + ' side' : '') : ''; };
function cueText(p) {
  const c = p.cfg || st.cfg, ty = p.ty || st.type;
  if (c.ids) return [p.kind === 'rest' ? 'Change position. Next: ' + idName(partOf({ r: p.r + 1 }, c), true) : p.r === 1 ? idName(partOf(p, c), true) : 'Go'];
  if (p.kind === 'rest') return [p.bb ? 'Rest. Next block' : p.brk ? 'Rest. Next set ' + (p.s + 1) : 'Rest'];
  if (ty === 'tabata') { const m = moveAt(p, c); return p.r === c.rounds && p.s === c.sets ? ['Last round', m] : m ? [p.r === 1 && p.s === 1 ? 'Go' : '', m] : [p.r === 1 && p.s === 1 ? 'Go' : 'Work']; }
  if (ty === 'emom') { const m = moveAt(p, c); return [p.r === c.rounds ? 'Last round' : p.r === 1 ? 'Go' : 'Round ' + p.r, m]; }
  return ['Go'];
}

/* ---------- screen wake ---------- */
async function getWake() { try { if ('wakeLock' in navigator && !wake) wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
function releaseWake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }
const onVisible = () => { if (document.visibilityState === 'visible') { tick(); if (st && !st.pausedAt) getWake(); } };

/* ---------- entry points ---------- */
export async function render(view, type) {
  viewEl = view; leaveTimers();
  const d = await data.load().catch(() => null); if (d) byId = d.byId;   // move names in the exercise language
  const run = await db.getSetting(RUN, null);
  if (run && TYPES[run.type]) { st = run; begin(); return; }
  const pend = await db.getSetting('intervalPending', null);
  if (pend && TYPES[pend.type]) { await db.setSetting('intervalPending', null); setup = { type: pend.type, cfg: clean(pend.type, pend.cfg), speech: pend.speech !== false, ...(pend.title ? { title: String(pend.title) } : {}), ...(pend.from ? { from: pend.from, blockName: String(pend.name || ''), trMoves: !!pend.trMoves } : {}) }; await start(); return; }
  if (type === 'saved') return drawSaved();
  if (type === 'mix') return drawMix();
  if (!TYPES[type]) { location.hash = '#/today'; return; }
  await drawSetup(type);
}
export function leave() { leaveTimers(); viewEl = null; }
function leaveTimers() { clearInterval(iv); iv = null; releaseWake(); document.removeEventListener('visibilitychange', onVisible); }
export const getRun = () => db.getSetting(RUN, null);

/* ---------- saved setups ---------- */
const SAVED = 'savedTimers';
const MIXTYPES = ['tabata', 'emom', 'amrap'];
const clean = (type, c = {}) => {
  if (type === 'mix') {
    const bl = (Array.isArray(c.blocks) ? c.blocks : []).filter(b => b && MIXTYPES.includes(b.type)).slice(0, 12).map(b => ({ type: b.type, cfg: clean(b.type, b.cfg) }));
    return { blocks: bl, rest: Number.isFinite(c.rest) ? Math.min(300, Math.max(0, c.rest)) : 30 };
  }
  const o = {}; TYPES[type].fields.forEach(f => { o[f.k] = Number.isFinite(c[f.k]) ? Math.min(f.max, Math.max(f.min, c[f.k])) : f.d; });
  { o.moves = (Array.isArray(c.moves) ? c.moves : []).map(s => String(s).trim().slice(0, 40)).filter(Boolean).slice(0, 12); o.note = String(c.note || '').slice(0, 200); }
  if (Array.isArray(c.ids)) o.ids = c.ids.map(String).slice(0, 30);   // a stretching routine: exercise ids, one per round, "<id>:first" and "<id>:other" for the two sides
  return o;
};
// which move is on in a Tabata work phase (round by round, in order, repeating)
const LISTY = ['amrap', 'fortime'];
const moveAt = (ph, c) => ph && ph.kind === 'work' && c && c.moves && c.moves.length ? c.moves[(((ph.s || 1) - 1) * c.rounds + (ph.r || 1) - 1) % c.moves.length] : '';
function summary(type, c) {
  if (type === 'mix') return c.blocks.map(b => TYPES[b.type].name).join(' + ') + ' · ' + mmss(workTotal('mix', c));
  if (type === 'tabata') return c.rounds + ' × ' + c.work + ' s work / ' + c.rest + ' s rest' + (c.sets > 1 ? ', ' + c.sets + ' sets' : '');
  if (type === 'emom') return c.rounds + ' × every ' + c.every + ' min';
  if (type === 'amrap') return c.minutes + ' min';
  return c.cap ? 'cap ' + c.cap + ' min' : 'no cap';
}
// Ready-made timers shown on the Saved screen and as an example in Tabata. Not deletable; "Edit" opens a copy in the setup.
export const SUGGESTED = [
  { id: 'sg-tabata-8', name: 'Tabata · 8 bodyweight moves', type: 'tabata', cfg: {
    rounds: 8, work: 20, rest: 10, sets: 8, setRest: 90,
    moves: ['Burpee', 'Push-up', 'Crunch', 'Squat', 'Mountain climbers', 'Jumping jack', 'Lunge', 'Plank'],
    note: 'Warm up for 5 to 10 minutes first. Drink water. Keep good form.' } },
];
async function drawSaved() {
  const list = ((await db.getSetting(SAVED, [])) || []).filter(x => x && TYPES[x.type]);
  viewEl.innerHTML = `<div id="iset"><a href="#/today" class="back" data-back>‹ Back</a><h1>Saved timers</h1>
    <h2 class="label">Suggested</h2>
    ${SUGGESTED.map(x => `<div class="card saved-t"><div><b>${esc(x.name)}</b><span class="muted small">${esc(TYPES[x.type].name)} · ${esc(summary(x.type, clean(x.type, x.cfg)))}</span></div>
      <button class="btn" data-sgo="${x.id}">Start</button><button class="btn-text" data-sged="${x.id}">Edit a copy</button></div>`).join('')}
    <h2 class="label">My timers</h2>
    ${list.length ? list.map(x => `<div class="card saved-t"><div><b>${esc(x.name)}</b><span class="muted small">${esc(TYPES[x.type].name)} · ${esc(summary(x.type, clean(x.type, x.cfg)))}</span></div>
      <button class="btn" data-go="${esc(x.id)}">Start</button><button class="linkbtn danger" data-del="${esc(x.id)}">Delete</button></div>`).join('')
      : '<p class="muted">Nothing of your own yet. Open Tabata, AMRAP, EMOM or For time, set it up, and tap <b>Save this setup</b>.</p>'}</div>`;
  viewEl.querySelectorAll('[data-sgo]').forEach(b => b.onclick = async () => {
    const x = SUGGESTED.find(y => y.id === b.dataset.sgo); if (!x) return;
    rest.unlock();
    await db.setSetting('intervalPending', { type: x.type, cfg: clean(x.type, x.cfg), speech: await db.getSetting('timerSpeech', true) });
    location.hash = '#/interval/' + x.type;
  });
  viewEl.querySelectorAll('[data-sged]').forEach(b => b.onclick = async () => {
    const x = SUGGESTED.find(y => y.id === b.dataset.sged); if (!x) return;
    await db.setSetting('intervalDraft', { type: x.type, cfg: x.cfg, name: x.name });
    location.hash = '#/interval/' + x.type;
  });
  let arm = '';
  viewEl.querySelectorAll('[data-go]').forEach(b => b.onclick = async () => {
    const x = list.find(y => y.id === b.dataset.go); if (!x) return;
    rest.unlock();
    await db.setSetting('intervalPending', { type: x.type, cfg: clean(x.type, x.cfg), speech: await db.getSetting('timerSpeech', true) });
    location.hash = '#/interval/' + x.type;
  });
  viewEl.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const at = list.findIndex(y => y.id === b.dataset.del), gone = list[at];
    await db.setSetting(SAVED, list.filter(y => y.id !== b.dataset.del)); drawSaved();
    undo.show('Timer deleted', async () => { const cur = (await db.getSetting(SAVED, [])) || []; cur.splice(at, 0, gone); await db.setSetting(SAVED, cur); });
  });
}

/* ---------- mix: several timers in a row ---------- */
async function drawMix() {
  const saved = await db.getSetting('intervalCfg-mix', null);
  const cfg = clean('mix', saved || {});
  if (!cfg.blocks.length) cfg.blocks = [{ type: 'tabata', cfg: clean('tabata') }, { type: 'amrap', cfg: clean('amrap') }];
  setup = { type: 'mix', cfg, speech: await db.getSetting('timerSpeech', true), name: '' };
  paintMix();
}
function paintMix(openIdx) {
  const { cfg, speech } = setup;
  const open = openIdx != null ? openIdx : (viewEl.querySelector('#iset details[open]') ? +viewEl.querySelector('#iset details[open]').dataset.bi : -1);
  const val = (f, v) => v === 0 && f.zero ? f.zero : v + (f.u ? ' ' + f.u : '');
  viewEl.innerHTML = `<div id="iset"><a href="#/today" class="back" data-back>‹ Back</a><h1>Mix</h1><p class="muted">Timers one after the other. Tap a block to change it.</p>
    ${cfg.blocks.map((b, bi) => { const T = TYPES[b.type]; return `<details class="sec mixb" data-bi="${bi}"${bi === open ? ' open' : ''}><summary>${bi + 1}. ${esc(T.name)} <span class="muted small">· ${esc(summary(b.type, b.cfg))}</span></summary><div>
      ${T.fields.filter(f => !f.show || f.show(b.cfg)).map(f => `<div class="stp"><span>${esc(f.l)}</span><button class="stp-b" data-bi="${bi}" data-k="${f.k}" data-d="-1" aria-label="Less ${esc(f.l)}">−</button><b>${esc(val(f, b.cfg[f.k]))}</b><button class="stp-b" data-bi="${bi}" data-k="${f.k}" data-d="1" aria-label="More ${esc(f.l)}">+</button></div>`).join('')}
      ${movesHTML(b.cfg, b.type, 'b' + bi)}
      <div class="box-actions"><button class="btn ghost" data-up="${bi}" ${bi === 0 ? 'disabled' : ''}>Move up</button><button class="btn ghost" data-down="${bi}" ${bi === cfg.blocks.length - 1 ? 'disabled' : ''}>Move down</button><button class="btn ghost" data-rm="${bi}" ${cfg.blocks.length < 2 ? 'disabled' : ''}>Remove</button></div></div></details>`; }).join('')}
    ${cfg.blocks.length < 12 ? `<div class="chips mix-add" aria-label="Add a timer"><span class="muted small">Add:</span>${MIXTYPES.map(k => `<button class="chip" data-add="${k}">+ ${esc(TYPES[k].name)}</button>`).join('')}</div>` : ''}
    <div class="stp"><span>Rest between</span><button class="stp-b" data-rest="-1" aria-label="Less rest">−</button><b>${cfg.rest} s</b><button class="stp-b" data-rest="1" aria-label="More rest">+</button></div>
    <p class="itotal">Total ${mmss(workTotal('mix', cfg))}</p>
    <label class="voice"><input type="checkbox" id="voice" ${speech ? 'checked' : ''}> <span>Voice: says "Go", "Rest" and "10 seconds"</span></label>
    <button class="btn full big" id="istart">Start</button>
    <div class="save-row"><input class="search" id="sv-name" maxlength="40" placeholder="Name this setup" aria-label="Name this setup" value="${esc(setup.name || '')}"><button class="btn ghost" id="sv-go">Save this setup</button></div>
    <p class="muted small" id="sv-msg"></p><p class="center"><a class="btn-text" href="#/interval/saved">Saved timers</a></p></div>`;
  const q = s => viewEl.querySelector(s), qa = s => viewEl.querySelectorAll(s);
  const keep = () => { const o = q('details[open]'); return o ? +o.dataset.bi : -1; };
  qa('.stp-b[data-k]').forEach(b => b.onclick = () => {
    const bi = +b.dataset.bi, blk = cfg.blocks[bi], f = TYPES[blk.type].fields.find(x => x.k === b.dataset.k);
    blk.cfg[f.k] = Math.min(f.max, Math.max(f.min, blk.cfg[f.k] + f.step * +b.dataset.d)); paintMix(bi);
  });
  qa('details.mixb').forEach(d => wireMoves(d, cfg.blocks[+d.dataset.bi].cfg, () => paintMix(+d.dataset.bi)));
  qa('[data-rest]').forEach(b => b.onclick = () => { cfg.rest = Math.min(300, Math.max(0, cfg.rest + 15 * +b.dataset.rest)); paintMix(keep()); });
  qa('[data-add]').forEach(b => b.onclick = () => { cfg.blocks.push({ type: b.dataset.add, cfg: clean(b.dataset.add) }); paintMix(cfg.blocks.length - 1); });
  qa('[data-rm]').forEach(b => b.onclick = () => { cfg.blocks.splice(+b.dataset.rm, 1); paintMix(-1); });
  qa('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [cfg.blocks[i - 1], cfg.blocks[i]] = [cfg.blocks[i], cfg.blocks[i - 1]]; paintMix(i - 1); });
  qa('[data-down]').forEach(b => b.onclick = () => { const i = +b.dataset.down; [cfg.blocks[i + 1], cfg.blocks[i]] = [cfg.blocks[i], cfg.blocks[i + 1]]; paintMix(i + 1); });
  q('#voice').onchange = e => { setup.speech = e.target.checked; db.setSetting('timerSpeech', setup.speech); };
  q('#istart').onclick = () => start();
  const nm = q('#sv-name'); nm.oninput = () => { setup.name = nm.value; };
  q('#sv-go').onclick = async () => {
    const name = nm.value.trim() || ('Mix · ' + summary('mix', cfg));
    const list = (await db.getSetting(SAVED, [])) || [];
    list.push({ id: db.uid(), name, type: 'mix', cfg: JSON.parse(JSON.stringify(cfg)), createdAt: Date.now() });
    await db.setSetting(SAVED, list); setup.name = ''; nm.value = '';
    q('#sv-msg').textContent = 'Saved as "' + name + '". Find it under Saved on the + sheet.';
  };
}

/* ---------- setup ---------- */
async function drawSetup(type) {
  const T = TYPES[type];
  const saved = await db.getSetting('intervalCfg-' + type, {});
  const speech = await db.getSetting('timerSpeech', true);
  let cfg = clean(type, saved), name = '';
  const draft = await db.getSetting('intervalDraft', null);       // "Edit a copy" of a suggested timer
  if (draft && draft.type === type) { cfg = clean(type, draft.cfg); name = String(draft.name || '').slice(0, 40); }
  if (draft) await db.setSetting('intervalDraft', null);
  setup = { type, cfg, speech, name };
  paintSetup();
}
function movesHTML(cfg, type, k) {
  const mv = cfg.moves || [], list = LISTY.includes(type);
  const help = list ? 'Your moves for each round, for example "10 squats". They show as a list on the timer.' : type === 'emom' ? 'One move per minute-round, in order. They repeat if there are fewer moves than rounds.' : 'One move per round, in order. They repeat if there are fewer moves than rounds.';
  return `<div class="moves" data-mvbox="${k}"><p class="label">Moves (optional)</p><p class="muted small">${help}</p>
    ${mv.map((m, i) => `<div class="mv-row"><span class="n">${i + 1}</span><input class="search" data-mv="${i}" maxlength="40" placeholder="Move name" aria-label="Move ${i + 1}" value="${esc(m)}"><button class="linkbtn" data-mvrm="${i}" aria-label="Remove move ${i + 1}">✕</button></div>`).join('')}
    <div class="chips">${mv.length < 12 ? '<button class="chip" data-mvadd>+ Add move</button><button class="chip" data-mvpick>Pick from list</button>' : ''}</div>
    <label class="note"><span class="muted small">Note (shown on the timer)</span><textarea rows="2" data-mvnote maxlength="200" placeholder="e.g. Keep your back flat">${esc(cfg.note || '')}</textarea></label></div>`;
}
function wireMoves(root, cfg, repaint) {
  const box = root.querySelector('.moves'); if (!box) return;
  cfg.moves = cfg.moves || [];
  box.querySelectorAll('[data-mv]').forEach(i => i.oninput = () => { cfg.moves[+i.dataset.mv] = i.value; });
  box.querySelectorAll('[data-mvrm]').forEach(b => b.onclick = () => { cfg.moves.splice(+b.dataset.mvrm, 1); repaint(); });
  const add = box.querySelector('[data-mvadd]'); if (add) add.onclick = () => { cfg.moves.push(''); repaint(); const l = [...viewEl.querySelectorAll('[data-mvbox="' + box.dataset.mvbox + '"] [data-mv]')].pop(); if (l) l.focus(); };
  const pick = box.querySelector('[data-mvpick]'); if (pick) pick.onclick = async () => { const d = await data.load(); workout.openPicker(d, x => { cfg.moves.push(x.name); repaint(); }); };
  box.querySelector('[data-mvnote]').oninput = e => { cfg.note = e.target.value; };
}
function paintSetup() {
  const { type, cfg, speech } = setup, T = TYPES[type];
  const val = f => { const v = cfg[f.k]; return v === 0 && f.zero ? f.zero : v + (f.u ? ' ' + f.u : ''); };
  const wt = workTotal(type, cfg);
  viewEl.innerHTML = `<div id="iset"><a href="#/today" class="back" data-back>‹ Back</a><h1>${esc(T.name)}</h1><p class="muted">${esc(T.blurb)}</p>
    ${T.fields.filter(f => !f.show || f.show(cfg)).map(f => `<div class="stp"><span>${esc(f.l)}</span>
      <button class="stp-b" data-k="${f.k}" data-d="-1" aria-label="Less ${esc(f.l)}">−</button><b>${esc(val(f))}</b><button class="stp-b" data-k="${f.k}" data-d="1" aria-label="More ${esc(f.l)}">+</button></div>`).join('')}
    ${movesHTML(cfg, type, 's')}
    ${type === 'tabata' ? '<button class="chip" id="ex-8" type="button">Use the 8-move example</button>' : ''}
    <p class="itotal">${wt == null ? (cfg.cap ? 'Stops at ' + cfg.cap + ' min' : 'No time limit') : 'Total ' + mmss(wt)}</p>
    <label class="voice"><input type="checkbox" id="voice" ${speech ? 'checked' : ''}> <span>Voice: says "Go", "Rest" and "10 seconds"</span></label>
    <button class="btn full big" id="istart">Start</button>
    <div class="save-row"><input class="search" id="sv-name" maxlength="40" placeholder="Name this setup" aria-label="Name this setup" value="${esc(setup.name || '')}"><button class="btn ghost" id="sv-go">Save this setup</button></div>
    <p class="muted small" id="sv-msg"></p><p class="center"><a class="btn-text" href="#/interval/saved">Saved timers</a></p></div>`;
  const ex8 = viewEl.querySelector('#ex-8');
  if (ex8) ex8.onclick = () => { setup.cfg = clean('tabata', SUGGESTED[0].cfg); setup.name = setup.name || SUGGESTED[0].name; paintSetup(); };
  viewEl.querySelectorAll('.stp-b').forEach(b => b.onclick = () => {
    const f = T.fields.find(x => x.k === b.dataset.k);
    cfg[f.k] = Math.min(f.max, Math.max(f.min, cfg[f.k] + f.step * +b.dataset.d));
    paintSetup();
  });
  viewEl.querySelector('#voice').onchange = e => { setup.speech = e.target.checked; db.setSetting('timerSpeech', setup.speech); };
  wireMoves(viewEl, cfg, paintSetup);
  viewEl.querySelector('#istart').onclick = () => start();
  const nm = viewEl.querySelector('#sv-name');
  nm.oninput = () => { setup.name = nm.value; };
  viewEl.querySelector('#sv-go').onclick = async () => {
    const name = nm.value.trim() || (T.name + ' · ' + summary(type, cfg));
    const list = (await db.getSetting(SAVED, [])) || [];
    list.push({ id: db.uid(), name, type, cfg: clean(type, cfg), createdAt: Date.now() });
    await db.setSetting(SAVED, list); setup.name = '';
    viewEl.querySelector('#sv-msg').textContent = 'Saved as "' + name + '". Find it under Saved on the + sheet.'; nm.value = '';
  };
}
async function start() {
  const { type, speech } = setup, cfg = clean(type, setup.cfg);
  if (!setup.from && !setup.title) await db.setSetting('intervalCfg-' + type, cfg);   // a workout's timer block or a stretching routine doesn't change your own setup
  st = { id: db.uid(), type, cfg: JSON.parse(JSON.stringify(cfg)), speech, t0: Date.now(), pauseAcc: 0, pausedAt: null, count: 0, ...(setup.title ? { title: setup.title } : {}),
    ...(setup.from ? { from: setup.from, blockName: setup.blockName, trMoves: setup.trMoves } : {}) };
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
    ${st.cfg.ids ? '<img class="i-pic" id="i-pic" alt="">' : ''}<div class="i-move" id="i-move"></div><ol class="i-list" id="i-list"></ol><div class="i-note" id="i-note"></div>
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
    if (lastIdx !== null && !st.pausedAt && within < 2) { rest.phase(); say(...cueText(ph)); }
    else if (lastIdx === null && ph.kind !== 'prep' && !st.pausedAt && within < 2) say(...cueText(ph));
    lastIdx = idx;
  }
  if (left != null && !st.pausedAt) {
    const n = Math.ceil(left - 1e-9);
    if (n >= 1 && n <= 3 && ph.dur > 3) { const k = idx + ':' + n; if (k !== lastKey) { lastKey = k; rest.blip(); } }
    if (n === 10 && ph.dur >= 30) { const k = idx + ':10'; if (k !== lastKey) { lastKey = k; say('10 seconds'); } }
  }
  // paint
  const c = ph.cfg || st.cfg, ty = ph.ty || st.type;
  const blk = st.type === 'mix' && ph.bi != null ? 'Block ' + (ph.bi + 1) + ' of ' + ph.bn + (ph.bb ? ' next' : '') + (ph.bb ? '' : ' · ') : '';
  el.className = 'irun ' + ph.kind;
  const q = s => el.querySelector(s);
  q('#i-label').textContent = st.pausedAt ? 'Paused' : ph.kind === 'prep' ? 'Get ready' : ph.kind === 'rest' ? (ph.bb ? 'Rest between blocks' : ph.brk ? 'Rest between sets' : 'Rest') : (ty === 'tabata' ? 'Work' : TYPES[ty].name);
  q('#i-sub').textContent = ph.kind === 'prep' ? '' : ph.bb ? blk : (blk + (ty === 'tabata' ? 'Round ' + ph.r + ' of ' + c.rounds + (c.sets > 1 ? ' · Set ' + ph.s + ' of ' + c.sets : '') : ty === 'emom' ? 'Round ' + ph.r + ' of ' + c.rounds : ty === 'fortime' && c.cap ? 'Cap ' + mmss(c.cap * 60) : '')).replace(/ · $/, '');
  q('#i-time').textContent = ph.dur == null || (st.type === 'fortime' && ph.kind !== 'prep') ? mmss(Math.floor(within)) : mmss(left);
  const nx = P[idx + 1], pic = q('#i-pic');
  q('#i-next').textContent = nx ? 'Next: ' + (nx.kind === 'rest' ? 'Rest ' + mmss(nx.dur) : nx.kind === 'work' && (nx.ty || st.type) === 'tabata' ? 'Work ' + mmss(nx.dur) + (moveAt(nx, nx.cfg || st.cfg) ? ' · ' + mvName(moveAt(nx, nx.cfg || st.cfg)) : '') : nx.kind === 'work' && (nx.ty || st.type) === 'emom' ? 'Round ' + nx.r + (moveAt(nx, nx.cfg || st.cfg) ? ' · ' + mvName(moveAt(nx, nx.cfg || st.cfg)) : '') : TYPES[nx.ty || st.type].name) : (ph.kind === 'prep' ? '' : 'Last one');
  if (pic) {   // stretching: the picture of this stretch, or of the next one while you change position
    const part = partOf(ph.kind === 'work' ? ph : nx, c), src = byId.has(part[0]) ? './img/ex/' + encodeURIComponent(part[0]) + '/0.jpg' : '';
    if (src && pic.getAttribute('src') !== src) pic.src = src;
    if (ph.kind === 'work') q('#i-label').textContent = st.pausedAt ? 'Paused' : 'Hold';
    if (ph.kind === 'rest' && !st.pausedAt) q('#i-label').textContent = 'Change position';
    if (ph.r) q('#i-sub').textContent = ph.r + ' of ' + c.rounds;
    q('#i-next').textContent = ph.kind === 'work' && P[idx + 2] ? 'Next: ' + idName(partOf(P[idx + 2], c)) : '';
  }
  const listy = LISTY.includes(ty) ? (c.moves || []) : [];
  const mvNow = mvName(moveAt(ph, c)), mvNext = ph.kind === 'work' || LISTY.includes(ty) ? '' : mvName(moveAt(nx, nx && nx.cfg || st.cfg));
  q('#i-move').textContent = pic ? idName(partOf(ph.kind === 'work' ? ph : nx, c)) : mvNow || (mvNext ? (ph.kind === 'prep' ? 'First: ' : 'Next: ') + mvNext : '');
  const lst = q('#i-list'), key = listy.join('\n'); if (lst.dataset.k !== key) { lst.dataset.k = key; lst.innerHTML = listy.map(m => `<li>${esc(mvName(m))}</li>`).join(''); }
  q('#i-note').textContent = ph.kind === 'prep' ? (st.cfg.note || '') : (c.note || '');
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
    : run.type === 'mix' ? c.blocks.length + ' timers'
    : run.type === 'emom' ? c.rounds + ' × ' + c.every + ' min' : run.type === 'amrap' ? c.minutes + ' min' : (c.cap ? 'cap ' + c.cap + ' min' : '');
  const name = run.title || T.name + (desc ? ' · ' + desc : '');
  const fromW = run.from ? await tb.saveResult(run.from, { seconds: secs, rounds: run.type === 'amrap' ? run.count : null, completed: !!completed, at: Date.now() }).catch(() => false) : false;
  if (secs >= 5 && viewEl && !fromW) {
    const now = Date.now();
    await db.put('workouts', { id: run.id, type: 'timer', name, startedAt: run.t0, finishedAt: now, lastSetAt: null, items: [],
      timer: { kind: run.type, cfg: c, seconds: secs, rounds: run.type === 'amrap' ? run.count : null, completed: !!completed } }).catch(() => {});
  }
  if (!viewEl) return;
  viewEl.innerHTML = `<div id="idone"><h1>${completed ? 'Done' : 'Stopped'}</h1><div class="card"><b>${esc(run.blockName ? run.blockName + ' · ' + name : name)}</b>
    <p class="muted">Time ${mmss(secs)}${run.type === 'amrap' ? ' · ' + run.count + ' round' + (run.count === 1 ? '' : 's') : ''}</p></div>
    ${fromW ? '<a class="btn full" href="#/workout">Back to the workout</a>' : '<button class="btn full" id="again">Do it again</button><a class="btn ghost full" href="#/today">Back to Today</a>'}</div>`;
  const ag = viewEl.querySelector('#again'); if (ag) ag.onclick = () => run.title ? (location.hash = '#/stretch') : drawSetup(run.type);
}
