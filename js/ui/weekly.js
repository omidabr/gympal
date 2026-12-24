// Weekly summary at the top of History: workouts, time, sets and an estimate of sets per muscle group.
// Counting rule (same as the plan editor): Main = 1 set, Secondary = ½, Minor = 0. No scores, no comparisons.
import { date, side } from '../persian.js';
import { GROUPS } from '../data.js';
import * as db from '../db.js';
import { heatHTML } from './bodymap.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
import { mins, hasTime } from '../duration.js';
const fmt = n => String(Math.round(n * 10) / 10);
// muscles named in the "not trained directly" line: the ones a usual plan trains on purpose
const MAIN_GROUPS = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'abs', 'glutes', 'quads', 'hamstrings', 'calves'];
const RANK = { M: 3, S: 2, m: 1 }, WEIGHT = { M: 1, S: 0.5, m: 0 };

// best level per muscle group for one exercise: { chest: 'M', triceps: 'S' }
function levelsOf(x) {
  const lvl = {};
  for (const [, l, g] of x.muscles) if (!lvl[g] || RANK[l] > RANK[lvl[g]]) lvl[g] = l;
  return lvl;
}
// sets per muscle group for one week of a plan, by the same rule (the map in the plan editor)
export function planGroups(plan, d) {
  const out = {};
  for (const day of plan.days) for (const it of day.items) {
    const x = d.byId.get(it.id); if (!x) continue;
    for (const [g, l] of Object.entries(levelsOf(x))) if (WEIGHT[l]) out[g] = (out[g] || 0) + WEIGHT[l] * it.sets;
  }
  return out;
}
// muscle groups that were in no exercise as a main muscle for two weeks. [] when there is too little history to say so.
export function forgotten(workouts, d) {
  const from = Date.now() - 14 * 864e5, fin = workouts.filter(w => w.finishedAt && w.type !== 'timer');
  const recent = fin.filter(w => w.startedAt >= from);
  if (recent.length < 2 || !fin.some(w => w.startedAt < from)) return [];
  const hit = new Set();
  for (const w of recent) for (const it of w.items || []) {
    const x = d.byId.get(it.exerciseId);
    if (x && (it.sets || []).some(s => s.done && !s.warmup)) for (const [g, l] of Object.entries(levelsOf(x))) if (l === 'M') hit.add(g);
  }
  return hit.size ? MAIN_GROUPS.filter(g => !hit.has(g)) : [];
}

export function mondayOf(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
const short = d => date(d, { day: 'numeric', month: 'short' });

// everything for one week (offset 0 = this week, -1 = last week ...)
export function summarize(workouts, d, offset) {
  const start = mondayOf(Date.now()); start.setDate(start.getDate() + offset * 7);
  const end = new Date(start); end.setDate(end.getDate() + 7);
  const ws = workouts.filter(w => w.finishedAt && w.type !== 'timer' && w.startedAt >= start.getTime() && w.startedAt < end.getTime());
  let sets = 0, time = 0; const groups = new Map();   // group -> {value, ex: Map(exerciseId -> {name, sets, value})}
  for (const w of ws) {
    if (hasTime(w)) time += mins(w);
    for (const it of w.items || []) {
      const n = (it.sets || []).filter(s => s.done && !s.warmup).length; if (!n) continue;
      sets += n;
      const x = d.byId.get(it.exerciseId); if (!x) continue;
      for (const [g, l] of Object.entries(levelsOf(x))) {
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
  let offset = 0, open = '', map = false, showForgot = false;
  const missed = forgotten(workouts, d);
  db.getSetting('weekForgot', true).then(v => { showForgot = v !== false; if (map) draw(); });
  const forgotHTML = () => offset !== 0 || !missed.length ? '' : showForgot
    ? `<p class="small muted ws-forgot"><span>No direct work in the last two weeks: ${missed.map(g => esc(GROUPS[g].toLowerCase())).join(', ')}.</span><button class="link" type="button" data-forgot="0">Hide</button></p>`
    : '<p class="small muted ws-forgot"><button class="link" type="button" data-forgot="1">Show muscles without direct work</button></p>';
  const draw = () => {
    const s = summarize(workouts, d, offset);
    const label = offset === 0 ? 'This week' : offset === -1 ? 'Last week' : 'Week of ' + short(s.start);
    const max = Math.max(1, ...s.list.map(r => r.value));
    const t = s.time >= 60 ? Math.floor(s.time / 60) + ' h ' + (s.time % 60) + ' min' : s.time + ' min';
    el.innerHTML = `<section class="card wk-sum" aria-label="Weekly summary">
      <div class="ws-head"><button class="icon-btn" id="ws-prev" aria-label="Earlier week" type="button"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="ws-title"><b>${esc(label)}</b><span class="muted small">${esc(short(s.start))} – ${esc(short(s.end))}</span></div>
        <button class="icon-btn" id="ws-next" aria-label="Later week" type="button" ${offset === 0 ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="ws-stats"><div><b>${s.workouts}</b><span class="muted small">workouts</span></div><div><b>${s.time ? esc(t) : '–'}</b><span class="muted small">time</span></div><div><b>${s.sets}</b><span class="muted small">sets</span></div></div>
      ${s.list.length ? `<p class="small muted ws-cap">Sets per muscle group · estimate</p><ul class="ws-list">${s.list.map(r => `<li><button class="ws-row" type="button" data-g="${esc(r.g)}" aria-expanded="${open === r.g}"><span class="ws-n">${esc(r.name)}</span><span class="ws-bar"><i style="width:${Math.max(3, Math.round(r.value / max * 100))}%"></i></span><b>${fmt(r.value)}</b></button>
        ${open === r.g ? `<ul class="ws-ex">${r.ex.map(e => `<li><a href="#/ex/${encodeURIComponent(e.id)}">${esc(e.name)}</a><span class="muted small">${e.sets} set${e.sets === 1 ? '' : 's'} · counted ${fmt(e.value)}</span></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>
        <p class="small muted">A main muscle counts 1 set, a secondary muscle half a set, minor muscles are not counted. A rough estimate, not a score.</p>
        <details class="sec ws-map"${map ? ' open' : ''}><summary>See it on the body</summary><div>${map ? heatHTML(Object.fromEntries(s.list.map(r => [r.g, r.value]))) + forgotHTML() : ''}</div></details>` : `<p class="muted small ws-empty">${s.workouts ? 'No sets ticked this week.' : 'No workouts this week.'}</p>`}</section>`;
    el.querySelector('#ws-prev').onclick = () => { offset--; open = ''; draw(); };
    el.querySelector('#ws-next').onclick = () => { if (offset < 0) { offset++; open = ''; draw(); } };
    const mp = el.querySelector('.ws-map');
    if (mp) mp.addEventListener('toggle', () => { if (mp.open !== map) { map = mp.open; draw(); } });
    const fb = el.querySelector('[data-forgot]');
    if (fb) fb.onclick = async () => { showForgot = fb.dataset.forgot === '1'; await db.setSetting('weekForgot', showForgot); draw(); };
    el.querySelectorAll('.ws-row').forEach(b => b.onclick = () => { open = open === b.dataset.g ? '' : b.dataset.g; draw(); });
  };
  // swipe the card sideways: right = earlier week, left = later week
  let x0 = null, y0 = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,a,summary')) { x0 = null; return; } x0 = e.clientX; y0 = e.clientY; });
  el.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = (e.clientX - x0) * side(), dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx > 0) { offset--; open = ''; draw(); } else if (offset < 0) { offset++; open = ''; draw(); }
  });
  draw();
}
