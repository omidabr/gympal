import * as db from '../db.js';
import { EQUIPMENT } from '../data.js';
import * as plates from '../ui/plates.js';
import * as backup from '../backup.js';

export async function render(view) {
  const saved = (await db.getSetting('myGym', [])) || [];
  const set = new Set(saved);
  const restSec = await db.getSetting('restSeconds', 90), sound = await db.getSetting('restSound', true);
  view.innerHTML = `<p><a href="#/today" class="muted">‹ Back</a></p><h1>Settings</h1>
    <div class="card"><b>My gym</b>
      <p class="muted">Tick what your gym has. In Exercises, the "My gym" chip shows those first. The rest stays one tap away.</p>
      <div id="eq">${EQUIPMENT.map(e => `<label class="check"><input type="checkbox" value="${e}" ${set.has(e) ? 'checked' : ''}> ${e === 'Other' ? 'Other (balls, bands, bars…)' : e}</label>`).join('')}</div>
    </div>
    <div class="card"><b>Rest between sets</b>
      <div class="chips wrap" id="rest">${[60, 90, 120, 180].map(n => `<button class="chip${restSec === n ? ' on' : ''}" data-s="${n}">${n < 120 ? n + ' s' : n / 60 + ' min'}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="snd" ${sound ? 'checked' : ''}> Beep when rest is over</label></div>
    <div class="card"><b>Bar and plates</b><div id="pl"></div></div>
    <div class="card"><b>Backup</b>
      <p class="muted">Your workouts and plans live only on this phone. Save a backup file now and then, and keep it somewhere safe (Drive, email to yourself). You can restore it on this or a new phone.</p>
      <p class="muted small" id="bk-last"></p>
      <button class="btn full" id="bk-now">Back up now</button>
      <button class="btn ghost full" id="bk-restore">Restore from a backup file</button>
      <input type="file" id="bk-file" accept=".json,application/json" hidden>
      <p class="small" id="bk-msg" role="status"></p></div>
    <p class="muted small" id="off"></p>`;
  plates.mount(view.querySelector('#pl'));
  view.querySelector('#rest').addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    await db.setSetting('restSeconds', +b.dataset.s);
    view.querySelectorAll('#rest .chip').forEach(c => c.classList.toggle('on', c === b));
  });
  view.querySelector('#snd').addEventListener('change', e => db.setSetting('restSound', e.target.checked));
  view.querySelector('#eq').addEventListener('change', async () => {
    const v = [...view.querySelectorAll('#eq input:checked')].map(i => i.value);
    await db.setSetting('myGym', v);
  });
  const lastEl = view.querySelector('#bk-last'), msg = view.querySelector('#bk-msg');
  const paintLast = async () => { const t = await db.getSetting('lastBackup', 0); lastEl.textContent = t ? 'Last backup: ' + new Date(t).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }) : 'No backup yet.'; };
  paintLast();
  view.querySelector('#bk-now').onclick = async () => { msg.textContent = ''; try { if (await backup.download()) { msg.textContent = 'Backup saved. Look in your Downloads (or the share sheet on iPhone).'; paintLast(); } } catch (e) { msg.textContent = 'Could not save the backup. ' + e.message; } };
  const file = view.querySelector('#bk-file');
  view.querySelector('#bk-restore').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    try { const r = await backup.restore(f); msg.textContent = 'Restored: ' + r.workouts + ' workouts, ' + r.plans + ' plans, ' + r.notes + ' notes' + (r.skipped ? ' (' + r.skipped + ' already here and newer, left as they are)' : '') + '. Close and reopen the app to see everything.'; }
    catch (e) { msg.textContent = e.message; }
  };
  try {
    const n = (await (await caches.open('gympal-photos-v1')).keys()).length;
    view.querySelector('#off').textContent = 'Saved for offline: the app, the exercise list and ' + n + ' photos you have looked at.';
  } catch (e) { view.querySelector('#off').textContent = ''; }
}
