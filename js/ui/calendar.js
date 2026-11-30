// "Add to calendar" for a plan: pick a weekday, start time and length for each day, then save a .ics file.
import * as db from '../db.js';
import * as ics from '../ics.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FALLBACK = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [1, 2, 3, 4, 5, 6, 0] };
const ORDER = [1, 2, 3, 4, 5, 6, 0];   // Monday first
const REMIND = [[0, 'No reminder'], [10, '10 minutes before'], [30, '30 minutes before'], [60, '1 hour before']];
const LENGTHS = [30, 45, 60, 75, 90, 120];

function fileOf(plan, d, rows, remind) {
  const text = ics.build(plan, d, rows, remind);
  return new File([text], 'gympal-' + (plan.name || 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.ics', { type: 'text/calendar' });
}
function download(file) {
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function openSheet(plan, d) {
  const key = 'calendar-' + plan.id, saved = (await db.getSetting(key, null)) || {};
  const def = FALLBACK[Math.min(7, Math.max(1, plan.days.length))] || [];
  const rows = plan.days.map((day, i) => {
    const s = (saved.rows || [])[i], w = ics.weekdayIn(day.name);
    return s || { day: w >= 0 ? w : (def[i] ?? -1), time: '18:00', mins: 75 };
  });
  let remind = saved.remind ?? 30;
  const wrap = document.createElement('div');
  const canShare = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'a.ics', { type: 'text/calendar' })] }));
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet cal" style="z-index:41;padding-bottom:24px;max-height:88vh;overflow:auto" role="dialog" aria-modal="true" aria-label="Add to calendar">
    <div class="sheet-head"><h2>Add to calendar</h2></div>
    <p class="muted small">Pick a weekday, time and length for each day. Every day becomes an event that repeats every week.</p>
    ${plan.days.map((day, i) => `<div class="cal-day"><b>${esc(ics.eventTitle(day.name, i))}</b>
      <div class="cal-f"><label><span class="small muted">Day</span><select data-f="day" data-i="${i}"><option value="-1"${rows[i].day < 0 ? ' selected' : ''}>Don't add</option>${ORDER.map(n => `<option value="${n}"${rows[i].day === n ? ' selected' : ''}>${ics.WEEKDAYS[n]}</option>`).join('')}</select></label>
      <label><span class="small muted">Start</span><input type="time" data-f="time" data-i="${i}" value="${rows[i].time}"></label>
      <label><span class="small muted">Length</span><select data-f="mins" data-i="${i}">${LENGTHS.map(n => `<option value="${n}"${rows[i].mins === n ? ' selected' : ''}>${n} min</option>`).join('')}</select></label></div></div>`).join('')}
    <label class="cal-r"><span class="small muted">Reminder</span><select id="cal-remind">${REMIND.map(([n, t]) => `<option value="${n}"${remind === n ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <button class="btn full" type="button" id="cal-save">${canShare ? 'Share or save the calendar file' : 'Download the calendar file'}</button>
    ${canShare ? '<button class="linkbtn" type="button" id="cal-dl">Download it instead</button>' : ''}
    <p class="muted small" id="cal-msg" role="status">Open the file to add the events to Google Calendar or your phone's calendar.</p></section>`;
  document.body.appendChild(wrap);
  const $ = s => wrap.querySelector(s);
  $('.scrim').onclick = () => wrap.remove();
  wrap.querySelectorAll('[data-f]').forEach(el => el.onchange = () => {
    const r = rows[+el.dataset.i]; r[el.dataset.f] = el.dataset.f === 'time' ? (el.value || '18:00') : +el.value;
  });
  $('#cal-remind').onchange = e => { remind = +e.target.value; };
  const make = async () => {
    if (!rows.some(r => r.day >= 0)) { $('#cal-msg').textContent = 'Pick a weekday for at least one day.'; return null; }
    await db.setSetting(key, { rows, remind });
    return fileOf(plan, d, rows, remind);
  };
  $('#cal-save').onclick = async () => {
    const f = await make(); if (!f) return;
    if (canShare) { try { await navigator.share({ files: [f], title: 'GymPal training days' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    download(f);
  };
  if ($('#cal-dl')) $('#cal-dl').onclick = async () => { const f = await make(); if (f) download(f); };
}
