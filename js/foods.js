// The food list, sums and the person's own foods and meals. No screens here. DESIGN.md "Food diary".
// data/foods.json: v = [kcal, protein, carbs, fat] per 100 g and m = household measures; Iranian dishes have lo/hi for one portion (u).
// A diary entry keeps its own copy of the numbers, so a later change to a food never changes an old day:
// { id, f: food id, n: English name, q: how many, u: measure or 'g', lo: [kcal, protein, carbs, fat], hi?: same, only for a range }
import * as db from './db.js';
import { norm } from './data.js';
import * as food from './food.js';

export const KCAL = 0, PROTEIN = 1, CARBS = 2, FAT = 3;
export const MEALS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snacks', 'Snacks']];
export const mealName = id => (MEALS.find(m => m[0] === id) || ['', ''])[1];
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let base, byId = new Map(), farsi = false;
// everything in one list: the person's own foods first, then the app's
export async function load() {
  if (!base) base = fetch('./data/foods.json').then(r => r.json()).catch(e => { base = null; throw e; });
  const [d, own, lang] = await Promise.all([base, myFoods(), db.getSetting('exLang', 'en')]);
  farsi = lang === 'fa';
  const list = [...own.map(f => ({ ...f, own: true })), ...d.foods];
  byId = new Map(list.map(f => [f.id, f]));
  list.forEach(f => { if (!f.key) f.key = norm([f.n, f.fa, f.s].filter(Boolean).join(' ')); });
  return { list, groups: d.groups };
}
export const get = id => byId.get(id);

// the name as HTML: Farsi (with the English name) when the exercise language is Farsi, else English
export function nameHTML(x) {
  const f = byId.get(x.f || x.id), fa = farsi && f && f.fa;
  return fa ? `<b lang="fa" dir="rtl">${esc(fa)}</b>` : `<b>${esc(x.n)}</b>`;
}
export const enUnder = x => { const f = byId.get(x.f || x.id); return farsi && f && f.fa ? '<bdi lang="en">' + esc(x.n) + '</bdi> · ' : ''; };

export function search(list, q) {
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  const rank = f => { const k = ' ' + f.key; return (words.every(w => k.includes(' ' + w)) ? 0 : 2) + (f.key.startsWith(words[0]) || norm(f.fa).startsWith(words[0]) ? 0 : 1); };
  return list.filter(f => words.every(w => f.key.includes(w))).map(f => [rank(f), f]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}

/* ---------- amounts ---------- */
export const inGrams = async () => !!(await db.getSetting('foodGrams', false));
// what this food can be counted in; grams only when asked for (Settings, or the recipe calculator)
export function units(f, grams) {
  if (!f.v) return [f.u];
  const m = (f.m || []).map(x => x[0]);
  return grams || !m.length ? ['g', ...m] : m;
}
export const gramsOf = (f, u) => u === 'g' ? 1 : ((f.m || []).find(x => x[0] === u) || [0, 0])[1];
const scale = (v, k) => v.map(n => n === null ? null : n * k);
export function entry(f, q, u) {
  const e = { id: db.uid(), f: f.id, n: f.n, q, u };
  if (f.v) e.lo = scale(f.v, q * gramsOf(f, u) / 100);
  else { e.lo = scale(f.lo, q); if (f.hi && f.hi.some((n, i) => n !== f.lo[i])) e.hi = scale(f.hi, q); }
  return e;
}
const few = q => ({ 0.25: '¼', 0.5: '½', 0.75: '¾' }[q % 1] ? (q >= 1 ? Math.floor(q) : '') + { 0.25: '¼', 0.5: '½', 0.75: '¾' }[q % 1] : String(Math.round(q * 100) / 100));
// "2 eggs", "1½ glasses (200 ml)", "150 g"
export function amount(q, u) {
  if (u === 'g') return Math.round(q) + ' g';
  if (q <= 1) return few(q) + ' ' + u;
  const [, name, rest] = u.match(/^(.*?)( \(.*| of .*|, .*)?$/);
  const many = /^half /.test(name) ? '× ' + name : /[^aeiou]y$/.test(name) ? name.slice(0, -1) + 'ies' : /half$/.test(name) ? name.slice(0, -1) + 'ves' : /(s|x|ch|sh|tomato|potato)$/.test(name) ? name + 'es' : name + 's';
  return few(q) + ' ' + many + (rest || '');
}

/* ---------- sums ---------- */
export const mid = (e, i) => e.hi ? ((e.lo[i] || 0) + (e.hi[i] || 0)) / 2 : e.lo[i] || 0;
export const sum = (list, i) => list.reduce((n, e) => n + mid(e, i), 0);
export const range = (e, i) => e.hi && Math.round(e.hi[i]) !== Math.round(e.lo[i]) ? Math.round(e.lo[i]) + '–' + Math.round(e.hi[i]) : String(Math.round(e.lo[i] || 0));
export const dayItems = day => MEALS.flatMap(([id]) => day.meals[id] || []);
export const quick = day => day.protein.reduce((n, e) => n + (+e.g || 0), 0);   // the + buttons of the protein counter
export const dayProtein = day => quick(day) + sum(dayItems(day), PROTEIN);
export const showMacros = async () => !!(await db.getSetting('foodMacros', false));
const kcal = n => (Math.round(n / 10) * 10).toLocaleString('en-GB');
// "About 1,850 kcal · carbs 210 g · fat 60 g"; items = entries
export const macroLine = (items, first = 'About') => `${first} ${kcal(sum(items, KCAL))} kcal · carbs ${Math.round(sum(items, CARBS))} g · fat ${Math.round(sum(items, FAT))} g`;
export const hasGaps = items => items.some(e => e.lo.includes(null));   // an own food without calories typed in

/* ---------- own foods, saved meals, often eaten ---------- */
const listOf = async key => { const v = await db.getSetting(key, []); return Array.isArray(v) ? v : []; };
async function saveIn(key, item) {
  const all = await listOf(key), i = all.findIndex(x => x.id === item.id);
  if (i < 0) all.push(item); else all[i] = item;
  await db.setSetting(key, all);
  return item;
}
const dropFrom = async (key, id) => db.setSetting(key, (await listOf(key)).filter(x => x.id !== id));
export const myFoods = () => listOf('myFoods');
export const saveFood = f => saveIn('myFoods', { ...f, id: f.id || 'my-' + db.uid() });
export const removeFood = id => dropFrom('myFoods', id);
export const myMeals = () => listOf('savedMeals');
export const saveMeal = (name, items) => saveIn('savedMeals', { id: db.uid(), name, items: copies(items) });
export const putMeal = m => saveIn('savedMeals', m);
export const removeMeal = id => dropFrom('savedMeals', id);
export const copies = items => items.map(e => ({ ...e, id: db.uid() }));

// the foods eaten most in the last 60 days, each with the amount used last time
export async function often(n = 6) {
  const from = food.DAY + food.today(new Date(Date.now() - 60 * 24 * 3600 * 1000)), seen = new Map();
  const days = (await db.getAll('settings')).filter(s => s.id.startsWith(food.DAY) && s.id >= from).sort((a, b) => a.id < b.id ? -1 : 1);
  for (const d of days) for (const e of Object.values((d.value && d.value.meals) || {}).flat()) {
    if (byId.has(e.f)) seen.set(e.f, { f: byId.get(e.f), times: (seen.get(e.f) || { times: 0 }).times + 1, q: e.q, u: e.u, at: d.id });
  }
  return [...seen.values()].sort((a, b) => b.times - a.times || (a.at < b.at ? 1 : -1)).slice(0, n);
}

// change one meal of one day: reads the saved day first, so nothing added elsewhere is lost
export async function change(date, meal, fn) {
  const day = await food.getDay(date);
  day.meals[meal] = fn(day.meals[meal] || []);
  await food.saveDay(day, date);
  return day;
}
