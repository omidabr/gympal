// The "Cycle notes" page, opened from History once it is on in Settings.
import { date as dateText } from '../persian.js';
import * as cycle from '../cycle.js';
import * as db from '../db.js';
import * as undo from '../ui/undo.js';
import { keyOf, dateOf } from '../body.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function render(view) {
  if (!await cycle.isOn()) { location.hash = '#/settings'; return; }
  let list = await cycle.all(), kind = 'start';
  const now = keyOf(new Date());
  function draw(day = now, text = '') {
    view.innerHTML = `<p><a href="#/history" class="back" data-back>‹ Back</a></p><h1>Cycle notes</h1>
      <p class="muted">Dates and short notes, only for you. GymPal does not predict anything or change your training from them.</p>
      <div class="card"><label class="pr-kg"><span>Date</span><input class="search by-date" type="date" id="cy-day" value="${day}" max="${now}"></label>
        <div class="chips wrap" role="group" aria-label="What to note">${Object.entries(cycle.KINDS).map(([k, t]) => `<button class="chip${k === kind ? ' on' : ''}" type="button" data-k="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div>
        <input class="search" id="cy-text" maxlength="200" autocomplete="off" placeholder="Note, for example: low energy" aria-label="Note" value="${esc(text)}">
        <button class="btn full" id="cy-add" type="button">Save</button><p class="small" id="cy-msg" role="status"></p></div>
      ${list.length ? `<h2 class="label">Notes</h2><ul class="list cy-l">${list.map(n => `<li><span><b>${esc(dateText(dateOf(n.day), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</b><small class="muted">${esc([n.kind === 'note' ? '' : cycle.KINDS[n.kind], n.text].filter(Boolean).join(' · '))}</small></span><button class="btn-text" type="button" data-del="${esc(n.id)}" aria-label="Delete this note">Delete</button></li>`).join('')}</ul>
        <button class="btn-text" id="cy-all" type="button">Delete all cycle notes</button>` : ''}
      <p class="muted small">They stay on this phone. They are not in anything you share, and a backup asks you first.</p>`;
    const q = s => view.querySelector(s);
    view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; draw(q('#cy-day').value || now, q('#cy-text').value); });
    q('#cy-add').onclick = async () => {
      const d = q('#cy-day').value, t = q('#cy-text').value.trim();
      if (!d || d > now) { q('#cy-msg').textContent = 'Pick a date, today or earlier.'; return; }
      if (kind === 'note' && !t) { q('#cy-msg').textContent = 'Write a short note first.'; return; }
      await cycle.save([...list, { id: db.uid(), day: d, kind, text: t }]); list = await cycle.all(); draw(); undo.notice('Saved');
    };
    view.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      const gone = list.find(n => n.id === b.dataset.del);
      await cycle.save(list.filter(n => n !== gone)); list = await cycle.all(); draw();
      undo.show('Note deleted', async () => cycle.save([...await cycle.all(), gone]));
    });
    if (q('#cy-all')) q('#cy-all').onclick = async () => {
      if (!await undo.confirmDialog({ title: 'Delete all cycle notes?', text: 'They are removed from this phone for good. Backup files you made before keep what was in them.', ok: 'Delete all' })) return;
      await db.remove('settings', cycle.LIST); list = []; draw(); undo.notice('Deleted');
    };
  }
  draw();
}
