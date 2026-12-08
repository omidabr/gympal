// The general timer (Countdown + Stopwatch) in a sheet, so it opens over any screen, also in the middle of a workout.
// The page underneath stays as it is. It is the same timer as the Timer page: one saved state, so it keeps running
// when the sheet closes, and it still beeps at zero (js/screens/timer.js).
import * as timer from '../screens/timer.js';
import * as rest from './rest.js';

const sheet = document.getElementById('tsheet');
const scrim = document.getElementById('tscrim');
const body = document.getElementById('tsheet-body');

export const isOpen = () => !sheet.hidden;
export async function open() {
  rest.unlock();  // a tap: lets iPhone play the beep later
  sheet.hidden = scrim.hidden = false;
  await timer.render(body, { sheet: true });
}
export function close() {
  if (sheet.hidden) return;
  sheet.hidden = scrim.hidden = true;
  timer.leave();
  body.innerHTML = '';
}
scrim.addEventListener('click', close);
// any button with data-open-timer opens it (workout header, floating button)
document.addEventListener('click', e => { const b = e.target.closest('[data-open-timer]'); if (b) { e.preventDefault(); open(); } });
