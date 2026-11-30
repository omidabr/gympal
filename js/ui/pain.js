// "Felt pain?" note on an exercise in a workout. Only a note for the person: never blocks an exercise, never guesses a cause.
import * as db from '../db.js';

export const AREAS = ['Knee', 'Lower back', 'Upper back', 'Shoulder', 'Elbow', 'Wrist', 'Hip', 'Neck', 'Other'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const ICON = '<svg class="pain-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/></svg>';

// the pain note from the most recent finished session of this exercise (null = that session had no flag)
export function lastPain(workouts, exerciseId, exceptId) {
  const rows = workouts.filter(w => w.id !== exceptId && w.finishedAt && w.type !== 'timer').sort((a, b) => b.startedAt - a.startedAt);
  for (const w of rows) {
    const it = (w.items || []).find(i => i.exerciseId === exerciseId);
    if (it) return it.pain || null;
  }
  return null;
}
const what = p => p.area === 'Other' ? 'discomfort noted' : p.area.toLowerCase() + ' discomfort';
// one grey line with an amber icon; "See alternatives" opens the swipe-to-alternatives view of the exercise page
export function lineHTML(p, exerciseId, link = true) {
  if (!p) return '';
  return `<p class="pain-line small muted">${ICON}<span>Last time: ${esc(what(p))}${p.note ? ' (' + esc(p.note) + ')' : ''}${link ? ` · <a href="#/ex/${encodeURIComponent(exerciseId)}/alt">See alternatives</a>` : ''}</span></p>`;
}
export function buttonHTML(it) {
  return `<button class="linkbtn pain-b" type="button" data-pain>${it.pain ? ICON + 'Felt pain: ' + esc(it.pain.area) + ' · Edit' : 'Felt pain?'}</button>`;
}

export async function openSheet(it, name, onDone) {
  const seen = await db.getSetting('painNoteSeen', false);
  let area = it.pain ? it.pain.area : '';
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Felt pain">
    <div class="sheet-head"><h2>Felt pain?</h2></div>
    <p class="muted small">Where? A note for ${esc(name)} in today's workout.</p>
    <div class="chips wrap" id="pn-areas">${AREAS.map(a => `<button class="chip${a === area ? ' on' : ''}" type="button" data-a="${a}" style="min-height:48px">${a}</button>`).join('')}</div>
    <input class="search" id="pn-note" maxlength="80" placeholder="Short note (optional)" aria-label="Short note" value="${esc(it.pain ? it.pain.note || '' : '')}" style="margin-top:12px">
    ${seen ? '' : '<p class="small pain-first">This is just a note for you. If pain keeps coming back, talk to a doctor or physiotherapist.</p>'}
    <div class="dlg-b"><button class="btn ghost" type="button" id="pn-clear" ${it.pain ? '' : 'hidden'}>Remove note</button><button class="btn" type="button" id="pn-save" ${area ? '' : 'disabled'}>Save</button></div></section>`;
  document.body.appendChild(wrap);
  const $ = s => wrap.querySelector(s), close = () => wrap.remove();
  $('.scrim').onclick = close;
  wrap.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    area = b.dataset.a; wrap.querySelectorAll('[data-a]').forEach(c => c.classList.toggle('on', c === b)); $('#pn-save').disabled = false;
  });
  $('#pn-save').onclick = async () => {
    if (!area) return;
    it.pain = { area, note: $('#pn-note').value.trim().slice(0, 80), at: Date.now() };
    if (!seen) await db.setSetting('painNoteSeen', true);
    close(); onDone();
  };
  $('#pn-clear').onclick = () => { delete it.pain; close(); onDone(); };
}
