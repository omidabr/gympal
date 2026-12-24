// "My body" (off until turned on in Settings): body weight and measurements, one record per day.
// Saved as settings records `body:<yyyy-mm-dd>` = { kg, arm, chest, waist, thigh }, every field optional. Kilos and centimetres.
import * as db from './db.js';

export const DAY = 'body:';
export const FIELDS = { kg: ['Weight', 'kg', 25, 300], waist: ['Waist', 'cm', 30, 250], chest: ['Chest', 'cm', 30, 250], arm: ['Upper arm', 'cm', 10, 100], thigh: ['Thigh', 'cm', 20, 150] };
export const isOn = () => db.getSetting('bodyPage', false);
export const setOn = on => db.setSetting('bodyPage', on);
export const keyOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const dateOf = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };

// every day with something in it, oldest first: [{ day, kg, … }]
export async function all() {
  return (await db.getAll('settings')).filter(s => s.id.startsWith(DAY) && s.value && Object.keys(FIELDS).some(f => s.value[f] > 0))
    .map(s => ({ day: s.id.slice(DAY.length), ...s.value })).sort((a, b) => (a.day < b.day ? -1 : 1));
}
// a typed number inside its limits, rounded to 0.1; null when it is not one
export function read(field, typed) {
  const v = parseFloat(String(typed).replace(',', '.')), [, , lo, hi] = FIELDS[field];
  return v >= lo && v <= hi ? Math.round(v * 10) / 10 : null;
}
export async function save(day, entry) {
  await db.setSetting(DAY + day, entry);
  // the newest weight is also the one in Settings (calories, protein range)
  const last = (await all()).filter(e => e.kg).pop();
  if (last && last.day === day && entry.kg) await db.setSetting('bodyKg', String(entry.kg));
}
export const remove = day => db.setSetting(DAY + day, null);

// average of each Monday-to-Sunday week: [{ from: Date, value }]
export function weekly(list, field) {
  const weeks = new Map();
  for (const e of list) {
    if (!e[field]) continue;
    const d = dateOf(e.day); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    const w = weeks.get(d.getTime()) || []; w.push(e); weeks.set(d.getTime(), w);
  }
  return [...weeks.values()].map(w => ({ at: w.reduce((n, e) => n + dateOf(e.day).getTime(), 0) / w.length, value: w.reduce((n, e) => n + e[field], 0) / w.length }));
}
