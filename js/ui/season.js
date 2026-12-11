// Christmas look (DESIGN.md "Seasonal look"): on by itself from Dec 1 to Jan 31 every year, off the rest of the year.
// Settings → "Christmas look" turns it off (setting `seasonLook`, default on). Never on the workout or timer screens' colours.
import * as db from '../db.js';

export function inSeason(d = new Date()) { const m = d.getMonth(); return m === 11 || m === 0; }

let on = false;
export const active = () => on;

export async function apply() {
  on = inSeason() && await db.getSetting('seasonLook', true) !== false;
  document.documentElement.classList.toggle('xmas', on);
  placeSnow();
  return on;
}

// "Hi Omid" changes on a few days only
export function greeting(name, d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  if (on && m === 11 && day >= 24 && day <= 26) return `Merry Christmas, ${name}`;
  if (on && ((m === 11 && day === 31) || (m === 0 && day <= 6))) return `Happy New Year, ${name}`;
  if (on && m === 11 && day >= 27) return `Happy holidays, ${name}`;
  return `Hi ${name}`;
}

// a thin string of lights across the top of Home: drawn, no picture file
export function garland() {
  if (!on) return '';
  const cols = ['r', 'g', 'y'], y = x => 3 + 15 * Math.abs(Math.sin(Math.PI * x / 170));   // two loose swags
  let wire = '', bulbs = '';
  for (let x = 0; x <= 340; x += 5) wire += `${x ? 'L' : 'M'}${x} ${y(x).toFixed(1)} `;
  for (let i = 0; i < 12; i++) {
    const x = 14 + i * 28.5;
    bulbs += `<g transform="translate(${x.toFixed(1)} ${y(x).toFixed(1)})"><rect x="-1.5" y="0" width="3" height="3" class="cap"/><ellipse cx="0" cy="7" rx="3.4" ry="4.8" class="b-${cols[i % 3]}"/></g>`;
  }
  return `<svg class="xm-garland" viewBox="0 0 340 34" preserveAspectRatio="none" aria-hidden="true"><path d="${wire}" class="wire"/>${bulbs}</svg>`;
}

// light snow on every page, behind the cards (taps go through), none with "reduce motion"
function placeSnow() {
  let el = document.getElementById('xm-snow');
  const want = on && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!want) { if (el) el.remove(); return; }
  if (el) return;
  document.body.insertAdjacentHTML('afterbegin', snow());
}
function snow() {
  let s = '';
  for (let i = 0; i < 22; i++) {
    const left = (i * 37 + 11) % 100, size = 3 + (i % 4), dur = 9 + (i * 7) % 9, delay = -((i * 13) % 17);
    s += `<i style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></i>`;
  }
  return `<div class="xm-snow" id="xm-snow" aria-hidden="true">${s}</div>`;
}

// a green ribbon with a bow down the main card, like a wrapped present (sits behind the text and buttons)
export function ribbon() {
  if (!on) return '';
  return `<span class="xm-ribbon" aria-hidden="true"><svg class="xm-bow" viewBox="0 0 64 40"><path d="M32 20 C 22 4, 4 2, 6 14 C 8 24, 22 24, 32 20 Z M32 20 C 42 4, 60 2, 58 14 C 56 24, 42 24, 32 20 Z" class="loop"/><path d="M28 22 L 20 38 L 26 35 L 29 39 L 31 23 Z M36 22 L 44 38 L 38 35 L 35 39 L 33 23 Z" class="tail"/><rect x="27" y="15" width="10" height="10" rx="3" class="knot"/></svg></span>`;
}
