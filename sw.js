// GymPal service worker: app files + data are saved for offline; photos are saved as you view them (light offline version).
// Bump CACHE on every release that changes a cached file.
const CACHE = 'gympal-v108';
const PHOTOS = 'gympal-photos-v2';  // v2: photos swapped for drawings, so old saved photos are dropped
const MAX_PHOTOS = 400;
// Pictures redrawn in this release: dropped from the photo cache when it activates, so the new drawing loads.
// (Harmless if left in: they are just fetched again once. Replace the list when other pictures change.)
const REDRAWN = ['Single_Leg_Calf_Raise_Step', 'Half_Kneeling_Band_Pulldown', 'Supported_Bridge', 'Reclined_Butterfly', 'Legs_Up_The_Wall',
  'Belly_Breathing', 'Relaxation_Breathing', 'Thread_The_Needle', 'Half_Kneeling_Ankle_Rock', 'Hip_90_90_Switch'];
const SHELL = [
  './', './index.html', './manifest.webmanifest', './icons/shortcut-start.png', './icons/shortcut-free.png', './icons/shortcut-timer.png', './css/tokens.css', './css/app.css', './css/rtl.css', './fonts/inter-latin-wght-normal.woff2', './fonts/space-grotesk-latin-wght-normal.woff2', './js/ui/digits.js', './js/food.js', './js/screens/food.js', './js/screens/foodtraining.js', './js/foods.js', './js/screens/diary.js', './js/screens/foodcalc.js', './js/screens/foodenergy.js', './js/ui/amount.js', './js/ui/ownfood.js', './js/units.js', './js/exportcsv.js', './js/ui/monthcal.js', './js/ui/printplan.js', './js/ui/rir.js', './js/body.js', './js/cycle.js', './js/lock.js', './js/ui/password.js', './js/ui/picture.js', './js/screens/body.js', './js/screens/cycle.js', './js/screens/stretch.js', './js/ui/protein.js', './js/ui/swap.js', './js/ui/moving.js', './js/screens/words.js', './js/screens/compare.js', './js/ui/sheet.js', './js/duration.js', './js/estimate.js',
  './js/app.js', './js/db.js', './js/data.js', './js/screens/library.js', './js/screens/settings.js', './js/screens/exercise.js', './js/screens/workout.js', './js/screens/plans.js', './js/screens/today.js', './js/screens/timer.js', './js/screens/interval.js', './js/screens/planedit.js', './js/screens/history.js', './js/screens/importplan.js', './js/backup.js', './js/oldimport.js', './js/share.js', './js/plans-data.js', './js/ui/bodymap.js', './js/ui/rest.js', './js/ui/plates.js', './js/ui/gear.js', './js/ui/links.js', './js/ui/update.js', './js/ui/undo.js', './js/errlog.js', './js/config.js', './js/ui/report.js', './js/ui/progress.js', './js/ui/weekly.js', './js/ui/pain.js', './js/ics.js', './js/importcsv.js', './js/screens/importapp.js', './js/ui/calendar.js', './js/version.js', './js/ui/lang.js', './js/persian.js', './js/ui/timersheet.js', './js/calories.js', './js/ui/cardio.js', './js/ui/warmup.js', './js/ui/warmsets.js', './js/ui/holdtimer.js', './js/ui/tblock.js', './js/ui/freestart.js', './js/screens/welcome.js', './js/ui/hold.js', './js/ui/menus.js', './js/ui/season.js', './js/screens/newex.js', './js/hevy.js', './js/screens/hevy.js', './js/circuit.js', './js/screens/circuit.js',
  './data/exercises.json', './data/synonyms.json', './data/foods.json', './data/example-plans.json', './data/old-app-map.json', './data/i18n/fa.json', './data/i18n/ui-fa.txt', './data/i18n/it.json', './data/i18n/fa-text.json', './data/i18n/it-text.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
  // no skipWaiting here: the new version waits until the person taps "Refresh" on Home (js/ui/update.js)
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== PHOTOS && k.startsWith('gympal')).map(k => caches.delete(k))))
    .then(() => caches.open(PHOTOS)).then(async c => {
      for (const req of await c.keys()) if (REDRAWN.some(id => req.url.includes('/img/ex/' + id + '/'))) await c.delete(req);
    })
    .then(() => self.clients.claim()));
});

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_PHOTOS; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/img/ex/')) {
    e.respondWith(caches.open(PHOTOS).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req, { cache: 'no-cache' });  // ask the server, so a swapped picture is never taken from an old browser copy
      if (res.ok) { c.put(req, res.clone()); trim(c); }
      return res;
    }));
    return;
  }
  // app files: network first, so an update shows up straight away.
  // Saved copy if offline, or if the network takes more than 3 seconds.
  e.respondWith(caches.open(CACHE).then(async c => {
    const fromCache = () => c.match(req, { ignoreSearch: true }).then(h => h || (req.mode === 'navigate' ? c.match('./index.html') : undefined));
    const net = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
    const slow = new Promise(r => setTimeout(r, 3000)).then(async () => (await fromCache()) || net);
    try { return await Promise.race([net, slow]); }
    catch (err) { return (await fromCache()) || Response.error(); }
  }));
});
