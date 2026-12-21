// Import workouts from a Strong or Hevy CSV export. Pure functions: nothing is saved here.
// Strong columns: Date, Workout Name, Duration, Exercise Name, Set Order, Weight, Reps, Distance, Seconds, Notes ...
// Hevy columns: title, start_time, end_time, exercise_title, set_index, set_type, weight_kg, reps, distance_km, duration_seconds ...

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// ---- CSV text -> rows (quotes, commas inside quotes, CRLF, BOM; comma, semicolon or tab) ----
export function parseCSV(text) {
  text = String(text || '').replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delim = [',', ';', '\t'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some(x => x !== '')) rows.push(row);
  return rows;
}

// the column names each app may use (compared with letters and numbers only, lower case)
const ALIAS = {
  start: ['date', 'starttime', 'startdate', 'workoutdate', 'datetime'],
  end: ['endtime', 'enddate'],
  workout: ['workoutname', 'title', 'workout', 'workouttitle'],
  duration: ['duration', 'workoutduration'],
  exercise: ['exercisename', 'exercisetitle', 'exercise'],
  order: ['setorder', 'setindex', 'set', 'setnumber'],
  type: ['settype'],
  kg: ['weightkg', 'weightkgs', 'kg'],
  lb: ['weightlbs', 'weightlb', 'lbs'],
  weight: ['weight'],
  unit: ['weightunit', 'unit'],
  reps: ['reps', 'rep', 'repetitions'],
  seconds: ['seconds', 'durationseconds', 'time'],
};
export function mapColumns(header) {
  const idx = {}; const n = header.map(norm);
  for (const [k, names] of Object.entries(ALIAS)) { const i = n.findIndex(h => names.includes(h)); if (i >= 0) idx[k] = i; }
  return idx;
}
// which app made the file, from the header row
export function detect(header) {
  const c = mapColumns(header);
  const n = header.map(norm);
  const hevy = n.includes('exercisetitle') && (n.includes('starttime') || n.includes('title'));
  const strong = n.includes('exercisename') && (n.includes('setorder') || n.includes('workoutname')) && n.includes('date');
  if (hevy && c.exercise != null && c.start != null) return { app: 'hevy', cols: c };
  if (strong && c.exercise != null && c.start != null) return { app: 'strong', cols: c };
  return null;
}

const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
export function parseDate(s) {
  s = String(s || '').trim(); if (!s) return NaN;
  let m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(s);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime();
  m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4}),?\s+(\d{1,2}):(\d{2})/.exec(s);   // 5 May 2023, 18:30
  if (m && MON[m[2].toLowerCase()] != null) return new Date(+m[3], MON[m[2].toLowerCase()], +m[1], +m[4], +m[5]).getTime();
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (m) return new Date(+m[1], +m[2] - 1, +m[3], 12, 0).getTime();
  const t = Date.parse(s); return isNaN(t) ? NaN : t;
}
// "1h 5m", "45m", "1h", "75 min" -> minutes
export function parseDuration(s) {
  s = String(s || '').trim().toLowerCase(); if (!s) return 0;
  let mins = 0, found = false;
  for (const [, v, u] of s.matchAll(/(\d+(?:\.\d+)?)\s*(h|m|s)/g)) { found = true; mins += u === 'h' ? +v * 60 : u === 'm' ? +v : +v / 60; }
  return found ? mins : (/^\d+(\.\d+)?$/.test(s) ? +s : 0);
}

// rows -> { app, unit ('kg' | 'lb' | null when the file doesn't say), workouts: [{ key, name, startedAt, finishedAt, items: [{ name, sets: [{ w, reps, sec, warm }] }] }] }
export function parse(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) return { error: true };
  const det = detect(rows[0]); if (!det) return { error: true };
  const c = det.cols, get = (r, k) => (c[k] == null ? '' : (r[c[k]] ?? '').trim());
  let unit = det.app === 'hevy' ? (c.lb != null && c.kg == null ? 'lb' : 'kg') : null;
  const byKey = new Map(), skipped = { empty: 0 };
  for (const r of rows.slice(1)) {
    const ex = get(r, 'exercise'); if (!ex) continue;
    const order = get(r, 'order'), type = get(r, 'type');
    if (/rest/i.test(order)) continue;                       // some Strong files list rest timers as rows
    const rawW = det.app === 'hevy' ? get(r, c.kg != null ? 'kg' : 'lb') : get(r, 'weight');
    const reps = num(get(r, 'reps')), sec = num(get(r, 'seconds')), w = num(rawW);
    if (!w && !reps && !sec) { skipped.empty++; continue; }
    const rowUnit = c.unit != null ? get(r, 'unit').toLowerCase() : '';
    const t = parseDate(get(r, 'start')); if (isNaN(t)) continue;
    const name = get(r, 'workout') || 'Workout', key = get(r, 'start') + '|' + name;
    let wk = byKey.get(key);
    if (!wk) {
      const end = det.app === 'hevy' ? parseDate(get(r, 'end')) : NaN, dur = parseDuration(get(r, 'duration'));
      wk = { key, name, startedAt: t, finishedAt: !isNaN(end) && end > t ? end : t + Math.max(1, dur || 60) * 60000, items: [], _by: new Map() };
      byKey.set(key, wk);
    }
    let it = wk._by.get(ex); if (!it) { it = { name: ex, sets: [] }; wk._by.set(ex, it); wk.items.push(it); }
    it.sets.push({ w, reps, sec, warm: /^w$/i.test(order) || /warm/i.test(type), lb: /^lb/.test(rowUnit) });
  }
  const workouts = [...byKey.values()].map(({ _by, ...w }) => w).sort((a, b) => a.startedAt - b.startedAt);
  if (!workouts.length) return { error: true };
  if (det.app === 'strong' && c.unit != null) {   // the file says it per row
    const lbRows = workouts.some(w => w.items.some(i => i.sets.some(s => s.lb)));
    unit = lbRows ? 'lb' : 'kg';
  }
  return { app: det.app, unit, workouts };
}

// ---- matching names with the GymPal library ----
const STOP = new Set(['the', 'a', 'and', 'with', 'on', 'of', 'to', 'in']);
const EQUIP = new Set(['barbell', 'dumbbell', 'cable', 'machine', 'smith', 'band', 'kettlebell', 'bodyweight', 'assisted', 'weighted', 'ez', 'bar', 'plate', 'other', 'none']);
const stem = t => (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t);
export const tokens = s => new Set(String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(t => t && !STOP.has(t)).map(stem));
const jac = (a, b) => { let n = 0; for (const t of a) if (b.has(t)) n++; return { n, j: n / (a.size + b.size - n || 1) }; };

// words that change the exercise: a name with "incline" should not land on the flat version (Dec 21, seen with Hevy routines)
const MOD = new Set(['incline', 'decline', 'seated', 'standing', 'lying', 'kneeling', 'single', 'one', 'reverse', 'close', 'wide', 'front', 'overhead', 'sumo', 'romanian', 'bulgarian', 'hammer', 'sissy', 'goblet', 'hack']);
export function bestMatch(name, d) {
  const q = tokens(name); if (!q.size) return null;
  let best = null;
  const consider = (x, set, w) => {
    const { n, j } = jac(q, set);
    let real = 0; for (const t of q) if (set.has(t) && !EQUIP.has(t)) real++;
    if (!real) return;
    let miss = 0; for (const t of q) if (MOD.has(t) && !set.has(t)) miss++;
    for (const t of set) if (MOD.has(t) && !q.has(t)) miss += 0.5;
    const score = j * w + (x.curated ? 0.01 : 0) - set.size * 0.0005 - miss * 0.1;
    if (!best || score > best.score) best = { id: x.id, score: Math.min(1, score), name: x.name };
  };
  for (const x of d.list) {
    consider(x, x._tok || (x._tok = tokens(x.nameEn || x.name)), 1);   // Strong and Hevy names are English
    for (const s of x.syn || []) consider(x, tokens(s), 0.95);
  }
  return best;
}
export const MATCH_OK = 0.55;   // from here on a match is used by default; below it the name goes to "not matched"

// the best GymPal log type for an exercise that has no library match
export function logFor(sets) { return sets.some(s => s.w > 0) ? 'wr' : sets.some(s => s.reps > 0) ? 'reps' : 'time'; }

const LB = 0.45359237, r1 = n => Math.round(n * 10) / 10;
// one imported set -> a GymPal set
export function toSet(s, log, lbFile) {
  const kg = s.w ? String(r1((s.lb || lbFile) ? s.w * LB : s.w)) : '';
  const o = { kg: log === 'wr' || log === 'assist' ? kg : '', reps: s.reps ? String(s.reps) : '', sec: '', min: '', done: true };
  if (log === 'time') o.sec = s.sec ? String(Math.round(s.sec)) : '';
  else if (log === 'min') o.min = s.sec ? String(r1(s.sec / 60)) : '';
  if (s.warm) o.warmup = true;
  return o;
}
