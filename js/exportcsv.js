// "Export to a spreadsheet": every finished workout as a CSV file, one row per ticked set, newest last.
// Weights are in the unit chosen in Settings and include the bar, like everywhere in History.
import * as db from './db.js';
import * as data from './data.js';
import * as cal from './calories.js';
import * as U from './units.js';
import { mins, hasTime } from './duration.js';
import { saveFile } from './backup.js';

const two = n => String(n).padStart(2, '0');
// quotes around anything with a comma, quote or line break; a name that starts like a formula is kept as text
function cell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function build(workouts, d) {
  const rows = [['Date', 'Start', 'Workout', 'Workout minutes', 'Exercise', 'Set', `Weight (${U.unit()})`, `Help (${U.unit()})`, 'Reps', 'Seconds', 'Minutes', 'Reps left', 'How it felt']];
  for (const w of [...workouts].sort((a, b) => a.startedAt - b.startedAt)) {
    const t = new Date(w.startedAt), head = [t.getFullYear() + '-' + two(t.getMonth() + 1) + '-' + two(t.getDate()), two(t.getHours()) + ':' + two(t.getMinutes()), w.name, hasTime(w) && w.type !== 'timer' ? mins(w) : ''];
    if (w.type === 'timer') { rows.push([...head, 'Timer', '', '', '', '', w.timer?.seconds || '', '', '', '']); continue; }
    for (const it of w.items || []) {
      const x = d.byId.get(it.exerciseId), assist = x && x.log === 'assist', name = x ? x.nameEn || x.name : it.exerciseId;
      it.sets.filter(s => s.done && !s.warmup).forEach((s, i) => rows.push([...head, name, i + 1, assist ? '' : U.show(s.kg), assist ? U.show(s.kg) : '', s.reps, s.sec, s.min, s.rir === 4 ? '4 or more' : s.rir, w.feel]));
    }
    for (const c of w.cardio || []) rows.push([...head, (c.kind === 'cool' ? 'Cool-down: ' : 'Warm-up: ') + (cal.ACTS[c.act]?.name || ''), '', '', '', '', '', c.min, '', w.feel]);
  }
  return rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

// returns the number of workouts in the file; 0 = nothing to export, null = the person closed the share sheet
export async function download() {
  const [d, all] = await Promise.all([data.load(), db.getAll('workouts')]), done = all.filter(w => w.finishedAt);
  if (!done.length) return 0;
  // the first character (BOM) tells Excel the file is UTF-8, so Farsi names stay readable
  const file = new File(['\ufeff' + build(done, d)], 'gympal-workouts-' + new Date().toISOString().slice(0, 10) + '.csv', { type: 'text/csv' });
  return await saveFile(file, 'GymPal workouts') ? done.length : null;
}
