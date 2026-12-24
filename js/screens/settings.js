import * as persian from '../persian.js';
import * as db from '../db.js';
import { EQUIPMENT } from '../data.js';
import * as data from '../data.js';
import * as plates from '../ui/plates.js';
import * as backup from '../backup.js';
import * as lock from '../lock.js';
import * as password from '../ui/password.js';
import * as body from '../body.js';
import * as cycle from '../cycle.js';
import * as exportcsv from '../exportcsv.js';
import * as old from '../oldimport.js';
import { APP_VERSION } from '../version.js';
import * as undo from '../ui/undo.js';
import * as rest from '../ui/rest.js';
import * as rir from '../ui/rir.js';
import * as report from '../ui/report.js';
import * as importcsv from '../importcsv.js';
import * as importapp from './importapp.js';
import * as langSw from '../ui/lang.js';
import * as welcome from './welcome.js';
import * as season from '../ui/season.js';
import * as food from '../food.js';
import * as protein from '../ui/protein.js';
import * as foods from '../foods.js';
import * as energy from './foodenergy.js';
import * as U from '../units.js';

export async function render(view) {
  const saved = (await db.getSetting('myGym', [])) || [];
  const set = new Set(saved);
  const restSec = await db.getSetting('restSeconds', 90), sound = await db.getSetting('restSound', true), voice = await db.getSetting('restVoice', false), rirOn = await rir.isOn(), bodyOn = await body.isOn(), cycleOn = await cycle.isOn();
  const userName = await db.getSetting('userName', '');
  const bodyKg = await db.getSetting('bodyKg', '');
  const xmas = season.inSeason() ? await db.getSetting('seasonLook', true) !== false : null;
  const [foodOn, proteinOn, gramsOn, macrosOn, energyOn] = await Promise.all([food.isOn(), protein.isOn(), foods.inGrams(), foods.showMacros(), energy.isOn()]);
  await data.load();   // the exercise language is known once the list is loaded (also when the app opens on this page)
  const faOn = data.lang() === 'fa';   // Persian menus and calendar are only offered with Farsi exercises
  view.innerHTML = `<p><a href="#/today" class="back" data-back>‹ Back</a></p><h1>Settings</h1>
    <div class="list"><a class="hm-row" href="#/history"><span><b>History</b><small>Your finished workouts and timers</small></span><span class="go" aria-hidden="true">›</span></a>
      <a class="hm-row" href="#/words"><span><b>Gym words</b><small>Set, rep, superset and more, one sentence each</small></span><span class="go" aria-hidden="true">›</span></a></div>
    <div class="card"><b>Your name</b><p class="muted">Shown on the first page ("Hi ..."). It stays on this phone.</p>
      <input class="search" id="uname" maxlength="30" placeholder="Your name" aria-label="Your name" autocomplete="given-name" value="${String(userName || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}"></div>
    <div class="card"><b>Body weight</b><p class="muted">Used to estimate calories at the end of a workout${foodOn ? ', and for the protein range in the Food tab' : ''}. It stays on this phone. Leave it empty to see no calories.</p>
      <input class="search" id="bodykg" inputmode="decimal" maxlength="5" placeholder="kg" aria-label="Your body weight in kilos" value="${bodyKg}"></div>
    <div class="card"><b>Exercise language</b>
      <p class="muted">Exercise names and guides in English, Farsi or Italian.${foodOn ? ' In Farsi, food names too.' : ''}<span id="rest-en"${faOn ? ' hidden' : ''}> The rest of the app stays in English.</span></p>
      ${langSw.switchHTML('big')}
      <div id="fa-more"${faOn ? '' : ' hidden'}><label class="check"><input type="checkbox" id="famenus" ${persian.on() ? 'checked' : ''}> Menus and buttons in Farsi too</label>
        <label class="check"><input type="checkbox" id="facal" ${persian.calendar() ? 'checked' : ''}> Dates in the Persian calendar</label></div></div>
    <div class="card"><b>My gym</b>
      <p class="muted">Tick what your gym has. In Exercises, the "My gym" chip shows those first. The rest stays one tap away.</p>
      <div id="eq">${EQUIPMENT.map(e => `<label class="check"><input type="checkbox" value="${e}" ${set.has(e) ? 'checked' : ''}> ${e === 'Other' ? 'Other (balls, bands, bars…)' : e}</label>`).join('')}</div>
    </div>
    <div class="card"><b>Rest between sets</b>
      <div class="chips wrap" id="rest">${[60, 90, 120, 180].map(n => `<button class="chip${restSec === n ? ' on' : ''}" data-s="${n}">${n < 120 ? n + ' s' : n / 60 + ' min'}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" id="snd" ${sound ? 'checked' : ''}> Beep when rest is over</label>
      <label class="check"><input type="checkbox" id="rvoice" ${voice ? 'checked' : ''}> Say what is next (in English)</label></div>
    <div class="card"><b>Reps in the tank</b><p class="muted">After each set, note how many more reps you could have done. It is hard to guess in the beginning, so leave it off if you are new.</p>
      <label class="check"><input type="checkbox" id="riron" ${rirOn ? 'checked' : ''}> Ask after each set</label></div>
    <div class="card"><b>Food</b><p class="muted">Three simple ticks a day and a food diary. Switched on, it gets its own tab at the bottom. It stays on this phone.</p>
      <label class="check"><input type="checkbox" id="foodtab" ${foodOn ? 'checked' : ''}> Show the Food tab</label>
      <div id="food-more" ${foodOn ? '' : 'hidden'}>
        <label class="check"><input type="checkbox" id="proteinbar" ${proteinOn ? 'checked' : ''}> Protein counter in the Food tab</label>
        <label class="check"><input type="checkbox" id="foodgrams" ${gramsOn ? 'checked' : ''}> Amounts in grams, not glasses and spoons</label>
        <label class="check"><input type="checkbox" id="foodmacros" ${macrosOn ? 'checked' : ''}> Calories, carbs and fat</label>
        <label class="check"><input type="checkbox" id="foodenergy" ${energyOn ? 'checked' : ''}> My energy need and goal</label>
        <p class="muted small">Better leave the last two off if you are under 18, pregnant or breastfeeding, or if you have or had an eating disorder.</p></div></div>
    <div class="card"><b>Private notes</b><p class="muted">Switched on, each gets its own page in History. They stay on this phone.</p>
      <label class="check"><input type="checkbox" id="bodyon" ${bodyOn ? 'checked' : ''}> My body: weight and measurements</label>
      <label class="check"><input type="checkbox" id="cycleon" ${cycleOn ? 'checked' : ''}> Cycle notes: period dates and how you feel</label>
      <p class="muted small">Better leave "My body" off if weighing yourself makes you feel bad, or if you have or had an eating disorder. Switching a page off hides it; what you wrote is kept.</p></div>
    <div class="card"><b>Weights in</b><p class="muted small">For gyms with pound weights. Weights you saved before are converted on screen. Body weight stays in kilos.</p>
      <div class="chips wrap" id="unit">${[['kg', 'Kilos (kg)'], ['lb', 'Pounds (lb)']].map(([u, t]) => `<button class="chip${U.unit() === u ? ' on' : ''}" type="button" data-u="${u}" aria-pressed="${U.unit() === u}">${t}</button>`).join('')}</div></div>
    <div class="card"><b>Plates your gym has</b><p class="muted small">Used for the "each side" line under barbell sets. The bar weight is picked on each exercise during a workout.</p><div id="pl"></div></div>
    <div class="card"><b>Backup</b>
      <p class="muted">Your workouts and plans live only on this phone. Save a backup file now and then, and keep it somewhere safe (Drive, email to yourself). You can restore it on this or a new phone.</p>
      <p class="muted small" id="bk-last"></p>
      <button class="btn full" id="bk-now">Back up now</button>
      ${lock.can() ? '<button class="btn-text" id="bk-lock" type="button">Back up with a password</button>' : ''}
      <button class="btn ghost full" id="bk-restore">Restore from a backup file</button>
      <input type="file" id="bk-file" accept=".json,application/json" hidden>
      <p class="small" id="bk-msg" role="status"></p></div>
    <div class="card"><b>Export to a spreadsheet</b>
      <p class="muted">All your workouts as a CSV file for Excel or Google Sheets, one row per set. It is for looking at your numbers: to move to a new phone, use Backup.</p>
      <button class="btn ghost full" id="csv-go">Export workouts</button>
      <p class="small" id="csv-msg" role="status"></p></div>
    <div class="card"><b>Import from the old gym-plan app</b>
      <p class="muted">Bring your old logs into History. The old app is only read, never changed. You can run this again safely: days you already imported are skipped.</p>
      <div id="old-found"></div>
      <label class="btn ghost full" for="old-file" id="old-file-label">Choose an old backup file</label>
      <input type="file" id="old-file" accept=".json,application/json" hidden>
      <p class="small" id="old-msg" role="status"></p></div>
    <div class="card"><b>Import from another app</b>
      <p class="muted">Bring your workouts from Strong or Hevy into History. Export a CSV file in that app, then choose it here. You see a preview first, and nothing you have now is changed.</p>
      <label class="btn ghost full" for="app-file">Choose a Strong or Hevy file</label>
      <input type="file" id="app-file" accept=".csv,text/csv,text/plain" hidden>
      <p class="small" id="app-msg" role="status"></p>
      <div id="app-undo"></div></div>
    ${xmas === null ? '' : `<div class="card"><b>Christmas look</b><p class="muted">Red and green instead of lime, light snow on every page, and lights and a ribbon on Home, until January 31.</p>
      <label class="check"><input type="checkbox" id="xmas" ${xmas ? 'checked' : ''}> Show the Christmas look</label></div>`}
    <div class="card"><b>Welcome</b><p class="muted">The short tour and first questions from the first time you opened GymPal.</p>
      <button class="btn ghost full" id="wl-again">Show welcome again</button></div>
    <div class="card"><b>Report a problem</b><p class="muted">Something not working? Send a message with technical details (no workout data, plans or names).</p>
      <button class="btn ghost full" id="rp-open">Report a problem</button></div>
    <details class="card sec credits"><summary>Credits</summary><div class="small muted">
      <p>Exercise text and the remaining photos: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener">free-exercise-db</a> (text is public domain; where the photos come from is unknown).</p>
      <p>Most pictures are line drawings: <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noopener">Workout Guide</a> by Bryl Lim, based on <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>. Licence: <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Colours inverted and resized for GymPal. A few simple drawings were made for GymPal under the same licence.</p>
      <p>Food numbers: <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">USDA FoodData Central</a> (public domain). Iranian dishes are estimated from their ingredients.</p>
      <p>Exercise guides written for GymPal.</p></div></details>
    <p class="muted small" id="off"></p>
    <p class="muted small">GymPal version ${APP_VERSION}</p>`;
  langSw.wire(view, () => view.querySelectorAll('[data-lang]').forEach(b => { const on = b.dataset.lang === data.lang(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); view.querySelector('#fa-more').hidden = data.lang() !== 'fa'; view.querySelector('#rest-en').hidden = data.lang() === 'fa'; }));
  for (const [id, key] of [['famenus', 'faMenus'], ['facal', 'faCal']]) view.querySelector('#' + id).addEventListener('change', async e => { await db.setSetting(key, e.target.checked); await persian.recheck(); });
  view.querySelector('#uname').oninput = e => db.setSetting('userName', e.target.value.trim());
  view.querySelector('#bodykg').onchange = e => {
    const v = parseFloat(e.target.value.replace(',', '.'));
    const ok = v >= 25 && v <= 300; e.target.value = ok ? String(Math.round(v * 10) / 10) : '';
    db.setSetting('bodyKg', e.target.value);
  };
  plates.mount(view.querySelector('#pl'));
  view.querySelector('#unit').addEventListener('click', async e => {
    const b = e.target.closest('[data-u]'); if (!b) return;
    await U.set(b.dataset.u);
    view.querySelectorAll('#unit .chip').forEach(c => { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); });
    plates.mount(view.querySelector('#pl'));   // the plates of that unit
  });
  view.querySelector('#rest').addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    await db.setSetting('restSeconds', +b.dataset.s);
    view.querySelectorAll('#rest .chip').forEach(c => c.classList.toggle('on', c === b));
  });
  view.querySelector('#snd').addEventListener('change', e => db.setSetting('restSound', e.target.checked));
  view.querySelector('#bodyon').addEventListener('change', e => body.setOn(e.target.checked));
  view.querySelector('#cycleon').addEventListener('change', e => cycle.setOn(e.target.checked));
  view.querySelector('#riron').addEventListener('change', e => rir.setOn(e.target.checked));
  view.querySelector('#rvoice').addEventListener('change', e => { rest.setVoice(e.target.checked); if (e.target.checked) rest.speak('Rest is over. Next: Leg Press, set 2'); });   // an example, so you hear it now
  view.querySelector('#foodtab').addEventListener('change', e => { food.setOn(e.target.checked); view.querySelector('#food-more').hidden = !e.target.checked; });
  for (const [id, key] of [['foodgrams', 'foodGrams'], ['foodmacros', 'foodMacros'], ['foodenergy', 'foodEnergy']]) view.querySelector('#' + id).addEventListener('change', e => db.setSetting(key, e.target.checked));
  view.querySelector('#proteinbar').addEventListener('change', e => db.setSetting('proteinBar', e.target.checked));
  view.querySelector('#eq').addEventListener('change', async () => {
    const v = [...view.querySelectorAll('#eq input:checked')].map(i => i.value);
    await db.setSetting('myGym', v);
  });
  const lastEl = view.querySelector('#bk-last'), msg = view.querySelector('#bk-msg');
  const paintLast = async () => { const t = await db.getSetting('lastBackup', 0); lastEl.textContent = t ? 'Last backup: ' + persian.date(new Date(t), { day: 'numeric', month: 'long', year: 'numeric' }) : 'No backup yet.'; };
  paintLast();
  const backUp = async pw => { msg.textContent = ''; try { if (await backup.download(pw)) { msg.textContent = 'Backup saved. Look in your Downloads (or the share sheet on iPhone).'; paintLast(); } } catch (e) { msg.textContent = 'Could not save the backup. ' + e.message; } };
  view.querySelector('#bk-now').onclick = () => backUp('');
  if (view.querySelector('#bk-lock')) view.querySelector('#bk-lock').onclick = async () => { const pw = await password.ask({ make: true }); if (pw) backUp(pw); };
  const csvMsg = view.querySelector('#csv-msg');
  view.querySelector('#csv-go').onclick = async () => {
    csvMsg.textContent = '';
    try { const n = await exportcsv.download(); if (n !== null) csvMsg.textContent = n ? `Exported ${n} workout${n === 1 ? '' : 's'}. Look in your Downloads (or where you saved it on iPhone).` : 'No finished workouts yet.'; }
    catch (e) { csvMsg.textContent = 'Could not make the file. ' + e.message; }
  };
  const appMsg = view.querySelector('#app-msg');
  view.querySelector('#app-file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let r; try { r = importcsv.parse(await f.text()); } catch (er) { r = { error: true }; }
    if (r.error) { appMsg.textContent = "This file doesn't look like a Strong or Hevy export."; return; }
    importapp.setPending(r); location.hash = '#/importapp';
  };
  importapp.lastImport().then(info => {
    if (!info) return;
    const box = view.querySelector('#app-undo');
    box.innerHTML = `<p class="muted small">Last import: ${info.workouts.length} workout${info.workouts.length === 1 ? '' : 's'} from ${info.source === 'hevy' ? 'Hevy' : 'Strong'}, ${persian.date(new Date(info.at), { day: 'numeric', month: 'short', year: 'numeric' })}.</p><button class="btn ghost full" id="app-undo-b">Undo import</button>`;
    box.querySelector('#app-undo-b').onclick = async () => { await importapp.undoImport(info); box.innerHTML = ''; };
  });
  if (view.querySelector('#xmas')) view.querySelector('#xmas').addEventListener('change', async e => { await db.setSetting('seasonLook', e.target.checked); season.apply(); });
  view.querySelector('#wl-again').onclick = () => welcome.reopen();
  view.querySelector('#rp-open').onclick = () => report.openSheet();
  const file = view.querySelector('#bk-file');
  view.querySelector('#bk-restore').onclick = () => file.click();
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; if (!f) return;
    if (!await undo.confirmDialog({ title: 'Restore this backup?', text: 'Workouts, plans and notes from the file are added to what is on this phone. Newer things here are kept; nothing is deleted.', ok: 'Restore' })) return;
    try {
      let { data: got, locked } = await backup.readFile(f);
      if (locked) {
        const pw = await password.ask({ check: async p => { try { got = await backup.openLocked(locked, p); return ''; } catch (e) { return 'That password does not open this file.'; } } });
        if (!pw) return;
      }
      const r = await backup.restore(got); msg.textContent = 'Restored: ' + r.workouts + ' workouts, ' + r.plans + ' plans, ' + r.notes + ' notes' + (r.skipped ? ' (' + r.skipped + ' already here and newer, left as they are)' : '') + '. Close and reopen the app to see everything.'; }
    catch (e) { msg.textContent = e.message; }
  };
  const oldFound = view.querySelector('#old-found'), oldMsg = view.querySelector('#old-msg');
  const showOld = async (input, where) => {
    const { workouts, stats } = await old.build(input);
    if (!workouts.length) { oldFound.innerHTML = `<p class="muted small">No old logs found ${where}.</p>`; return; }
    oldFound.innerHTML = `<p>Found <b>${stats.workouts} workouts</b> (${stats.sets} sets) from ${stats.first} to ${stats.last} ${where}.</p>
      ${stats.fallback ? `<p class="muted small">${stats.fallback} set${stats.fallback === 1 ? '' : 's'} used an alternative exercise GymPal does not have. They are saved under the main exercise of that line; you can fix them in History.</p>` : ''}
      <button class="btn full" id="old-go">Import ${stats.workouts} workouts</button>`;
    oldFound.querySelector('#old-go').onclick = async () => {
      const r = await old.save(workouts);
      oldFound.innerHTML = '';
      oldMsg.textContent = 'Imported ' + r.added + ' workouts' + (r.already ? ' (' + r.already + ' were already imported and left as they are)' : '') + '. Open History to see them.';
    };
  };
  showOld(old.readLocal(), 'in this browser').catch(() => {});
  const oldFile = view.querySelector('#old-file');
  oldFile.onchange = async () => {
    const f = oldFile.files[0]; oldFile.value = ''; if (!f) return; oldMsg.textContent = '';
    try { await showOld(await old.readFile(f), 'in that file'); } catch (e) { oldFound.innerHTML = ''; oldMsg.textContent = e.message; }
  };
  try {
    const n = (await (await caches.open('gympal-photos-v2')).keys()).length;
    view.querySelector('#off').textContent = 'Saved for offline: the app, the exercise list and ' + n + ' photos you have looked at.';
  } catch (e) { view.querySelector('#off').textContent = ''; }
}
