// Warm-up checklist for a plan day (DESIGN.md "Workout page"): optional, collapsed, ticking blocks nothing,
// and nothing here is logged as a set. A plan day may have `warmup: [{ ex?, name?, amount?, cue? }]`
// (ex = exercise id for the Guide link, name = own name instead of the exercise name; rounds = done that many times:
// on a circuit day, items next to each other with the same rounds are shown round by round, see js/circuit.js).
// A workout started from that day gets a copy as `w.warmup`, each with `done: true|false`.
import * as data from '../data.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const nameOf = (w, d) => w.name || (w.ex && d.byId.get(w.ex)?.name) || 'Warm-up item';
export const doneOf = list => (list || []).filter(w => w.done).length;
// a fresh copy for a new workout (nothing ticked)
export const forWorkout = list => (list || []).map(w => ({ ...(w.ex ? { ex: w.ex } : {}), ...(w.name ? { name: w.name } : {}), ...(w.amount ? { amount: w.amount } : {}), ...(w.cue ? { cue: w.cue } : {}), ...(w.rounds > 1 ? { rounds: w.rounds } : {}), done: false }));

// "10 reps · 3 rounds"
export const amountOf = w => [w.amount, w.rounds > 1 ? w.rounds + ' rounds' : ''].filter(Boolean).join(' · ');
// read-only list for the Plans tab (inside a day)
export function planHTML(list, d, L = '') {
  if (!list || !list.length) return '';
  return `<details class="wu-plan"><summary>Warm-up <span class="muted small">· ${list.length} item${list.length === 1 ? '' : 's'} · optional</span></summary>
    <ol class="plan-items">${list.map(w => {
      const inner = `<b${w.name ? L : (w.ex ? data.langAttr() : '')}>${esc(nameOf(w, d))}</b>${amountOf(w) ? `<small${L}>${esc(amountOf(w))}</small>` : ''}${w.cue ? `<small${L}>${esc(w.cue)}</small>` : ''}`;
      return `<li>${w.ex && d.byId.get(w.ex) ? `<a href="#/ex/${encodeURIComponent(w.ex)}">${inner}</a>` : `<span class="wu-nolink">${inner}</span>`}</li>`;
    }).join('')}</ol></details>`;
}

// the box at the top of the workout page: one row per item, photo on the left, tick on the right.
// Items with a time ("50 s", "8 min") get a timer button; plank holds next to each other form one "Plank block".
export const PLANKS = new Set(['Plank', 'Side_Bridge']);   // also: their hold timer moves in 5 s steps
export function groups(list) {
  const out = [];
  (list || []).forEach((x, i) => {
    const last = out[out.length - 1];
    if (PLANKS.has(x.ex) && last && last.plank) last.idx.push(i);
    else out.push({ plank: PLANKS.has(x.ex), idx: [i] });
  });
  // a single plank hold stays a normal row
  return out.flatMap(g => (g.plank && g.idx.length < 2 ? [{ plank: false, idx: g.idx }] : [g]));
}
function photoHTML(x, d) {
  const e = x.ex && d.byId.get(x.ex);
  const img = e && e.photos ? `<img src="./img/ex/${encodeURIComponent(e.id)}/0.jpg" alt="" loading="lazy" width="64" height="64">`
    : '<span class="wu-noph" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/></svg></span>';
  return e ? `<a class="wu-ph" href="#/ex/${encodeURIComponent(e.id)}" aria-label="Guide: ${esc(nameOf(x, d))}">${img}</a>` : `<span class="wu-ph">${img}</span>`;
}
function rowHTML(x, i, d, timer) {
  const secs = timer.secondsOf(x.amount), runI = timer.runningIndex();
  const tbtn = secs ? `<button class="wu-timer${runI === i ? ' run' : ''}" type="button" data-hold="${i}" data-t="${fmtS(secs)}" aria-label="Timer for ${esc(nameOf(x, d))}"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><span>${runI === i ? timer.leftText() : fmtS(secs)}</span></button>` : '';
  return `<li class="wu-row${x.done ? ' done' : ''}">${photoHTML(x, d)}
    <div class="wu-t"><b${!x.name && x.ex ? data.langAttr() : ''}>${esc(nameOf(x, d))}</b>${amountOf(x) ? `<span class="wu-amt">${esc(amountOf(x))}</span>` : ''}${x.cue ? `<small>${esc(x.cue)}</small>` : ''}${tbtn}</div>
    <button class="tickbtn${x.done ? ' on' : ''}" type="button" data-wu="${i}" aria-pressed="${!!x.done}" aria-label="${x.done ? 'Undo: ' : 'Done: '}${esc(nameOf(x, d))}"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></button></li>`;
}
const fmtS = s => (s >= 60 && s % 60 === 0 ? s / 60 + ' min' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
export function boxHTML(w, d, open, timer) {
  const list = w.warmup || [];
  if (!list.length) return '';
  const n = doneOf(list), all = n === list.length;
  const status = all ? '<span class="chk" aria-label="Done">✓</span>' : `<span class="muted small">${n ? n + ' of ' + list.length : 'optional'}</span>`;
  const rows = open ? `<div class="box-body"><p class="muted small">Optional. Tick what you did; nothing is logged and nothing is blocked.</p><ul class="wu-list">${groups(list).map(g => {
    if (!g.plank) return rowHTML(list[g.idx[0]], g.idx[0], d, timer);
    const dn = g.idx.filter(i => list[i].done).length, total = g.idx.reduce((t, i) => t + timer.secondsOf(list[i].amount), 0);
    return `<li class="wu-block"><div class="wu-bhead"><b>Plank block</b><span class="muted small">${dn} of ${g.idx.length} · about ${Math.ceil(total / 60)} min</span><button class="btn ghost wu-bgo" type="button" data-hold="${g.idx.find(i => !list[i].done) ?? g.idx[0]}">${dn ? 'Next hold' : 'Start block'}</button></div><ul class="wu-list">${g.idx.map(i => rowHTML(list[i], i, d, timer)).join('')}</ul></li>`;
  }).join('')}</ul></div>` : '';
  return `<section class="box wu${open ? ' open' : ''}${all ? ' isdone' : ''}"><button class="box-head" type="button" data-wuopen aria-expanded="${open}"><span class="num" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/></svg></span><span class="nm">Warm-up</span>${status}</button>${rows}</section>`;
}
