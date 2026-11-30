// "New version ready": the service worker waits until the person taps Refresh (see sw.js).
let reg = null, waiting = false;
export const isWaiting = () => waiting;

function mark() { waiting = true; document.dispatchEvent(new Event('gp-update')); }

export function watch(r) {
  if (!r) return;
  reg = r;
  if (r.waiting && navigator.serviceWorker.controller) mark();
  r.addEventListener('updatefound', () => {
    const n = r.installing;
    if (n) n.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) mark(); });
  });
  // look for a new version whenever the app comes back to the front
  document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
}

// Workout progress is saved after every set, so a reload loses nothing.
export function apply() {
  const w = reg && reg.waiting;
  if (!w) { location.reload(); return; }
  let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done) { done = true; location.reload(); } });
  w.postMessage({ type: 'SKIP_WAITING' });
}
