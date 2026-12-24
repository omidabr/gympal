// "My energy need" (#/food/energy): a daily range in kcal, and the goal the person picks. Off until switched on in Settings (`foodEnergy`).
// DESIGN.md "Calories, energy need and goal". Always a range, never a single number, and never for losing weight fast.
import * as db from '../db.js';

export const isOn = async () => !!(await db.getSetting('foodEnergy', false));

// Resting energy: Mifflin and others 1990, made with 498 people aged 19 to 78.
export const AGES = [19, 78];
export const resting = ({ sex, kg, cm, age }) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'm' ? 5 : -161);
// Physical activity levels: FAO/WHO/UNU, Human energy requirements, table 5.3.
export const ACT = [
  ['light', 'Mostly sitting', 'Desk work or study, little sport', 1.40, 1.69],
  ['active', 'Active', 'On your feet at work, or about an hour of exercise most days', 1.70, 1.99],
  ['hard', 'Very active', 'Heavy physical work or hours of sport every day', 2.00, 2.40],
];
export const GOALS = [['keep', 'Keep my weight', ''], ['build', 'Build muscle', 'A little more food'], ['lose', 'Lose weight slowly', 'A little less food']];
// Build: 360 to 480 kcal more (1,500 to 2,000 kJ, Slater and others 2019). Lose: 500 less, under the NHS's "around 600",
// and never below 1,200 (women) or 1,500 (men), the lowest levels in the AHA/ACC/TOS guideline (Jensen and others 2014).
const PLUS = [360, 480], LESS = 500, FLOOR = { f: 1200, m: 1500 };

const r50 = n => Math.round(n / 50) * 50;
export const ready = v => ['f', 'm'].includes(v.sex) && v.age > 0 && v.cm >= 120 && v.cm <= 230 && v.kg >= 30 && v.kg <= 250 && ACT.some(a => a[0] === v.act);
// → { lo, hi } or { stop: why there is no number }
export function need(v) {
  if (v.age < 18) return { stop: 'This page is only for adults. If you have a question about food or your weight, ask a doctor.' };
  if (v.age < AGES[0] || v.age > AGES[1]) return { stop: 'The formula was made with people aged 19 to 78, so there is no number for your age here. A doctor or dietitian can help.' };
  const a = ACT.find(x => x[0] === v.act), rest = resting(v);
  let lo = rest * a[3], hi = rest * a[4];
  if (v.goal === 'build') { lo += PLUS[0]; hi += PLUS[1]; }
  if (v.goal === 'lose') {
    if (v.kg / (v.cm / 100) ** 2 < 18.5) return { stop: 'Your weight is already low for your height, and losing more can harm you. Please talk to a doctor.' };
    lo = Math.max(lo - LESS, FLOOR[v.sex]); hi -= LESS;
    if (hi - lo < 100) return { stop: 'Eating less than you need now would be too little food for you. Please talk to a doctor or dietitian before you try to lose weight.' };
  }
  return { lo: r50(lo), hi: r50(hi) };
}
const text = n => n.lo.toLocaleString('en-GB') + ' to ' + n.hi.toLocaleString('en-GB');

const year = () => new Date().getFullYear();
async function saved() {
  const v = (await db.getSetting('energyMe', null)) || {}, kg = parseFloat(await db.getSetting('bodyKg', ''));
  return { goal: 'keep', ...v, age: v.age ? v.age + year() - (v.ageIn || year()) : v.age, kg: kg > 0 ? kg : v.kg };   // the weight in Settings wins
}
// "2,400 to 2,900" for the diary, or '' when it is off or there is no number
export async function mine() {
  if (!await isOn()) return '';
  const v = await saved(), n = ready(v) ? need(v) : { stop: 1 };
  return n.stop ? '' : text(n);
}

export async function render(view) {
  const v = await saved();
  const opts = (key, list) => `<div class="wl-opts" role="radiogroup">${list.map(([k, t, s]) => `<button type="button" class="wl-opt" role="radio" data-k="${key}" data-v="${k}"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</button>`).join('')}</div>`;
  const field = (k, label, unit) => `<label class="pr-kg fd-f"><span>${label}</span><input class="search" data-n="${k}" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="${unit}" value="${v[k] || ''}"></label>`;
  view.innerHTML = `<p><a href="#/food" class="back" data-back>‹ Back</a></p><h1>My energy need</h1>
    <p class="fd-warn"><span class="warn-i" aria-hidden="true">⚠</span> <b>Not for everyone.</b> Don't use this page if you are under 18, pregnant or breastfeeding, or if you have or had an eating disorder. With an illness, or medicine for diabetes, ask your doctor first.</p>
    <p class="fd-sum" id="en-out" role="status"></p>
    <h2 class="label">About you</h2>
    <div class="chips wrap" role="radiogroup" aria-label="Sex"><button class="chip" type="button" role="radio" data-k="sex" data-v="f">Woman</button><button class="chip" type="button" role="radio" data-k="sex" data-v="m">Man</button></div>
    <p class="muted small">The formula only has these two versions.</p>
    ${field('age', 'Age', 'years')}${field('cm', 'Height, cm', 'cm')}${field('kg', 'Weight, kg', 'kg')}
    <h2 class="label">A normal day</h2>${opts('act', ACT)}
    <h2 class="label">My goal</h2>${opts('goal', GOALS)}
    <p class="muted small">It is an estimate from a formula, so your real need can be higher or lower. Everything here stays on this phone.</p>
    <details class="sec credits"><summary>Sources</summary><div class="small muted"><ul class="plain">
      <li><a href="https://pubmed.ncbi.nlm.nih.gov/2305711/" target="_blank" rel="noopener">Mifflin and others, 1990: energy need at rest</a></li>
      <li><a href="https://www.fao.org/4/Y5686e/y5686e07.htm" target="_blank" rel="noopener">FAO, WHO and UNU: activity levels</a></li>
      <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6710320/" target="_blank" rel="noopener">Slater and others, 2019: 360 to 480 kcal more to build muscle, a careful start and not yet proven</a></li>
      <li><a href="https://www.nhs.uk/better-health/lose-weight/calorie-counting/" target="_blank" rel="noopener">NHS: around 600 kcal less a day to lose weight. GymPal uses 500</a></li>
      <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/table/T4" target="_blank" rel="noopener">US guideline for weight loss: not below 1,200 kcal for women and 1,500 for men here</a></li></ul></div></details>`;
  const out = view.querySelector('#en-out');
  const paint = () => {
    view.querySelectorAll('[data-k]').forEach(b => { const on = v[b.dataset.k] === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    if (!ready(v)) { out.innerHTML = '<small>Fill in the fields to see your range.</small>'; return; }
    const n = need(v);
    out.innerHTML = n.stop ? n.stop : `<b>About ${text(n)} kcal a day</b><small>${{ keep: 'To keep your weight', build: 'A little more than you need now, together with strength training', lose: 'About 500 less than you need now. That is slow on purpose' }[v.goal]}</small>`;
  };
  const inSettings = await db.getSetting('bodyKg', '');
  const keep = () => { paint(); return db.setSetting('energyMe', { ...v, ageIn: year() }); };
  view.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { v[b.dataset.k] = b.dataset.v; keep(); });
  view.querySelectorAll('[data-n]').forEach(i => i.addEventListener('input', () => { v[i.dataset.n] = parseFloat(i.value.replace(',', '.')) || 0; keep();
    if (i.dataset.n === 'kg' && inSettings && v.kg >= 25 && v.kg <= 300) db.setSetting('bodyKg', String(Math.round(v.kg * 10) / 10));   // one weight in the app, not two
  }));
  paint();
}
