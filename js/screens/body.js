// The "My body" page, opened from History once it is on in Settings. A chart and a list: no targets, no praise, no advice.
import { date as dateText } from '../persian.js';
import * as body from '../body.js';
import * as undo from '../ui/undo.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = d => dateText(d, { day: 'numeric', month: 'short' });
const long = k => dateText(body.dateOf(k), { day: 'numeric', month: 'short', year: 'numeric' });
let field = 'kg';   // the chart on screen

// dots = the days, line = the weekly average (weight) or the days themselves (measurements)
function chartHTML(list) {
  const pts = list.filter(e => e[field]).slice(-90), [name, unit] = body.FIELDS[field];
  if (pts.length < 2) return `<p class="muted small">Add ${name.toLowerCase()} on two days to see a chart.</p>`;
  const at = e => body.dateOf(e.day).getTime(), line = field === 'kg' ? body.weekly(pts, field) : pts.map(e => ({ at: at(e), value: e[field] }));
  const W = 320, H = 170, L = 38, R = 14, T = 14, B = 26, t0 = at(pts[0]), t1 = at(pts[pts.length - 1]);
  const lo0 = Math.min(...pts.map(e => e[field])), hi0 = Math.max(...pts.map(e => e[field])), pad = Math.max(1, (hi0 - lo0) * 0.15), lo = lo0 - pad, hi = hi0 + pad;
  const X = t => (L + (W - L - R) * (t - t0) / (t1 - t0)).toFixed(1), Y = v => (T + (H - T - B) * (1 - (v - lo) / (hi - lo))).toFixed(1);
  const fmt = v => String(Math.round(v * 10) / 10);
  const grid = (hi0 === lo0 ? [lo0] : [lo0, (lo0 + hi0) / 2, hi0]).map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="pg-grid"/><text x="${L - 6}" y="${+Y(v) + 4}" text-anchor="end" class="pg-ax">${fmt(v)}</text>`).join('');
  return `<p class="small muted pg-cap">${field === 'kg' ? 'Dots: each day. Line: the average of each week, in kg' : name + ', in ' + unit}</p>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}: ${pts.length} days, from ${fmt(pts[0][field])} to ${fmt(pts[pts.length - 1][field])} ${unit}">${grid}
      <polyline points="${line.map(p => X(p.at) + ',' + Y(p.value)).join(' ')}" class="pg-line"/>${pts.map(e => `<circle cx="${X(at(e))}" cy="${Y(e[field])}" r="3" class="by-dot"/>`).join('')}
      <text x="${L}" y="${H - 6}" class="pg-ax">${esc(day(new Date(t0)))}</text><text x="${W - R}" y="${H - 6}" text-anchor="end" class="pg-ax">${esc(day(new Date(t1)))}</text></svg>`;
}

export async function render(view) {
  if (!await body.isOn()) { location.hash = '#/settings'; return; }
  let list = await body.all(), at = body.keyOf(new Date()), more = false;
  const inp = f => { const [name, unit] = body.FIELDS[f], e = list.find(x => x.day === at) || {}; return `<label class="pr-kg"><span>${name}, ${unit}</span><input class="search" data-f="${f}" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="–" value="${e[f] ?? ''}"></label>`; };
  const line = e => Object.entries(body.FIELDS).filter(([f]) => e[f]).map(([f, [n, u]]) => (f === 'kg' ? '' : n + ' ') + e[f] + ' ' + u).join(' · ');
  function draw() {
    const has = Object.keys(body.FIELDS).filter(f => list.some(e => e[f])), old = list.some(e => e.day === at);
    if (has.length && !has.includes(field)) field = has[0];
    view.innerHTML = `<p><a href="#/history" class="back" data-back>‹ Back</a></p><h1>My body</h1>
      <div class="card"><label class="pr-kg"><span>Date</span><input class="search by-date" type="date" id="by-day" value="${at}" max="${body.keyOf(new Date())}"></label>
        ${inp('kg')}
        <div class="list secs"><details class="sec" id="by-more"${more ? ' open' : ''}><summary>Measurements</summary><div>
          <p class="muted small">Measure at the same spot each time, with the tape flat on the skin and not tight.</p>${Object.keys(body.FIELDS).filter(f => f !== 'kg').map(inp).join('')}</div></details></div>
        <button class="btn full" id="by-save" type="button">${old ? 'Save the changes' : 'Save'}</button>
        ${old ? '<button class="btn-text" id="by-del" type="button">Delete this day</button>' : ''}<p class="small" id="by-msg" role="status"></p></div>
      ${has.length > 1 ? `<div class="chips wrap" role="group" aria-label="Chart">${has.map(f => `<button class="chip${f === field ? ' on' : ''}" type="button" data-c="${f}" aria-pressed="${f === field}">${body.FIELDS[f][0]}</button>`).join('')}</div>` : ''}
      ${has.length ? chartHTML(list) : ''}
      ${list.length ? `<h2 class="label">Days</h2><div class="list by-l">${[...list].reverse().slice(0, 60).map(e => `<button class="row" type="button" data-day="${e.day}"><span><b>${esc(long(e.day))}</b><small>${esc(line(e))}</small></span></button>`).join('')}</div>` : ''}
      <p class="muted small">Weight goes up and down by itself from day to day, mostly water and food. It all stays on this phone and in your backup file.</p>`;
    const q = s => view.querySelector(s);
    q('#by-more').addEventListener('toggle', e => { more = e.target.open; });
    q('#by-day').onchange = e => { if (e.target.value && e.target.value <= body.keyOf(new Date())) { at = e.target.value; const x = list.find(y => y.day === at); if (x && Object.keys(x).some(f => f !== 'kg' && f !== 'day')) more = true; draw(); } };
    q('#by-save').onclick = async () => {
      const entry = {}, bad = [];
      view.querySelectorAll('[data-f]').forEach(i => { if (!i.value.trim()) return; const v = body.read(i.dataset.f, i.value); if (v === null) bad.push(body.FIELDS[i.dataset.f][0].toLowerCase()); else entry[i.dataset.f] = v; });
      if (bad.length) { q('#by-msg').textContent = 'Check this number: ' + bad.join(', ') + '.'; return; }
      if (!Object.keys(entry).length) { q('#by-msg').textContent = 'Type a number first.'; return; }
      await body.save(at, entry); list = await body.all(); draw(); undo.notice('Saved');
    };
    if (q('#by-del')) q('#by-del').onclick = async () => {
      const { day: gone, ...was } = list.find(e => e.day === at);
      await body.remove(gone); list = await body.all(); draw(); undo.show('Day deleted', () => body.save(gone, was));
    };
    view.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { field = b.dataset.c; draw(); });
    view.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { at = b.dataset.day; more = Object.keys(list.find(e => e.day === at)).some(f => f !== 'kg' && f !== 'day'); draw(); scrollTo(0, 0); });
  }
  draw();
}
