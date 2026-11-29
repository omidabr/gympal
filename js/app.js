import * as db from './db.js';
import * as library from './screens/library.js';
import * as settings from './screens/settings.js';
import * as data from './data.js';

const view = document.getElementById('view');
const tabs = [...document.querySelectorAll('.tabbar a')];

/* ---------- screens (the real ones arrive in the next steps) ---------- */
const screens = {
  today() {
    return `<a href="#/settings" class="gear" aria-label="Settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg></a><h1>Today</h1>
      <p class="muted">What are you doing today? Tap the <b>+</b> to start.</p>
      <div class="card"><b>Welcome to GymPal</b><p class="muted">A free gym guide. No ads, no account, your data stays on your phone.</p></div>`;
  },
  plans() { return soon('Plans', 'Plans are coming in a later step.'); },
  history() { return soon('History', 'Your finished workouts will show up here.'); },
};
function soon(title, text) {
  return `<h1>${title}</h1><div class="empty"><div class="big">🚧</div><p class="muted">${text}</p></div>`;
}

async function route() {
  const parts = location.hash.replace(/^#\//, '').split('/');
  const name = parts[0] || 'today';
  const page = (screens[name] || ['exercises', 'ex', 'settings'].includes(name)) ? name : 'today';
  const tab = page === 'ex' ? 'exercises' : page === 'settings' ? 'today' : page;
  if (page === 'exercises') await library.render(view);
  else if (page === 'settings') await settings.render(view);
  else if (page === 'ex') await exercisePlaceholder(decodeURIComponent(parts[1] || ''));
  else view.innerHTML = screens[page]();
  document.title = (page === 'today' || page === 'ex') ? 'GymPal' : 'GymPal · ' + page[0].toUpperCase() + page.slice(1);
  tabs.forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  closeSheet();
  window.scrollTo(0, 0);
}
async function exercisePlaceholder(id) {
  const d = await data.load(); const x = d.byId.get(id);
  view.innerHTML = x
    ? `<p><a href="#/exercises" class="muted">‹ Exercises</a></p><h1>${x.name}</h1><p class="muted">${data.mainLine(x)} · ${x.eq}</p><img src="./img/ex/${encodeURIComponent(x.id)}/0.jpg" alt="" style="width:100%;border-radius:12px"><div class="card muted">The full exercise page (cues, safety, alternatives) is the next step.</div>`
    : '<p><a href="#/exercises">‹ Exercises</a></p><p>Exercise not found.</p>';
}
addEventListener('hashchange', route);

/* ---------- "+" sheet ---------- */
const plus = document.getElementById('plus');
const sheet = document.getElementById('sheet');
const scrim = document.getElementById('scrim');
function openSheet() { sheet.hidden = scrim.hidden = false; plus.setAttribute('aria-expanded', 'true'); }
function closeSheet() { sheet.hidden = scrim.hidden = true; plus.setAttribute('aria-expanded', 'false'); }
plus.addEventListener('click', () => sheet.hidden ? openSheet() : closeSheet());
scrim.addEventListener('click', closeSheet);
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
