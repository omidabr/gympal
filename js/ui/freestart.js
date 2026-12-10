// Free workout from Home, the Start sheet or the phone shortcut: pick the moves first, then start.
// If a workout is already open, ask first instead of quietly opening it.
import * as workout from '../screens/workout.js';
import * as data from '../data.js';
import * as rest from './rest.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const toWorkout = () => { if (location.hash === '#/workout') dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = '#/workout'; };

// "continue" | "new" | null (closed)
function askOpen(w, d) {
  return new Promise(res => {
    const name = (w.type === 'plan' && data.planDayName(w.name)) || w.name;
    const sets = workout.summary(w).sets;
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
      <section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-labelledby="fo-t">
        <div class="sheet-head"><h2 id="fo-t">A workout is still open</h2><button class="btn ghost" id="fo-close">Close</button></div>
        <p class="muted">You have <b>${esc(name)}</b> open${sets ? ` with ${sets} set${sets === 1 ? '' : 's'} done` : ', with no sets ticked yet'}.</p>
        <button class="btn full" id="fo-cont" type="button">Continue ${esc(name)}</button>
        <button class="btn ghost full" id="fo-new" type="button">${sets ? 'Finish it and start a new one' : 'Close it and start a new one'}</button>
        <p class="muted small">${sets ? 'It is saved to History with the sets you ticked.' : 'Nothing was ticked, so nothing is saved.'}</p>
      </section>`;
    document.body.appendChild(wrap);
    const done = v => { wrap.remove(); res(v); };
    wrap.querySelector('.scrim').onclick = () => done(null);
    wrap.querySelector('#fo-close').onclick = () => done(null);
    wrap.querySelector('#fo-cont').onclick = () => done('continue');
    wrap.querySelector('#fo-new').onclick = () => done('new');
  });
}

export async function freeWorkout() {
  const [w, d] = await Promise.all([workout.getActive(), data.load()]);
  if (w) {
    const c = await askOpen(w, d);
    if (!c) return;
    if (c === 'continue') { toWorkout(); return; }
  }
  // the open workout is closed only once the new one really starts (closing the picker keeps it)
  workout.openMultiPicker(d, async picked => {
    rest.unlock();
    const cur = await workout.getActive();
    if (cur) await workout.closeForNew(cur);
    await workout.startFree(picked);
    toWorkout();
  });
}
