// Hold timer for warm-up items with a time (plank 50 s, bike 8 min ...). Opens in a sheet set to the item's time.
// −/+ buttons change it by 10 s, or by 5 s for plank holds (a hold's `step`).
// Runs on an end time (right after a phone lock), beeps at zero (iPhone: beep + full-screen flash, Android: vibrate),
// then ticks the item and offers the next hold of the same block. Nothing is logged; it blocks nothing.
// Closing the sheet keeps it running while the workout page is open; leaving the workout page stops it.
import * as rest from './rest.js';
import { plain } from '../circuit.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// seconds from an amount that starts with a time: "50 s", "60–90 s (cap)" (the upper one), "8 min · easy", "2 × 30 s · optional"
export function secondsOf(amount) {
  const m = plain(amount).trim().match(/^(?:\d+\s*[×x]\s*)?(?:(\d+)\s*[–-]\s*)?(\d+(?:[.,]\d+)?)\s*(s|sec|min)\b/i);
  if (!m) return 0;
  const n = parseFloat(m[2].replace(',', '.'));
  return Math.round(/^min/i.test(m[3]) ? n * 60 : n);
}

let st = null;   // { holds: [{i, name, secs, cue}], k, endsAt, pausedLeft, set, done, onDone, onChange }
let iv = null, wrap = null;

export const runningIndex = () => (st && st.endsAt ? st.holds[st.k].i : -1);
export const leftText = () => (st && st.endsAt ? fmt(st.endsAt - Date.now()) : '');

export function open({ holds, start = 0, onDone, onChange }) {
  if (st && st.endsAt && st.holds[st.k].i !== holds[start].i) stop();   // a different hold: the old one stops
  if (!st || !st.endsAt) st = { holds, k: start, endsAt: null, pausedLeft: null, set: holds[start].secs, done: false, onDone, onChange };
  else Object.assign(st, { holds, onDone, onChange, k: holds.findIndex(h => h.i === st.holds[st.k].i) });
  rest.unlock();
  show();
}
export function stop() { clearInterval(iv); iv = null; st = null; close(); }
function close() { if (wrap) { wrap.remove(); wrap = null; } }

function show() {
  if (!wrap) {
    wrap = document.createElement('div');
    document.body.appendChild(wrap);
  }
  draw(true);
}
function draw(first) {
  if (!wrap || !st) return;
  const h = st.holds[st.k], step = h.step || 10, run = !!st.endsAt, many = st.holds.length > 1, next = st.holds[st.k + 1];
  const left = run ? st.endsAt - Date.now() : (st.pausedLeft ?? st.set * 1000);
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet ht" style="z-index:41;padding-bottom:24px${first ? '' : ';animation:none'}" role="dialog" aria-modal="true" aria-label="Hold timer">
    <div class="sheet-head"><h2>${esc(h.name)}</h2></div>
    ${many ? `<ol class="ht-list">${st.holds.map((x, j) => `<li class="${j === st.k ? 'on' : ''}${x.isDone() ? ' ok' : ''}"><button type="button" data-k="${j}" ${run ? 'disabled' : ''}>${esc(x.name)} · ${fmt(x.secs * 1000)}${x.isDone() ? ' ✓' : ''}</button></li>`).join('')}</ol>` : ''}
    <div class="bigtime${st.done ? ' done' : ''}" id="ht-big" aria-live="off">${st.done ? 'Done ✓' : fmt(left)}</div>
    ${h.cue ? `<p class="muted small center">${esc(h.cue)}</p>` : ''}
    ${!run && !st.done ? `<div class="chips wrap center"><button class="chip" type="button" data-add="-${step}">−${step} s</button><button class="chip" type="button" data-add="${step}">+${step} s</button></div>` : ''}
    <div class="tbtns">
      ${st.done ? (next ? `<button class="btn" type="button" id="ht-next">Next: ${esc(next.name)} · ${fmt(next.secs * 1000)}</button>` : '')
        : run ? '<button class="btn" type="button" id="ht-pause">Pause</button>' : `<button class="btn" type="button" id="ht-go">${st.pausedLeft != null ? 'Resume' : 'Start'}</button>`}
      ${run || st.pausedLeft != null ? '<button class="btn ghost" type="button" id="ht-reset">Reset</button>' : ''}
      <button class="btn ghost" type="button" id="ht-close">${run ? 'Hide' : 'Close'}</button>
    </div>
    ${rest.isIOS ? '<p class="muted small center">Keep this screen open for the beep</p>' : ''}</section>`;
  const q = s => wrap.querySelector(s);
  q('.scrim').onclick = q('#ht-close').onclick = () => { if (!st.endsAt) st = null; close(); };
  wrap.querySelectorAll('[data-k]').forEach(b => b.onclick = () => pick(+b.dataset.k));
  wrap.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { st.set = Math.max(5, (st.pausedLeft != null ? Math.ceil(st.pausedLeft / 1000) : st.set) + +b.dataset.add); st.pausedLeft = null; draw(); });
  if (q('#ht-go')) q('#ht-go').onclick = go;
  if (q('#ht-pause')) q('#ht-pause').onclick = () => { st.pausedLeft = Math.max(1000, st.endsAt - Date.now()); st.endsAt = null; clearInterval(iv); iv = null; draw(); st.onChange && st.onChange(); };
  if (q('#ht-reset')) q('#ht-reset').onclick = () => { st.endsAt = null; st.pausedLeft = null; clearInterval(iv); iv = null; draw(); st.onChange && st.onChange(); };
  if (q('#ht-next')) q('#ht-next').onclick = () => { pick(st.k + 1); go(); };
}
function pick(k) { Object.assign(st, { k, set: st.holds[k].secs, endsAt: null, pausedLeft: null, done: false }); draw(); }
function go() {
  rest.unlock();   // a tap: lets iPhone play the beep at zero
  st.endsAt = Date.now() + (st.pausedLeft ?? st.set * 1000); st.pausedLeft = null; st.done = false;
  clearInterval(iv); iv = setInterval(tick, 250);
  draw(); st.onChange && st.onChange();
}
function tick() {
  if (!st || !st.endsAt) { clearInterval(iv); iv = null; return; }
  const left = st.endsAt - Date.now();
  if (left <= 0) {
    const late = -left, h = st.holds[st.k];
    clearInterval(iv); iv = null; st.endsAt = null; st.done = true;
    if (late < 5000) rest.signal();
    if (st.onDone) st.onDone(h.i);
    if (wrap) draw(); else st.onChange && st.onChange();
    if (!wrap) st = null;
    return;
  }
  const big = wrap && wrap.querySelector('#ht-big'); if (big) big.textContent = fmt(left);
  st.onChange && st.onChange();
}
