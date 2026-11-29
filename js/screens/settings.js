import * as db from '../db.js';
import { EQUIPMENT } from '../data.js';
import * as plates from '../ui/plates.js';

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
  try {
    const n = (await (await caches.open('gympal-photos-v1')).keys()).length;
    view.querySelector('#off').textContent = 'Saved for offline: the app, the exercise list and ' + n + ' photos you have looked at.';
  } catch (e) { view.querySelector('#off').textContent = ''; }
}
