// Weekly summary at the top of History: workouts, time, sets and an estimate of sets per muscle group.
// Counting rule (same as the plan editor): Main = 1 set, Secondary = ½, Minor = 0. No scores, no comparisons.
import { GROUPS } from '../data.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mins = w => Math.max(1, Math.round(((w.finishedAt || w.startedAt) - w.startedAt) / 60000));
const fmt = n => String(Math.round(n * 10) / 10);
const RANK = { M: 3, S: 2, m: 1 }, WEIGHT = { M: 1, S: 0.5, m: 0 };

export function mondayOf(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
const short = d => d.toLocaleDateString([], { day: 'numeric', month: 'short' });

// everything for one week (offset 0 = this week, -1 = last week ...)
export function summarize(workouts, d, offset) {
  const start = mondayOf(Date.now()); start.setDate(start.getDate() + offset * 7);
  const end = new Date(start); end.setDate(end.getDate() + 7);
  const ws = workouts.filter(w => w.finishedAt && w.type !== 'timer' && w.startedAt >= start.getTime() && w.startedAt < end.getTime());
  let sets = 0, time = 0; const groups = new Map();   // group -> {value, ex: Map(exerciseId -> {name, sets, value})}
  for (const w of ws) {
    time += mins(w);
    for (const it of w.items || []) {
      const n = (it.sets || []).filter(s => s.done && !s.warmup).length; if (!n) continue;
      sets += n;
      const x = d.byId.get(it.exerciseId); if (!x) continue;
      const lvl = {};   // best level per muscle group for this exercise
      for (const [, l, g] of x.muscles) if (!lvl[g] || RANK[l] > RANK[lvl[g]]) lvl[g] = l;
      for (const [g, l] of Object.entries(lvl)) {
        const v = WEIGHT[l] * n; if (!v) continue;
        const row = groups.get(g) || { value: 0, ex: new Map() }; row.value += v;
        const e = row.ex.get(x.id) || { id: x.id, name: x.name, sets: 0, value: 0 }; e.sets += n; e.value += v; row.ex.set(x.id, e);
        groups.set(g, row);
      }
    }
  }
  const list = [...groups.entries()].map(([g, r]) => ({ g, name: GROUPS[g] || g, value: r.value, ex: [...r.ex.values()].sort((a, b) => b.value - a.value) })).sort((a, b) => b.value - a.value);
  return { start, end: new Date(end.getTime() - 1), workouts: ws.length, time, sets, list };
}

export function mount(el, workouts, d) {
  let offset = 0, open = '';
  const draw = () => {
    const s = summarize(workouts, d, offset);
    const label = offset === 0 ? 'This week' : offset === -1 ? 'Last week' : 'Week of ' + short(s.start);
    const max = Math.max(1, ...s.list.map(r => r.value));
    const t = s.time >= 60 ? Math.floor(s.time / 60) + ' h ' + (s.time % 60) + ' min' : s.time + ' min';
    el.innerHTML = `<section class="card wk-sum" aria-label="Weekly summary">
      <div class="ws-head"><button class="icon-btn" id="ws-prev" aria-label="Earlier week" type="button"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="ws-title"><b>${esc(label)}</b><span class="muted small">${esc(short(s.start))} – ${esc(short(s.end))}</span></div>
        <button class="icon-btn" id="ws-next" aria-label="Later week" type="button" ${offset === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="ws-stats"><div><b>${s.workouts}</b><span class="muted small">workouts</span></div><div><b>${s.workouts ? esc(t) : '–'}</b><span class="muted small">time</span></div><div><b>${s.sets}</b><span class="muted small">sets</span></div></div>
      ${s.list.length ? `<p class="small muted ws-cap">Sets per muscle group · estimate</p><ul class="ws-list">${s.list.map(r => `<li><button class="ws-row" type="button" data-g="${esc(r.g)}" aria-expanded="${open === r.g}"><span class="ws-n">${esc(r.name)}</span><span class="ws-bar"><i style="width:${Math.max(3, Math.round(r.value / max * 100))}%"></i></span><b>${fmt(r.value)}</b></button>
        ${open === r.g ? `<ul class="ws-ex">${r.ex.map(e => `<li><a href="#/ex/${encodeURIComponent(e.id)}">${esc(e.name)}</a><span class="muted small">${e.sets} set${e.sets === 1 ? '' : 's'} · counted ${fmt(e.value)}</span></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>
        <p class="small muted">A main muscle counts 1 set, a secondary muscle half a set, minor muscles are not counted. A rough estimate, not a score.</p>` : `<p class="muted small ws-empty">${s.workouts ? 'No sets ticked this week.' : 'No workouts this week.'}</p>`}</section>`;
    el.querySelector('#ws-prev').onclick = () => { offset--; open = ''; draw(); };
    el.querySelector('#ws-next').onclick = () => { if (offset < 0) { offset++; open = ''; draw(); } };
    el.querySelectorAll('.ws-row').forEach(b => b.onclick = () => { open = open === b.dataset.g ? '' : b.dataset.g; draw(); });
  };
  // swipe the card sideways: right = earlier week, left = later week
  let x0 = null, y0 = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) { x0 = null; return; } x0 = e.clientX; y0 = e.clientY; });
  el.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx > 0) { offset--; open = ''; draw(); } else if (offset < 0) { offset++; open = ''; draw(); }
  });
  draw();
}
