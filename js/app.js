import * as db from './db.js';
import * as library from './screens/library.js';
import * as settings from './screens/settings.js';
import * as exercise from './screens/exercise.js';
import * as workout from './screens/workout.js';
import * as plans from './screens/plans.js';
import * as rest from './ui/rest.js';
import * as data from './data.js';

const view = document.getElementById('view');
const tabs = [...document.querySelectorAll('.tabbar a')];

/* ---------- screens (the real ones arrive in the next steps) ---------- */
const screens = {
  async today() {
    const w = await workout.getActive();
    const flash = workout.takeFlash();
    const sm = w ? workout.summary(w) : null;
    const hm = ts => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const idle = w ? Date.now() - (w.lastSetAt || w.startedAt) : 0;
    const stale = w && idle > 45 * 60 * 1000; // a suggestion only, never closes by itself
    const card = !w ? `<p class="muted">What are you doing today? Tap the <b>+</b> to start.</p>
         <div class="card"><b>Welcome to GymPal</b><p class="muted">A free gym guide. No ads, no account, your data stays on your phone.</p></div>`
      : stale ? `<div class="card cont"><b>Still training?</b>
           <span class="muted">${w.lastSetAt ? 'Your last set was at ' + hm(w.lastSetAt) + '.' : 'You started at ' + hm(w.startedAt) + ' and have not ticked a set.'}</span>
           ${w.lastSetAt ? `<button class="btn full" id="fin-at">Finish at ${hm(w.lastSetAt)}</button>` : ''}
           <a class="btn ghost full" href="#/workout">Continue workout</a></div>`
      : `<a class="card cont" href="#/workout"><b>Continue workout</b><span class="muted">${workout.elapsed(w)} · ${sm.sets} sets done · ${sm.total} exercise${sm.total === 1 ? '' : 's'}</span><span class="btn full">Continue</span></a>`;
    return `<a href="#/settings" class="gear" aria-label="Settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg></a><h1>Today</h1>
      ${flash ? `<p class="toast" role="status">${flash} ✓</p>` : ''}${card}`;
  },
  history() { return soon('History', 'Your finished workouts will show up here.'); },
};
function soon(title, text) {
  return `<h1>${title}</h1><div class="empty"><div class="big">🚧</div><p class="muted">${text}</p></div>`;
}

async function route() {
  const parts = location.hash.replace(/^#\//, '').split('/');
  const name = parts[0] || 'today';
  const page = (screens[name] || ['exercises', 'ex', 'settings', 'workout', 'plans'].includes(name)) ? name : 'today';
  const tab = page === 'ex' ? 'exercises' : (page === 'settings' || page === 'workout') ? 'today' : page;
  if (page !== 'workout') workout.leave();
  if (page === 'exercises') await library.render(view);
  else if (page === 'settings') await settings.render(view);
  else if (page === 'ex') await exercise.render(view, decodeURIComponent(parts[1] || ''));
  else if (page === 'workout') await workout.render(view);
  else if (page === 'plans') await plans.render(view);
  else view.innerHTML = await screens[page]();
  const fin = document.getElementById('fin-at');
  if (fin) fin.onclick = async () => { const a = await workout.getActive(); if (a && a.lastSetAt) { await workout.finishAt(a, a.lastSetAt); route(); } };
  document.title = (page === 'today') ? 'GymPal' : 'GymPal · ' + page[0].toUpperCase() + page.slice(1);
  tabs.forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  closeSheet();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- "+" sheet ---------- */
const plus = document.getElementById('plus');
const sheet = document.getElementById('sheet');
const scrim = document.getElementById('scrim');
async function openSheet() {
  const a = await workout.getActive();
  document.getElementById('free-label').textContent = a ? 'Continue workout' : 'Free workout';
  sheet.hidden = scrim.hidden = false; plus.setAttribute('aria-expanded', 'true');
}
function closeSheet() { sheet.hidden = scrim.hidden = true; plus.setAttribute('aria-expanded', 'false'); }
plus.addEventListener('click', () => sheet.hidden ? openSheet() : closeSheet());
scrim.addEventListener('click', closeSheet);
document.getElementById('free-start').addEventListener('click', async () => { rest.unlock(); await workout.startFree(); closeSheet(); if (location.hash === '#/workout') route(); else location.hash = '#/workout'; });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

/* ---------- storage + iPhone banner ---------- */
const banner = document.getElementById('banner');
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

async function setupStorage() {
  try { await db.open(); } catch (e) { console.warn('IndexedDB unavailable', e); return; }
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  if (isIOS && !standalone && !(await db.getSetting('hideSafariBanner', false))) {
    banner.innerHTML = '<span>To keep your data safe on iPhone: tap <b>Share</b>, then <b>Add to Home Screen</b>, and open GymPal from there.</span><button id="banner-ok">Got it</button>';
    banner.hidden = false;
    document.getElementById('banner-ok').onclick = () => { banner.hidden = true; db.setSetting('hideSafariBanner', true); };
  }
}

/* ---------- offline ---------- */
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(e => console.warn('sw', e)));
}

route();
setupStorage();
rest.init();
