// Backup and restore: one JSON file with your workouts, plans, notes and settings. Plain, readable, yours.
import * as db from './db.js';
import { DAY as FOOD_DAY } from './food.js';
import { DAY as BODY_DAY } from './body.js';
import * as cycle from './cycle.js';
import * as lock from './lock.js';
import { confirmDialog } from './ui/undo.js';

const SKIP = new Set(['activeWorkout', 'restTimer', 'intervalRun', 'generalTimer', 'hideSafariBanner', 'lastBackup', 'backupSnooze', 'recipeDraft']);
// lists of things you made: Restore adds what is missing and keeps what is already here
const LISTS = new Set(['myFoods', 'savedMeals', 'customExercises', cycle.LIST]);
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// cycle notes are left out unless the person said yes this time
export async function exportData({ withCycle = false } = {}) {
  const [workouts, plans, notes, settings] = await Promise.all(['workouts', 'plans', 'notes', 'settings'].map(s => db.getAll(s)));
  return {
    app: 'gympal', version: 1, exportedAt: Date.now(),
    workouts: workouts.filter(w => w.finishedAt), plans, notes,
    settings: settings.filter(s => !SKIP.has(s.id) && (withCycle || (s.id !== cycle.LIST && s.id !== cycle.ON))),
  };
}

// hand a file to the person: the share sheet on iPhone, a download elsewhere. false = they closed the share sheet
export async function saveFile(file, title) {
  if (isIOS && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

// returns true if a file was saved or shared
export async function download(password = '') {
  let withCycle = false;
  if (((await db.getSetting(cycle.LIST, [])) || []).length) withCycle = await confirmDialog({ title: 'Put your cycle notes in the file?', text: password ? 'The file is locked with your password.' : 'Anyone who opens the file could read them. Without them, they stay only on this phone.', ok: 'Include them', no: 'Leave them out' });
  const data = await exportData({ withCycle }), json = JSON.stringify(data, null, 1);
  const name = 'gympal-backup-' + (password ? 'locked-' : '') + new Date().toISOString().slice(0, 10) + '.json';
  const file = new File([password ? await lock.lock(json, password) : json], name, { type: 'application/json' });
  if (!await saveFile(file, 'GymPal backup')) return false;
  await db.setSetting('lastBackup', Date.now());
  return true;
}

// { data } for a file that can be read now, { locked } for one that needs its password first (js/lock.js)
export async function readFile(file) {
  let o; try { o = JSON.parse(await file.text()); } catch (e) { throw new Error('This file is not a GymPal backup.'); }
  return lock.isLocked(o) ? { locked: o } : { data: o };
}
export const openLocked = async (o, password) => JSON.parse(await lock.open(o, password));

// merge a backup file into this phone. Newer records win; nothing is deleted.
export async function restore(data) {
  if (!data || data.app !== 'gympal' || !Array.isArray(data.workouts)) throw new Error('This file is not a GymPal backup.');
  const out = { workouts: 0, plans: 0, notes: 0, settings: 0, skipped: 0 };
  for (const [store, key] of [['workouts', 'workouts'], ['plans', 'plans'], ['notes', 'notes']]) {
    const have = new Map((await db.getAll(store)).map(r => [r.id, r]));
    for (const r of data[key] || []) {
      if (!r || typeof r.id !== 'string') continue;
      if (store === 'workouts' && (!r.finishedAt || !Array.isArray(r.items))) continue;
      if (store === 'plans' && !Array.isArray(r.days)) continue;
      const mine = have.get(r.id);
      if (mine && (mine.updatedAt || 0) >= (r.updatedAt || 0)) { out.skipped++; continue; }
      await db.putRaw(store, r); out[store]++;
    }
  }
  const myDays = new Map((await db.getAll('settings')).filter(s => s.id.startsWith(FOOD_DAY) || s.id.startsWith(BODY_DAY)).map(s => [s.id, s.updatedAt || 0]));
  for (const s of data.settings || []) {
    if (!s || typeof s.id !== 'string' || SKIP.has(s.id)) continue;
    if (myDays.has(s.id) && myDays.get(s.id) >= (s.updatedAt || 0)) continue;   // a food or body day changed later on this phone stays
    if (LISTS.has(s.id) && Array.isArray(s.value)) {
      const here = await db.getSetting(s.id, []), mine = Array.isArray(here) ? here : [], ids = new Set(mine.map(x => x.id));
      await db.setSetting(s.id, [...mine, ...s.value.filter(x => x && x.id && !ids.has(x.id))]); out.settings++;
      continue;
    }
    await db.putRaw('settings', s); out.settings++;
  }
  return out;
}

export const DAY = 24 * 3600 * 1000;
// true when a reminder makes sense: some history, and no backup for 2 weeks
export async function due() {
  const [last, snooze, ws] = await Promise.all([db.getSetting('lastBackup', 0), db.getSetting('backupSnooze', 0), db.getAll('workouts')]);
  const fin = ws.filter(w => w.finishedAt);
  if (fin.length < 3 || Date.now() < snooze) return false;
  const since = last || Math.min(...fin.map(w => w.startedAt));
  return Date.now() - since > 14 * DAY;
}
export const snooze = () => db.setSetting('backupSnooze', Date.now() + 7 * DAY);
