// Food data, kept apart from the screens. One small record per day in the settings store, so it is part of the backup:
// id 'foodDay:2026-12-24', value { ticks: { protein: true, … }, protein: [{ g, name? }], meals: { lunch: [entries, see js/foods.js], … } }.
// Local time, a new day starts empty.
import * as db from './db.js';

export const DAY = 'foodDay:';   // js/backup.js keeps the newer copy of these on Restore
export const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export async function getDay(key = today()) {
  const v = (await db.getSetting(DAY + key, null)) || {};
  return { ticks: v.ticks || {}, protein: Array.isArray(v.protein) ? v.protein : [], meals: v.meals || {} };
}
export const saveDay = (v, key = today()) => db.setSetting(DAY + key, v);

// the Food tab is off until it is switched on in Settings
export const isOn = async () => !!(await db.getSetting('foodTab', false));
export async function setOn(on) { await db.setSetting('foodTab', !!on); document.dispatchEvent(new Event('gp-food')); }
