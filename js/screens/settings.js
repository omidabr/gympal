import * as db from '../db.js';
import { EQUIPMENT } from '../data.js';

export async function render(view) {
  const saved = (await db.getSetting('myGym', [])) || [];
  const set = new Set(saved);
  view.innerHTML = `<p><a href="#/today" class="muted">‹ Back</a></p><h1>Settings</h1>
    <div class="card"><b>My gym</b>
      <p class="muted">Tick what your gym has. In Exercises, the "My gym" chip shows those first. The rest stays one tap away.</p>
      <div id="eq">${EQUIPMENT.map(e => `<label class="check"><input type="checkbox" value="${e}" ${set.has(e) ? 'checked' : ''}> ${e === 'Other' ? 'Other (balls, bands, bars…)' : e}</label>`).join('')}</div>
    </div>
    <p class="muted small" id="off"></p>`;
  view.querySelector('#eq').addEventListener('change', async () => {
    const v = [...view.querySelectorAll('#eq input:checked')].map(i => i.value);
    await db.setSetting('myGym', v);
  });
  try {
    const n = (await (await caches.open('gympal-photos-v1')).keys()).length;
    view.querySelector('#off').textContent = 'Saved for offline: the app, the exercise list and ' + n + ' photos you have looked at.';
  } catch (e) { view.querySelector('#off').textContent = ''; }
}
