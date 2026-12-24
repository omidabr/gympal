// Cycle notes (off until turned on in Settings): dates and short notes about the menstrual cycle, only for the person's own eyes.
// No predictions, no advice, no link to workouts. Never in anything shared; a backup asks first (js/backup.js).
import * as db from './db.js';

export const LIST = 'cycleNotes', ON = 'cyclePage';
export const isOn = () => db.getSetting(ON, false);
export const setOn = on => db.setSetting(ON, on);
export const KINDS = { start: 'Period started', end: 'Period ended', note: 'Just a note' };
// [{ id, day: 'yyyy-mm-dd', kind, text }], newest first
export const all = async () => ((await db.getSetting(LIST, [])) || []).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
export const save = list => db.setSetting(LIST, list);
