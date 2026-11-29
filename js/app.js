import * as db from './db.js';

const view = document.getElementById('view');
const tabs = [...document.querySelectorAll('.tabbar a')];

/* ---------- screens (the real ones arrive in the next steps) ---------- */
const screens = {
  today() {
    return `<h1>Today</h1>
      <p class="muted">What are you doing today? Tap the <b>+</b> to start.</p>
      <div class="card"><b>Welcome to GymPal</b><p class="muted">A free gym guide. No ads, no account, your data stays on your phone.</p></div>`;
  },
  exercises() { return soon('Exercises', 'The exercise library is the next step.'); },
  plans() { return soon('Plans', 'Plans are coming in a later step.'); },
  history() { return soon('History', 'Your finished workouts will show up here.'); },
};
function soon(title, text) {
  return `<h1>${title}</h1><div class="empty"><div class="big">🚧</div><p class="muted">${text}</p></div>`;
}

function route() {
  const name = (location.hash.replace(/^#\//, '').split('/')[0]) || 'today';
  const page = screens[name] ? name : 'today';
  view.innerHTML = screens[page]();
  document.title = page === 'today' ? 'GymPal' : 'GymPal · ' + page[0].toUpperCase() + page.slice(1);
  tabs.forEach(a => a.dataset.tab === page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  closeSheet();
  window.scrollTo(0, 0);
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
