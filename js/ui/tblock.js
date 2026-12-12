// Timer blocks in a workout (finishers such as "AMRAP 8 min"): a box after the exercises.
// Open it to see the moves, then Start timer opens the interval timer; when it ends, the result is saved on this workout
// (not as a separate timer in History). See DESIGN.md "Timer blocks in a plan day".
import * as db from '../db.js';
import * as data from '../data.js';
import * as rest from './rest.js';
import * as pd from '../plans-data.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0');

// the timer blocks this workout shows (the short version keeps only the ones marked short)
export const visible = w => (w.timers || []).map((t, ti) => ({ t, ti })).filter(x => !w.tShort || x.t.short);

export const resultText = (t) => { const r = t.result; if (!r) return ''; return (r.completed ? 'Done' : 'Stopped') + ' · ' + mmss(r.seconds) + (t.type === 'amrap' && r.rounds != null ? ' · ' + r.rounds + ' round' + (r.rounds === 1 ? '' : 's') : ''); };

export function boxesHTML(w, openTi, run) {
  const L = w.timers && w.timers.some(t => t.trMoves) ? data.langAttr() : '';
  return visible(w).map(({ t, ti }) => {
    const open = ti === openTi, running = run && run.from && run.from.w === w.id && run.from.ti === ti, c = t.cfg || {};
    const status = running ? '<span class="small tb-run">Running</span>' : t.result ? (t.result.completed ? '<span class="chk" aria-label="Done">✓</span>' : `<span class="muted small">${esc(resultText(t))}</span>`) : `<span class="muted small">${esc(pd.timerLine(t))}</span>`;
    const body = !open ? '' : `<div class="box-body">
      <p class="small muted">${esc(pd.timerLine(t))} · about ${Math.max(1, Math.round(pd.timerSecs(t) / 60))} min</p>
      ${(c.moves || []).length ? `<ol class="tb-moves"${L}>${c.moves.map(m => `<li>${esc(data.moveName(m))}</li>`).join('')}</ol>` : ''}
      ${c.note ? `<p class="small"${L}>${esc(c.note)}</p>` : ''}
      ${t.result ? `<p class="small muted">Result: ${esc(resultText(t))}</p>` : ''}
      ${running ? `<a class="btn full" href="#/interval/${esc(t.type)}">Open the timer</a>`
        : `<button class="btn full" data-tstart="${ti}"${run ? ' disabled' : ''}>${t.result ? 'Do it again' : 'Start this timer'}</button>${run ? '<p class="muted small">Another timer is running. End it first.</p>' : ''}`}
    </div>`;
    return `<section class="box tbox${open ? ' open' : ''}${t.result && t.result.completed ? ' isdone' : ''}" data-ti="${ti}">
      <button class="box-head" data-topen="${ti}" aria-expanded="${open}"><span class="num" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 3h6"/></svg></span><span class="nm"${L}>${esc(t.name || 'Timer')}</span>${status}</button>${body}</section>`;
  }).join('');
}

// start the interval timer for block ti of workout w
export async function start(w, ti) {
  const t = w.timers[ti]; if (!t) return;
  rest.unlock();
  await db.setSetting('intervalPending', { type: t.type, cfg: JSON.parse(JSON.stringify(t.cfg || {})), speech: await db.getSetting('timerSpeech', true), from: { w: w.id, ti }, name: t.name || '', trMoves: !!t.trMoves });
  location.hash = '#/interval/' + t.type;
}

// the interval timer ended: keep the result on the workout's block
export async function saveResult(from, result) {
  const w = await db.get('workouts', from.w).catch(() => null);
  if (!w || !w.timers || !w.timers[from.ti]) return false;
  w.timers[from.ti].result = result; await db.put('workouts', w); return true;
}
