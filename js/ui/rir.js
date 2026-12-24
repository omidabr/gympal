// "Reps in the tank" (reps in reserve): after a set, note how many more reps you could have done. Off until turned on in Settings.
// Saved on the set as `rir`: 0, 1, 2, 3 or 4 (4 = four or more). Only a note: the app never turns it into advice.
import * as db from '../db.js';

const KEY = 'rirOn';
export const isOn = () => db.getSetting(KEY, false);
export const setOn = on => db.setSetting(KEY, on);
// it makes no sense for a plank or a treadmill
export const fits = x => !!x && !['time', 'min'].includes(x.log || 'wr');
const has = s => typeof s.rir === 'number';
const word = n => (n >= 4 ? '4+' : String(n));
// "2 more in the tank" for one set, '' when nothing was noted
export const text = s => (has(s) ? word(s.rir) + ' more in the tank' : '');
export const short = s => (has(s) ? ' (' + word(s.rir) + ' left)' : '');

// the row of numbers; key = "<exercise index>:<set index>"
export const chipsHTML = (s, key) => `<div class="chips wrap rir-c" role="group" aria-label="Reps in the tank">${[0, 1, 2, 3, 4].map(n => `<button class="chip${s.rir === n ? ' on' : ''}" type="button" data-rir="${n}" data-rk="${key}" aria-pressed="${s.rir === n}">${word(n)}</button>`).join('')}</div>`;
export const rowHTML = (s, si, key) => `<div class="rir"><p class="small">Set ${si + 1}: how many more could you do? <span class="muted">· optional</span></p>${chipsHTML(s, key)}</div>`;
// tap a number to note it, tap it again to clear it
export function tap(s, n) { if (s.rir === n) delete s.rir; else s.rir = n; }
