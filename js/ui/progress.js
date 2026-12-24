// Progress on one exercise: the best set of each workout as a plain SVG line, and the last 5 workouts as rows.
// Best set = heaviest weight (ties: most reps). Reps-only exercises chart reps, timed ones seconds or minutes,
// assisted ones the help in kg ("lower = stronger"). No estimated 1RM or other calculated number.
import { date } from '../persian.js';
import * as U from '../units.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const fmt = n => String(Math.round(n * 100) / 100);
const day = t => date(new Date(t), { day: 'numeric', month: 'short' });

// what is charted for this exercise: [unit label, field]
function kindOf(x, sessions) {
  const log = x.log || 'wr';
  if (log === 'assist') return 'assist';
  if (log === 'time') return 'sec';
  if (log === 'min') return 'min';
  if (log === 'reps') return 'reps';
  // weight x reps; if nothing was ever lifted with weight (bodyweight use), chart reps
  return sessions.some(s => s.sets.some(st => num(st.kg) > 0)) ? 'kg' : 'reps';
}

export function sessionsFor(workouts, id) {
  return workouts.filter(w => w.finishedAt && w.type !== 'timer')
    .map(w => ({ w, sets: ((w.items || []).filter(i => i.exerciseId === id).flatMap(i => i.sets || [])).filter(s => s.done && !s.warmup) }))
    .filter(s => s.sets.length).sort((a, b) => a.w.startedAt - b.w.startedAt);
}

function best(sets, kind) {
  const val = s => kind === 'kg' || kind === 'assist' ? U.val(s.kg || 0) : kind === 'reps' ? num(s.reps) : kind === 'sec' ? num(s.sec) : num(s.min);
  let b = null;
  for (const s of sets) {
    if (!b) { b = s; continue; }
    const a = val(s), c = val(b);
    const better = kind === 'assist' ? (a < c || (a === c && num(s.reps) > num(b.reps))) : (a > c || (a === c && num(s.reps) > num(b.reps)));
    if (better) b = s;
  }
  return b;
}
const setText = (s, kind) => kind === 'kg' ? fmt(U.val(s.kg || 0)) + '×' + fmt(num(s.reps)) : kind === 'assist' ? 'help ' + fmt(U.val(s.kg || 0)) + '×' + fmt(num(s.reps)) : kind === 'reps' ? fmt(num(s.reps)) : kind === 'sec' ? fmt(num(s.sec)) + ' s' : fmt(num(s.min)) + ' min';
const pointText = (s, kind) => kind === 'kg' ? U.text(s.kg || 0) + ' × ' + fmt(num(s.reps)) + ' reps' : kind === 'assist' ? U.text(s.kg || 0) + ' help × ' + fmt(num(s.reps)) + ' reps' : kind === 'reps' ? fmt(num(s.reps)) + ' reps' : kind === 'sec' ? fmt(num(s.sec)) + ' seconds' : fmt(num(s.min)) + ' minutes';
const unitOf = kind => ({ kg: U.unit(), assist: U.unit() + ' of help · lower = stronger', reps: 'reps', sec: 'seconds', min: 'minutes' }[kind]);

// "Best so far: 60 kg × 8": the best set of all your workouts (the chart shows only the last 30). '' when there is nothing to say.
function bestLine(ss, kind) {
  const b = best(ss.flatMap(s => s.sets), kind); if (!b) return '';
  const kg = U.text(b.kg || 0), reps = num(b.reps);
  const t = kind === 'kg' ? kg + (reps ? ' × ' + fmt(reps) : '') : kind === 'assist' ? (b.kg === '' || b.kg == null ? '' : kg + ' help' + (reps ? ' × ' + fmt(reps) : '')) : num(b[kind]) ? pointText(b, kind) : '';
  return t ? `<p class="small pg-best">Best so far: <b>${esc(t)}</b></p>` : '';
}

export function progressHTML(x, workouts) {
  const ss = sessionsFor(workouts, x.id);
  if (!ss.length) return '<p class="muted">Do this exercise twice to see your progress.</p>';
  const kind = kindOf(x, ss);
  const val = s => kind === 'kg' || kind === 'assist' ? U.val(s.kg || 0) : kind === 'reps' ? num(s.reps) : kind === 'sec' ? num(s.sec) : num(s.min);
  const pts = ss.slice(-30).map(s => ({ s, b: best(s.sets, kind) })).map(p => ({ ...p, v: val(p.b) }));
  let chart;
  if (pts.length < 2) chart = '<p class="muted">Do this exercise twice to see your progress.</p>';
  else {
    const W = 320, H = 170, L = 38, R = 14, T = 22, B = 26;
    const lo0 = Math.min(...pts.map(p => p.v)), hi0 = Math.max(...pts.map(p => p.v));
    const pad = hi0 === lo0 ? Math.max(1, hi0 * 0.1) : (hi0 - lo0) * 0.15;
    const lo = Math.max(0, lo0 - pad), hi = hi0 + pad;
    const X = i => L + (W - L - R) * (pts.length === 1 ? 0.5 : i / (pts.length - 1));
    const Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const grid = (hi0 === lo0 ? [lo0] : [lo0, (lo0 + hi0) / 2, hi0]).map(v => { const y = Y(v); return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="pg-grid"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" class="pg-ax">${fmt(v)}</text>`; }).join('');
    const line = pts.map((p, i) => `${X(i)},${Y(p.v)}`).join(' ');
    const showAll = pts.length <= 8;
    const dots = pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" class="pg-dot"/>${showAll || i === pts.length - 1 ? `<text x="${X(i)}" y="${Y(p.v) - 9}" text-anchor="middle" class="pg-val">${fmt(p.v)}</text>` : ''}`).join('');
    const hits = pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="22" class="pg-hit" data-pt="${i}" tabindex="0" role="button" aria-label="${esc(day(p.s.w.startedAt) + ': ' + pointText(p.b, kind))}"/>`).join('');
    const last = pts[pts.length - 1];
    chart = `<div class="pgc" data-kind="${kind}"><p class="small muted pg-cap">Best set of each workout · ${unitOf(kind)}</p>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Progress line, ${pts.length} workouts">${grid}<polyline points="${line}" class="pg-line"/>${dots}
        <text x="${L}" y="${H - 6}" class="pg-ax">${esc(day(pts[0].s.w.startedAt))}</text><text x="${W - R}" y="${H - 6}" text-anchor="end" class="pg-ax">${esc(day(last.s.w.startedAt))}</text>${hits}</svg>
      <p class="pg-tip" role="status" data-tip>${esc(day(last.s.w.startedAt))} · ${esc(pointText(last.b, kind))}</p></div>`;
    chart = chart.replace('<div class="pgc"', `<div class="pgc" data-tips='${esc(JSON.stringify(pts.map(p => day(p.s.w.startedAt) + ' · ' + pointText(p.b, kind))))}'`);
  }
  const rows = ss.slice(-5).reverse().map(s => `<li><a class="pg-row" href="#/history/${esc(s.w.id)}"><span class="muted small">${esc(day(s.w.startedAt))}</span><span>${esc(s.sets.map(st => setText(st, kind)).join(', '))}</span><i aria-hidden="true">›</i></a></li>`).join('');
  return `${bestLine(ss, kind)}${chart}<ul class="plain pg-rows">${rows}</ul>`;
}

export function wire(root) {
  root.querySelectorAll('.pgc[data-tips]').forEach(pg => {
    const tips = JSON.parse(pg.dataset.tips), tip = pg.querySelector('[data-tip]');
    const pick = el => { tip.textContent = tips[+el.dataset.pt]; pg.querySelectorAll('.pg-dot').forEach((d, i) => d.classList.toggle('sel', i === +el.dataset.pt)); };
    pg.querySelectorAll('[data-pt]').forEach(el => { el.addEventListener('click', () => pick(el)); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(el); } }); });
  });
}
