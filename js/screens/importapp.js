// Import from Strong or Hevy: review how exercise names match, preview, then add the workouts to History.
// Nothing existing is overwritten. Imported workouts are tagged (imported.batch) so "Undo import" in Settings can remove them again.
import { date } from '../persian.js';
import * as data from '../data.js';
import * as db from '../db.js';
import * as workout from './workout.js';
import * as csv from '../importcsv.js';
import * as undo from '../ui/undo.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const APP = { strong: 'Strong', hevy: 'Hevy' };
const day = t => date(new Date(t), { day: 'numeric', month: 'short', year: 'numeric' });
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'exercise';
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h.toString(36); };

let pending = null;   // the parsed file, kept until it is imported or left
export function setPending(p) { pending = p; }

export async function render(view) {
  if (!pending) { location.hash = '#/settings'; return; }
  const d = await data.load();
  const P = pending;
  const have = new Set((await db.getAll('workouts')).map(w => w.id));
  // every distinct exercise name in the file, with how many sets
  const names = new Map();
  for (const w of P.workouts) for (const it of w.items) { const n = names.get(it.name) || { name: it.name, sets: 0 }; n.sets += it.sets.length; names.set(it.name, n); }
  if (!P.map) {
    P.map = new Map();
    for (const n of names.values()) { const m = csv.bestMatch(n.name, d); P.map.set(n.name, m && m.score >= csv.MATCH_OK ? { mode: 'lib', id: m.id } : { mode: 'custom' }); }
  }
  let unit = P.unit || P.chosenUnit || 'kg';
  const idFor = w => 'imp-' + P.app + '-' + w.startedAt.toString(36) + '-' + hash(w.name);

  function draw() {
    const matched = [...names.values()].filter(n => P.map.get(n.name).mode === 'lib');
    const rest = [...names.values()].filter(n => P.map.get(n.name).mode !== 'lib');
    const fresh = P.workouts.filter(w => !have.has(idFor(w)));
    const sets = fresh.reduce((n, w) => n + w.items.reduce((m, it) => m + it.sets.length, 0), 0);
    const row = n => {
      const m = P.map.get(n.name), x = m.mode === 'lib' ? d.byId.get(m.id) : null;
      return `<li class="im-row"><div><b>${esc(n.name)}</b><span class="muted small"> · ${n.sets} set${n.sets === 1 ? '' : 's'}</span><br><span class="small ${x ? '' : 'muted'}">→ ${x ? esc(x.name) : 'Kept as your own exercise'}</span></div>
        <div class="im-b"><button class="chip" type="button" data-pick="${esc(n.name)}">${x ? 'Change' : 'Pick from library'}</button>${x ? `<button class="chip" type="button" data-own="${esc(n.name)}">Keep as my own</button>` : ''}</div></li>`;
    };
    view.innerHTML = `<div id="imp"><a href="#/settings" class="back">‹ Settings</a><h1>Import from ${APP[P.app]}</h1>
      ${P.unit ? '' : `<div class="card"><b>Weights in this file</b><p class="muted small">The file doesn't say. Pick the unit you used in ${APP[P.app]}. GymPal keeps kilograms.</p>
        <div class="chips" id="im-unit"><button class="chip${unit === 'kg' ? ' on' : ''}" data-u="kg">kg</button><button class="chip${unit === 'lb' ? ' on' : ''}" data-u="lb">lb (converted to kg)</button></div></div>`}
      ${P.unit === 'lb' ? '<p class="muted small">Weights in this file are in lb. They are converted to kg.</p>' : ''}
      <h2 class="label">Matched exercises (${matched.length})</h2>
      ${matched.length ? `<ul class="plain im-list">${matched.map(row).join('')}</ul>` : '<p class="muted small">None matched by name.</p>'}
      <h2 class="label">Not matched (${rest.length})</h2>
      ${rest.length ? `<p class="muted small">Pick an exercise from the library, or keep it as your own exercise.</p><ul class="plain im-list">${rest.map(row).join('')}</ul>` : '<p class="muted small">Everything matched.</p>'}
      <div class="card"><b>Ready to import</b>
        <p>${fresh.length} workout${fresh.length === 1 ? '' : 's'} · ${sets} set${sets === 1 ? '' : 's'} · ${day(P.workouts[0].startedAt)} – ${day(P.workouts[P.workouts.length - 1].startedAt)}</p>
        ${fresh.length < P.workouts.length ? `<p class="muted small">${P.workouts.length - fresh.length} already in History, skipped.</p>` : ''}
        <p class="muted small">Warm-up sets are kept but not counted. Nothing you have now is changed.</p>
        <button class="btn full" id="im-go" ${fresh.length ? '' : 'disabled'}>Import ${fresh.length} workout${fresh.length === 1 ? '' : 's'}</button></div></div>`;
    view.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { unit = b.dataset.u; P.chosenUnit = unit; draw(); });
    view.querySelectorAll('[data-own]').forEach(b => b.onclick = () => { P.map.set(b.dataset.own, { mode: 'custom' }); draw(); });
    view.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => workout.openPicker(d, x => { P.map.set(b.dataset.pick, { mode: 'lib', id: x.id }); draw(); }));
    const go = view.querySelector('#im-go'); if (go) go.onclick = () => run(fresh, go);
  }

  async function run(fresh, btn) {
    btn.disabled = true; btn.textContent = 'Importing…';
    const batch = db.uid(), at = Date.now(), lbFile = unit === 'lb';
    const customs = (await db.getSetting('customExercises', [])) || [], made = [];
    const customId = n => {
      const id = 'custom-' + slug(n), allSets = P.workouts.flatMap(w => w.items.filter(i => i.name === n).flatMap(i => i.sets));
      if (!customs.some(c => c.id === id) && !made.some(c => c.id === id)) made.push({ id, name: n.replace(/\s*\(.*?\)\s*$/, '').trim() || n, eq: 'Other', log: csv.logFor(allSets), custom: 1, batch });
      return id;
    };
    const out = [];
    for (const w of fresh) {
      const items = [];
      for (const it of w.items) {
        const m = P.map.get(it.name), id = m.mode === 'lib' ? m.id : customId(it.name);
        const log = m.mode === 'lib' ? (d.byId.get(id).log || 'wr') : (made.find(c => c.id === id) || customs.find(c => c.id === id) || { log: 'wr' }).log;
        const sets = it.sets.map(s => csv.toSet(s, log, lbFile));
        const last = items[items.length - 1];
        if (last && last.exerciseId === id) last.sets.push(...sets); else items.push({ exerciseId: id, sets });   // same exercise twice in a row: one box
      }
      out.push({ id: idFor(w), type: 'free', name: w.name, startedAt: w.startedAt, finishedAt: w.finishedAt, lastSetAt: w.finishedAt, items, imported: { source: P.app, batch, at } });
    }
    if (made.length) { await db.setSetting('customExercises', [...customs, ...made]); data.reload(); }
    for (const w of out) await db.put('workouts', w);
    pending = null;
    view.innerHTML = `<div id="imp"><h1>Imported</h1><div class="card"><p><b>${out.length} workout${out.length === 1 ? '' : 's'}</b> from ${APP[P.app]} were added to History.${made.length ? ` ${made.length} exercise${made.length === 1 ? ' was' : 's were'} kept as your own.` : ''}</p>
      <p class="muted small">Changed your mind? Settings → "Undo import" removes them again.</p></div>
      <a class="btn full" href="#/history">See History</a><a class="btn ghost full" href="#/settings">Back to Settings</a></div>`;
  }
  draw();
}

// ---- Settings: the last import, and Undo ----
export async function lastImport() {
  const ws = (await db.getAll('workouts')).filter(w => w.imported);
  if (!ws.length) return null;
  const at = Math.max(...ws.map(w => w.imported.at)), batch = ws.find(w => w.imported.at === at).imported;
  const mine = ws.filter(w => w.imported.batch === batch.batch);
  return { batch: batch.batch, source: batch.source, at, workouts: mine };
}
export async function undoImport(info) {
  const customs = (await db.getSetting('customExercises', [])) || [];
  const gone = customs.filter(c => c.batch === info.batch);
  for (const w of info.workouts) await db.remove('workouts', w.id);
  if (gone.length) { await db.setSetting('customExercises', customs.filter(c => c.batch !== info.batch)); data.reload(); }
  undo.show(info.workouts.length + ' imported workouts removed', async () => {
    for (const w of info.workouts) await db.putRaw('workouts', w);
    if (gone.length) { await db.setSetting('customExercises', [...((await db.getSetting('customExercises', [])) || []), ...gone]); data.reload(); }
  });
}
