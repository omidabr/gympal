// Weights in kilos or pounds (Settings > "Weights in", kilos unless changed). Everything is SAVED in kilos;
// this file only turns a saved weight into the number on screen, and a typed number back into kilos.
// Body weight and food stay in kilos and grams.
import * as db from './db.js';

const LB = 0.45359237;
let pounds = false;
export async function load() { pounds = (await db.getSetting('weightUnit', 'kg').catch(() => 'kg')) === 'lb'; }
export async function set(u) { pounds = u === 'lb'; await db.setSetting('weightUnit', pounds ? 'lb' : 'kg'); }

export const isLb = () => pounds;
export const unit = () => (pounds ? 'lb' : 'kg');
export const word = () => (pounds ? 'pounds' : 'kilos');
const r2 = n => Math.round(n * 100) / 100;

// kilos -> the number on screen. Pounds land on the plate maths people know: old imports were rounded to 0.1 kg,
// so a number a hair away from a 2.5 lb step is that step (61.2 kg = 135 lb, not 134.9).
export function val(kg) {
  const n = parseFloat(String(kg ?? '').replace(',', '.'));
  if (isNaN(n)) return NaN;
  if (!pounds) return r2(n);
  const lb = n / LB, step = Math.round(lb / 2.5) * 2.5, quarter = Math.round(lb * 4) / 4;
  if (Math.abs(lb - step) < 0.12) return step;
  return Math.abs(lb - quarter) < 0.01 ? quarter : Math.round(lb * 10) / 10;
}
export const show = kg => { const v = val(kg); return isNaN(v) ? String(kg ?? '') : String(v); };
export const text = kg => show(kg) + ' ' + unit();
// a typed number -> kilos (3 decimals in pounds, so it comes back as the same number)
export function toKg(typed) {
  const t = String(typed ?? '').replace(',', '.');
  if (!pounds || t === '') return t;
  const n = parseFloat(t);
  return isNaN(n) ? t : String(Math.round(n * LB * 1000) / 1000);
}

// the bars of a gym, by unit: [weight in kilos, name]. A pound gym's standard bar is 45 lb, not 44.1.
const KG_BARS = [[20, 'Standard bar'], [15, 'Lighter bar'], [10, 'EZ bar']];
const LB_BARS = [45, 35, 25].map((n, i) => [Math.round(n * LB * 1000) / 1000, KG_BARS[i][1]]);
export const bars = () => (pounds ? LB_BARS : KG_BARS);
// the same bar in the unit in use: a remembered 20 kg bar is the 45 lb bar once pounds are on
export function bar(kg) {
  const from = pounds ? KG_BARS : LB_BARS, i = from.findIndex(b => Math.abs(b[0] - kg) < 0.001);
  return i < 0 ? kg : bars()[i][0];
}

// what + and - change, per exercise; kept apart because 2.5 kg and 5 lb are not the same step
export const stepsKey = () => (pounds ? 'weightStepsLb' : 'weightSteps');
export const stepList = () => (pounds ? [1, 2.5, 5, 10, 20, 25] : [0.5, 1, 1.25, 2.5, 5, 10]);
export const stepDefault = equip => (pounds ? 5 : equip === 'dumbbell' ? 2 : 2.5);
