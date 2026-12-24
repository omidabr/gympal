// Month calendar in History: the days you trained, one month at a time. Tap a day to open its workout.
// Only marks days: no streaks, no goals, no counting of missed days.
import { date, on, time, monthStart, monthMove, weekStart } from '../persian.js';
import { menu } from './hold.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const keyOf = d => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
const open = w => { location.hash = '#/history/' + encodeURIComponent(w.id); };
let shown = null, isOpen = false;   // kept while the app is open, so Back from a workout returns to the same month

// workouts: finished ones, newest first
export function mount(el, workouts) {
  const days = new Map();
  for (const w of workouts) { const k = keyOf(new Date(w.startedAt)); days.set(k, [...(days.get(k) || []), w]); }
  const now = new Date(), first = monthStart;   // Persian months when the Persian calendar is on
  const oldest = workouts.length ? first(new Date(workouts[workouts.length - 1].startedAt)) : first(now);
  let month = shown ? new Date(shown) : first(now);
  // 1 January 2024 was a Monday, 6 January a Saturday
  const names = Array.from({ length: 7 }, (_, i) => date(new Date(2024, 0, weekStart() + i), { weekday: on() ? 'narrow' : 'short' }));

  function gridHTML() {
    const pad = (month.getDay() - weekStart() + 7) % 7, n = Math.round((monthMove(month, 1) - month) / 864e5);
    let out = '<span></span>'.repeat(pad);
    for (let i = 1; i <= n; i++) {
      const day = new Date(month.getFullYear(), month.getMonth(), month.getDate() + i - 1), ws = days.get(keyOf(day)), today = keyOf(day) === keyOf(now) ? ' now' : '';
      const full = date(day, { weekday: 'long', day: 'numeric', month: 'long' });
      out += ws ? `<button class="mc-d on${today}" type="button" data-k="${keyOf(day)}" aria-label="${esc(full + ': ' + ws.map(w => w.name).join(', '))}"><i>${i}</i></button>` : `<span class="mc-d${today}"><i>${i}</i></span>`;
    }
    return out;
  }
  function draw() {
    const title = date(month, { month: 'long', year: 'numeric' });
    el.innerHTML = `<div class="list secs mc"><details class="sec"${isOpen ? ' open' : ''}><summary>Calendar</summary><div>
      <div class="ws-head"><button class="icon-btn" type="button" data-m="-1" aria-label="Earlier month"${month <= oldest ? ' disabled' : ''}><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b aria-live="polite">${esc(title)}</b>
        <button class="icon-btn" type="button" data-m="1" aria-label="Later month"${month >= first(now) ? ' disabled' : ''}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="mc-g"><span class="mc-w" aria-hidden="true">${names.map(esc).join('</span><span class="mc-w" aria-hidden="true">')}</span>${gridHTML()}</div>
      <p class="small muted">Black = you trained. Tap a day to open it.</p></div></details></div>`;
    el.querySelector('details').addEventListener('toggle', e => { isOpen = e.target.open; });
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { month = monthMove(month, +b.dataset.m); shown = month.getTime(); draw(); });
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const ws = days.get(b.dataset.k);
      if (ws.length === 1) return open(ws[0]);
      menu({ title: date(new Date(ws[0].startedAt), { weekday: 'long', day: 'numeric', month: 'long' }), actions: [...ws].reverse().map(w => ({ label: w.name, sub: time(new Date(w.startedAt)), run: () => open(w) })) });
    });
  }
  draw();
}
