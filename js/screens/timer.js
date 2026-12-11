// General timer: Countdown (set a time, +/- 30 s, beeps at zero) and Stopwatch (counts up, Lap). No logging.
// Both run on real times (not counting ticks), so they are right after a phone lock or reload.
import * as db from '../db.js';
import * as rest from '../ui/rest.js';

const KEY = 'generalTimer';
let st = null, iv = null, wake = null, viewEl = null, inSheet = false, bgT = null;
const DEFAULT = { mode: 'down', set: 180, endsAt: null, pausedLeft: null, startedAt: null, acc: 0, laps: [] };

const fmt = (ms, tenths) => {
  const t = Math.max(0, ms), s = Math.floor(t / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(r).padStart(2, '0') + (tenths ? '.' + Math.floor((t % 1000) / 100) : '');
};
const save = () => db.setSetting(KEY, st).catch(() => {});
const downLeft = () => st.endsAt ? st.endsAt - Date.now() : (st.pausedLeft ?? st.set * 1000);
const upTime = () => st.acc + (st.startedAt ? Date.now() - st.startedAt : 0);
const running = () => st.mode === 'down' ? !!st.endsAt : !!st.startedAt;

async function getWake() { try { if ('wakeLock' in navigator && !wake && running()) wake = await navigator.wakeLock.request('screen'); } catch (e) {} }
function releaseWake() { try { if (wake) wake.release(); } catch (e) {} wake = null; }

export async function render(view, opts = {}) {
  clearTimeout(bgT); bgT = null;
  viewEl = view; inSheet = !!opts.sheet;
  st = Object.assign({}, DEFAULT, await db.getSetting(KEY, null) || {}, {});
  if (!Array.isArray(st.laps)) st.laps = [];
  draw();
  document.onvisibilitychange = () => { if (document.visibilityState === 'visible') { tick(); getWake(); } };
}
export function leave() { clearInterval(iv); iv = null; releaseWake(); document.onvisibilitychange = null; viewEl = null; watch(); }
// Screen closed while the countdown runs: still beep at zero (only while the app is open, like the rest bar).
function watch() {
  clearTimeout(bgT); bgT = null;
  if (!st || st.mode !== 'down' || !st.endsAt) return;
  bgT = setTimeout(() => {
    bgT = null;
    if (viewEl || !st || !st.endsAt) return;
    const late = Date.now() - st.endsAt;
    if (late < 0) { watch(); return; }
    Object.assign(st, { endsAt: null, pausedLeft: null }); save();
    if (late < 5000) rest.signal();
  }, Math.max(0, st.endsAt - Date.now()) + 50);
}

function draw() {
  const down = st.mode === 'down', run = running();
  const idle = down && !run && st.pausedLeft == null;
  view_html();
  function view_html() {
    viewEl.innerHTML = `<div id="timer">${inSheet ? '' : '<a href="#/today" class="back" data-back aria-label="Back">‹ Back</a>'}
      <div class="seg" role="tablist"><button role="tab" data-mode="down" aria-selected="${down}">Countdown</button><button role="tab" data-mode="up" aria-selected="${!down}">Stopwatch</button></div>
      <div class="bigtime" id="big" aria-live="off">${down ? fmt(downLeft()) : fmt(upTime(), true)}</div>
      ${down && idle ? `<div class="chips wrap"><button class="chip" data-add="-60">−1 min</button><button class="chip" data-add="-30">−30 s</button><button class="chip" data-add="30">+30 s</button><button class="chip" data-add="60">+1 min</button></div>
        <div class="chips wrap">${[60, 120, 180, 300, 600].map(x => `<button class="chip${st.set === x ? ' on' : ''}" data-set="${x}">${fmt(x * 1000)}</button>`).join('')}</div>` : ''}
      ${down && run ? '<div class="chips wrap"><button class="chip" data-addrun="-30">−30 s</button><button class="chip" data-addrun="30">+30 s</button></div>' : ''}
      <div class="tbtns">
        ${down ? (run ? '<button class="btn" id="pause">Pause</button>' : `<button class="btn" id="start">${st.pausedLeft != null ? 'Resume' : 'Start'}</button>`)
               : (run ? '<button class="btn" id="pause">Pause</button><button class="btn ghost" id="lap">Lap</button>' : `<button class="btn" id="start">${st.acc ? 'Resume' : 'Start'}</button>`)}
        ${(down ? st.pausedLeft != null || run : st.acc || run) ? '<button class="btn ghost" id="reset">Reset</button>' : ''}
      </div>
      ${!down && st.laps.length ? `<ol class="laps">${st.laps.map((l, i) => `<li><span>Lap ${st.laps.length - i}</span><b>${fmt(l.split, true)}</b><small class="muted">${fmt(l.total, true)}</small></li>`).join('')}</ol>` : ''}
      ${rest.isIOS ? '<p class="muted small center">Keep this screen open for beeps</p>' : ''}
    </div>`;
  }
  const $ = s => viewEl.querySelector(s), all = s => viewEl.querySelectorAll(s);
  all('[data-mode]').forEach(b => b.onclick = () => { if (b.dataset.mode !== st.mode && !running()) { st.mode = b.dataset.mode; save(); draw(); } else if (b.dataset.mode !== st.mode) { /* switching while running would hide it: ignore */ } });
  all('[data-set]').forEach(b => b.onclick = () => { st.set = +b.dataset.set; save(); draw(); });
  all('[data-add]').forEach(b => b.onclick = () => { st.set = Math.max(10, st.set + +b.dataset.add); save(); draw(); });
  all('[data-addrun]').forEach(b => b.onclick = () => { st.endsAt = Math.max(Date.now() + 1000, st.endsAt + +b.dataset.addrun * 1000); save(); tick(); });
  const go = $('#start'); if (go) go.onclick = () => {
    rest.unlock();
    if (down) { st.endsAt = Date.now() + (st.pausedLeft ?? st.set * 1000); st.pausedLeft = null; }
    else st.startedAt = Date.now();
    save(); draw(); begin();
  };
  const pa = $('#pause'); if (pa) pa.onclick = () => {
    if (down) { st.pausedLeft = Math.max(1000, st.endsAt - Date.now()); st.endsAt = null; }
    else { st.acc = upTime(); st.startedAt = null; }
    save(); stop(); draw();
  };
  const rs = $('#reset'); if (rs) rs.onclick = () => { Object.assign(st, { endsAt: null, pausedLeft: null, startedAt: null, acc: 0, laps: [] }); save(); stop(); draw(); };
  const lp = $('#lap'); if (lp) lp.onclick = () => { const t = upTime(), prev = st.laps.length ? st.laps[0].total : 0; st.laps.unshift({ total: t, split: t - prev }); save(); draw(); };
  if (run) begin();
}
function begin() { clearInterval(iv); iv = setInterval(tick, 100); getWake(); }
function stop() { clearInterval(iv); iv = null; releaseWake(); }
function tick() {
  if (!viewEl || !st) return;
  const big = viewEl.querySelector('#big'); if (!big) return;
  if (st.mode === 'up') { big.textContent = fmt(upTime(), true); return; }
  if (!st.endsAt) return;
  const left = st.endsAt - Date.now();
  if (left <= 0) {
    const late = -left;
    Object.assign(st, { endsAt: null, pausedLeft: null }); save(); stop();
    if (late < 5000) rest.signal();
    draw(); const b = viewEl.querySelector('#big'); if (b) { b.textContent = 'Time!'; b.classList.add('done'); }
    return;
  }
  big.textContent = fmt(left);
}
