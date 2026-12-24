import * as db from './db.js';
import * as library from './screens/library.js';
import * as settings from './screens/settings.js';
import * as exercise from './screens/exercise.js';
import * as workout from './screens/workout.js';
import * as plans from './screens/plans.js';
import * as today from './screens/today.js';
import * as timer from './screens/timer.js';
import * as interval from './screens/interval.js';
import * as planedit from './screens/planedit.js';
import * as history from './screens/history.js';
import * as importplan from './screens/importplan.js';
import * as importapp from './screens/importapp.js';
import * as welcome from './screens/welcome.js';
import * as newex from './screens/newex.js';
import * as hevyScreen from './screens/hevy.js';
import * as words from './screens/words.js';
import * as compare from './screens/compare.js';
import * as foodScreen from './screens/food.js';
import * as food from './food.js';
import * as bodyScreen from './screens/body.js';
import * as cycleScreen from './screens/cycle.js';
import * as stretch from './screens/stretch.js';
import './ui/digits.js';  // Persian digits in number fields
import './ui/links.js';
import './ui/sheet.js';
import './ui/menus.js';   // hold a plan, an exercise or a workout for options
import * as timersheet from './ui/timersheet.js';
import * as update from './ui/update.js';
import * as season from './ui/season.js';
import * as units from './units.js';
import * as persian from './persian.js';

// Exercises I wrote by hand have no photo yet: show an empty grey square instead of a broken picture.
document.addEventListener('error', e => {
  const im = e.target;
  if (im && im.tagName === 'IMG' && im.src.includes('/img/ex/') && !im.dataset.nophoto) {
    im.dataset.nophoto = '1';
    im.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  }
}, true);
import * as rest from './ui/rest.js';
import * as data from './data.js';
import * as pd from './plans-data.js';
import { freeWorkout, anotherWorkout } from './ui/freestart.js';
import { menu } from './ui/hold.js';

const view = document.getElementById('view');
const tabs = [...document.querySelectorAll('.tabbar a')];

// the Food tab shows only when it is switched on in Settings
const showFood = async () => { const on = await food.isOn().catch(() => false); tabs.find(a => a.dataset.tab === 'food').hidden = !on; };
document.addEventListener('gp-food', showFood); showFood();

// Routes run one at a time and the newest request always wins, so a slow screen can never draw over a newer one.
let routing = false, again = false;
async function route() {
  if (routing) { again = true; return; }
  routing = true;
  try { do { again = false; await draw(); } while (again); } finally { routing = false; }
}
let welcomeChecked = false;
async function draw() {
  // a brand-new phone opening Home gets the welcome once (not a shared-plan link or a shortcut)
  if (!welcomeChecked && ['', '#', '#/', '#/today'].includes(location.hash)) {
    welcomeChecked = true;
    try { if (await welcome.shouldShow()) { window.history.replaceState(null, '', '#/welcome/0'); } } catch (e) {}
  }
  await units.load();   // kilos or pounds, before anything is drawn
  const keepScroll = markStep();
  const parts = location.hash.replace(/^#\//, '').split('/');
  const name = parts[0] || 'today';
  const page = (name === 'today' || ['exercises', 'ex', 'settings', 'workout', 'plans', 'timer', 'interval', 'plan', 'history', 'import', 'get', 'importapp', 'welcome', 'newex', 'hevy', 'food', 'words', 'compare', 'body', 'cycle', 'stretch'].includes(name)) ? name : 'today';
  const tab = page === 'ex' || page === 'compare' || page === 'newex' ? 'exercises' : page === 'plan' || page === 'import' || page === 'get' || page === 'hevy' || page === 'stretch' ? 'plans' : page === 'importapp' ? 'today' : (page === 'settings' || page === 'words' || page === 'history' || page === 'body' || page === 'cycle' || page === 'welcome' || page === 'workout' || page === 'timer' || page === 'interval') ? 'today' : page;
  timersheet.close();
  if (page !== 'workout') workout.leave();
  // a workout that was only opened (Start never tapped, nothing done) is dropped when you go elsewhere.
  // The timers and an exercise guide are quick trips from the workout, so it waits for you there.
  if (!['workout', 'timer', 'interval', 'ex', 'compare'].includes(page)) await workout.dropUntouched().catch(() => {});
  if (page !== 'timer') timer.leave();
  if (page !== 'interval') interval.leave();
  if (page === 'exercises') await library.render(view);
  else if (page === 'settings') await settings.render(view);
  else if (page === 'ex') await exercise.render(view, decodeURIComponent(parts[1] || ''), parts[2] === 'alt');
  else if (page === 'workout') await workout.render(view);
  else if (page === 'plans') await plans.render(view);
  else if (page === 'timer') await timer.render(view);
  else if (page === 'interval') await interval.render(view, parts[1]);
  else if (page === 'plan') await planedit.render(view, decodeURIComponent(parts[1] || ''));
  else if (page === 'import') await importplan.render(view, parts[1] || '');
  else if (page === 'get') await importplan.renderGet(view, parts[1] || '');
  else if (page === 'newex') await newex.render(view);
  else if (page === 'hevy') await hevyScreen.render(view, decodeURIComponent(parts[1] || ''));
  else if (page === 'words') words.render(view);
  else if (page === 'compare') await compare.render(view, decodeURIComponent(parts[1] || ''), decodeURIComponent(parts[2] || ''));
  else if (page === 'food') await foodScreen.render(view, ...parts.slice(1));
  else if (page === 'body') await bodyScreen.render(view);
  else if (page === 'cycle') await cycleScreen.render(view);
  else if (page === 'stretch') await stretch.render(view, parts[1]);
  else if (page === 'importapp') await importapp.render(view);
  else if (page === 'history') await history.render(view, decodeURIComponent(parts[1] || ''));
  else if (page === 'welcome') await welcome.render(view, parts[1]);
  else if (page === 'today') await today.render(view);
  document.body.classList.toggle('wl-on', page === 'welcome');   // the welcome is full screen: no bottom bar
  const fin = document.getElementById('fin-at');
  if (fin) fin.onclick = async () => { const a = await workout.getActive(); if (a && a.lastSetAt) { await workout.finishAt(a, a.lastSetAt); route(); } };
  document.title = (page === 'today') ? 'GymPal' : persian.tr('GymPal · ' + (page === 'plans' ? 'Workouts' : page[0].toUpperCase() + page.slice(1)));
  tabs.forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  closeSheet();
  // Start button: "+ Start" on Home, just "+" elsewhere, hidden while a workout is running
  plus.classList.toggle('long', page === 'today');
  plus.setAttribute('aria-label', page === 'plans' ? 'Add a workout or plan' : page === 'exercises' ? 'Add an exercise' : 'Start now');
  const active = !!(await workout.getActive());
  // Plans and Exercises: the plus adds a plan or an exercise, also during a workout (Omid, Dec 13: the timer is on the workout page and Home)
  const adds = page === 'plans' || page === 'exercises';
  plus.hidden = !adds && (active || page === 'workout' || page === 'today' || page === 'newex' || page === 'food' || page === 'words' || page === 'compare' || page === 'body' || page === 'cycle' || page === 'stretch');   // Home has everything the sheet offers
  // during a workout the "+" is hidden: a round Timer button takes its place (the workout page has its own in the header)
  document.getElementById('tfab').hidden = !active || adds || ['workout', 'timer', 'interval', 'welcome'].includes(page);
  if (page === 'welcome') plus.hidden = true;
  window.scrollTo(0, keepScroll || 0);
}
addEventListener('hashchange', route);

/* ---------- Back (DESIGN.md "Back goes where you came from") ---------- */
// Every screen's history entry gets a step number, and each step keeps its scroll position. So the phone's Back
// and the in-app back arrows (links with data-back) return to the screen you came from, at the same place.
let step = 0;
const scrolls = new Map();
function markStep() {
  const st = window.history.state;
  if (st && st.gpSheet) return 0;                                   // a sheet's own entry (js/ui/sheet.js)
  if (st && st.gpN) { step = st.gpN; return scrolls.get(step) || 0; }   // came back to a screen: same place
  step++;
  try { window.history.replaceState({ ...(st || {}), gpN: step }, ''); } catch (e) {}
  return 0;
}
addEventListener('scroll', () => { if (!routing) scrolls.set(step, window.scrollY); }, { passive: true });
// an in-app back arrow: go back if you came from another GymPal screen, otherwise (a shared link) follow its link
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-back]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const st = window.history.state;
  if (st && st.gpN > 1) { e.preventDefault(); window.history.back(); }
});

/* ---------- "+" sheet ---------- */
const plus = document.getElementById('plus');
const sheet = document.getElementById('sheet');
const scrim = document.getElementById('scrim');
// mode "timers" (the Home tile "Timer & intervals"): only the timer and the interval types
async function openSheet(mode) {
  const a = await workout.getActive(), tOnly = mode === 'timers';
  document.getElementById('sheet-title').textContent = tOnly ? 'Timer & intervals' : 'Start now';
  document.getElementById('free-start').hidden = tOnly;
  const ti = a ? null : await today.todayInfo(), tr = document.getElementById('today-start');
  document.getElementById('free-label').textContent = a ? 'Continue workout' : ti ? 'Another workout' : 'Start a workout';
  document.getElementById('free-sub').textContent = a ? 'Back to what you started' : 'Just for today';
  tr.hidden = tOnly || !(ti && ti.day.items.length);
  if (!tr.hidden) { document.getElementById('today-sub').textContent = (ti.plan.days.length > 1 ? 'Day ' + (ti.idx + 1) + ' · ' : '') + ti.day.name.replace(/^day\s*\d+\s*[·\-–:]?\s*/i, '') + ' · ~' + ti.mins + ' min'; }
  sheet.hidden = scrim.hidden = false; plus.setAttribute('aria-expanded', 'true');
}
function closeSheet() { sheet.hidden = scrim.hidden = true; plus.setAttribute('aria-expanded', 'false'); }
// On Workouts (#/plans) the round button is a plus for adding a workout or a plan (Omid, Dec 13 and 24): by hand or by link. On Exercises it adds your own exercise. Elsewhere it opens Start now.
const onPlans = () => /^#\/plans(\/|$)/.test(location.hash);
plus.addEventListener('click', () => {
  if (onPlans()) { menu({ title: 'New', actions: [
    ...plans.newActions(),
    { label: 'Add by link', sub: 'A GymPal or Hevy link, or a code', run: () => { plans.wantAddBox(); if (location.hash === '#/plans') route(); else location.hash = '#/plans'; } },
  ] }); return; }
  if (/^#\/exercises(\/|$)/.test(location.hash)) { location.hash = '#/newex'; return; }
  sheet.hidden ? openSheet() : closeSheet();
});
document.addEventListener('gp-timers', () => openSheet('timers'));
scrim.addEventListener('click', closeSheet);
document.getElementById('today-start').addEventListener('click', async () => { await today.startToday(false); closeSheet(); if (location.hash === '#/workout') route(); else location.hash = '#/workout'; });
document.getElementById('free-start').addEventListener('click', async () => { closeSheet(); if (await workout.getActive()) location.hash = '#/workout'; else anotherWorkout(); });
// tapping the tab you are on scrolls to the top
tabs.forEach(a => a.addEventListener('click', () => { if (a.getAttribute('aria-current') === 'page' && (location.hash || '#/today').replace(/\/.*$/, '') === new URL(a.href).hash.replace(/\/.*$/, '')) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }));

/* ---------- storage + iPhone banner ---------- */
const banner = document.getElementById('banner');
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

async function setupStorage() {
  try { await db.open(); } catch (e) { console.warn('IndexedDB unavailable', e); return; }
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  pd.fillOmidWarmup().then(pd.updateOmidPlanV2).then(pd.updateOmidPlanV3);   // one-time steps, see js/plans-data.js
  if (isIOS && !standalone && !(await db.getSetting('hideSafariBanner', false))) {
    banner.innerHTML = '<span>To keep your data safe on iPhone: tap <b>Share</b>, then <b>Add to Home Screen</b>, and open GymPal from there.</span><button id="banner-ok">Got it</button>';
    banner.hidden = false;
    document.getElementById('banner-ok').onclick = () => { banner.hidden = true; db.setSetting('hideSafariBanner', true); };
  }
}

/* ---------- offline ---------- */
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').then(update.watch).catch(e => console.warn('sw', e)));
  // a new version arrived while the Home page is open: show the line
  document.addEventListener('gp-update', () => { if (['', '#/today', '#/'].includes(location.hash)) route(); });
}

// Android home-screen shortcuts open the app as /?action=... (see manifest.webmanifest)
async function shortcut() {
  const action = new URLSearchParams(location.search).get('action');
  if (!action) return;
  window.history.replaceState(null, '', location.pathname + location.hash);  // so a reload doesn't do it again
  try { await db.open(); } catch (e) { return; }
  if (action === 'timer') { location.hash = '#/timer'; return; }
  if (action === 'free') { location.hash = '#/today'; setTimeout(freeWorkout, 400); return; }
  if (action === 'start-today') {
    if (await workout.getActive()) { location.hash = '#/workout'; return; }
    const info = await today.todayInfo();
    // no plan, a rest day (already trained today) or an empty day: stay on Home
    if (!info || info.doneToday || !info.day.items.length) { location.hash = '#/today'; return; }
    await today.startToday(false); location.hash = '#/workout';
  }
}

persian.load().then(shortcut).then(route, route);   // the menu language, before anything is drawn
setupStorage().then(() => season.apply()).catch(() => {});
rest.init();
