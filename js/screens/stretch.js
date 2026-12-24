// Stretching: two ready routines (5 and 10 minutes) for after training or before bed, from a row in Plans.
// They run on the interval timer (js/screens/interval.js): 30 s in each stretch, 10 s to change position, with a picture.
import * as data from '../data.js';
import * as db from '../db.js';
import * as rest from '../ui/rest.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const WORK = 30, CHANGE = 10;
// [exercise id, sides]; two sides = one round each
export const ROUTINES = {
  5: [['Calf_Stretch_Hands_Against_Wall', 2], ['Kneeling_Hip_Flexor', 2], ['Seated_Forward_Fold', 1], ['Knee_Across_The_Body', 2], ['Childs_Pose', 1]],
  10: [['Calf_Stretch_Hands_Against_Wall', 2], ['Kneeling_Hip_Flexor', 2], ['Thread_The_Needle', 2], ['Childs_Pose', 1], ['Seated_Forward_Fold', 1], ['Hamstring_Stretch', 2], ['Knee_Across_The_Body', 2], ['Reclined_Butterfly', 1], ['Belly_Breathing', 1], ['Relaxation_Breathing', 1]],
};

export async function render(view, which) {
  const d = await data.load(), n = ROUTINES[which] ? +which : 5, list = ROUTINES[n], L = data.langAttr();
  view.innerHTML = `<div id="stretch"><p><a href="#/plans" class="back" data-back>‹ Back</a></p><h1>Stretching</h1>
    <p><b>Go slowly, and only until you feel a mild pull. It must not hurt.</b></p>
    <p class="muted small">For after training or before bed, when your muscles are warm. Keep breathing and don't bounce. If you have an injury or a joint problem, ask a doctor or physiotherapist first.</p>
    <div class="chips" role="group" aria-label="How long">${Object.keys(ROUTINES).map(k => `<button class="chip${+k === n ? ' on' : ''}" type="button" data-n="${k}" aria-pressed="${+k === n}">${k} minutes</button>`).join('')}</div>
    <p class="muted small">${WORK} seconds each, ${CHANGE} seconds to change position. You need a wall and a mat${n === 10 ? ', a towel and a few pillows' : ''}.</p>
    <ol class="plan-items">${list.map(([id, sides]) => { const x = d.byId.get(id); return `<li><a href="#/ex/${encodeURIComponent(id)}" data-hold="ex" data-id="${esc(id)}"><b${L}>${esc(x.name)}</b><small>${sides === 2 ? WORK + ' s on each side' : WORK + ' s'}</small></a></li>`; }).join('')}</ol>
    <button class="btn full" type="button" id="st-go">Start</button></div>`;
  for (const [id] of list) new Image().src = `./img/ex/${encodeURIComponent(id)}/0.jpg`;   // loaded now, so they are there without signal later (sw.js keeps them)
  view.querySelectorAll('[data-n]').forEach(b => b.onclick = () => render(view, b.dataset.n));
  view.querySelector('#st-go').onclick = async () => {
    rest.unlock();
    const ids = list.flatMap(([id, sides]) => (sides === 2 ? [id + ':first', id + ':other'] : [id]));
    await db.setSetting('intervalPending', { type: 'tabata', title: 'Stretching · ' + n + ' minutes', speech: await db.getSetting('timerSpeech', true), cfg: { rounds: ids.length, work: WORK, rest: CHANGE, sets: 1, ids } });
    location.hash = '#/interval/tabata';
  };
}
