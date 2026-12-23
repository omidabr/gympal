import * as cir from './circuit.js';
// Training days as a calendar file (.ics): one weekly repeating event per plan day.
// UIDs are stable (plan id + day number), so importing again updates the events instead of adding copies where the calendar app supports it.
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const p2 = n => String(n).padStart(2, '0');
const local = d => d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + 'T' + p2(d.getHours()) + p2(d.getMinutes()) + '00';
const utc = d => d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate()) + 'T' + p2(d.getUTCHours()) + p2(d.getUTCMinutes()) + p2(d.getUTCSeconds()) + 'Z';
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// lines longer than 75 bytes are folded (continuation lines start with one space)
function fold(line) {
  const enc = new TextEncoder(); let out = '', cur = '', len = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (len + n > (out ? 74 : 75)) { out += (out ? '\r\n ' : '') + cur; cur = ''; len = 0; }
    cur += ch; len += n;
  }
  return out + (out ? '\r\n ' : '') + cur;
}

// "Day 2 · Tuesday · Lower body" -> "Lower body"
export const plainName = name => String(name).replace(/^day\s*\d+\s*[·\-–:]?\s*/i, '').replace(/^(mon|tues|wednes|thurs|fri|satur|sun)day\s*[·\-–:]?\s*/i, '').trim();
export const eventTitle = (name, i) => 'GymPal · Day ' + (i + 1) + (plainName(name) ? ' · ' + plainName(name) : '');
// a weekday written in the day name ("Day 1 · Monday · Upper") -> 0..6 (Sunday = 0), else -1
export function weekdayIn(name) { const m = String(name).match(/\b(sun|mon|tues|wednes|thurs|fri|satur)day\b/i); return m ? ['sun', 'mon', 'tues', 'wednes', 'thurs', 'fri', 'satur'].indexOf(m[1].toLowerCase()) : -1; }

// rows: [{ day: 0..6 (Sunday = 0) or -1 to skip, time: 'HH:MM', mins: number }], remind: minutes before, 0 = no reminder
export function build(plan, d, rows, remind, now = new Date()) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GymPal//Training days//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:GymPal'];
  plan.days.forEach((day, i) => {
    const r = rows[i]; if (!r || r.day < 0) return;
    const [h, m] = r.time.split(':').map(Number);
    const start = new Date(now); start.setHours(h, m, 0, 0);
    start.setDate(start.getDate() + ((r.day - start.getDay() + 7) % 7));
    if (start <= now) start.setDate(start.getDate() + 7);   // first one is the next one coming up
    const end = new Date(start.getTime() + r.mins * 60000);
    const nm = r => { const x = r && d.byId.get(r.id); return x ? x.name : ''; }, c = cir.isCircuit(day) ? day.circuit : null;
    const items = c ? [c.start && 'Start: ' + [nm(c.start), c.start.amount].filter(Boolean).join(' – '), 'Circuit: ' + cir.roundsText(c) + ' (' + cir.scheme(c) + ' reps)',
      ...c.moves.map(m => nm(m) + (m.note ? ' – ' + m.note : '')), c.finish && 'Finish: ' + [nm(c.finish), c.finish.amount].filter(Boolean).join(' – ')].filter(Boolean)
      : (day.items || []).map(it => { const x = d.byId.get(it.id); return x ? x.name + ' – ' + it.sets + ' × ' + String(it.reps).replace('-', '–') : ''; }).filter(Boolean);
    L.push('BEGIN:VEVENT', 'UID:gympal-' + String(plan.id).replace(/[^A-Za-z0-9_-]/g, '') + '-day' + (i + 1) + '@gympal',
      'DTSTAMP:' + utc(now), 'LAST-MODIFIED:' + utc(now), 'SEQUENCE:' + Math.floor(now.getTime() / 1000),
      'DTSTART:' + local(start), 'DTEND:' + local(end), 'RRULE:FREQ=WEEKLY;BYDAY=' + DAYS[r.day],
      'SUMMARY:' + esc(eventTitle(day.name, i)), 'DESCRIPTION:' + esc(items.length ? items.join('\n') : 'Open GymPal to start this day.'));
    if (remind > 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(eventTitle(day.name, i)), 'TRIGGER:-PT' + remind + 'M', 'END:VALARM');
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
