// The start and end pictures take turns, so you see the movement (exercise page). Tap to pause, tap again to go on.
// Pausing counts for every exercise until the app is closed. With "reduce motion" on the phone, or when there are
// not two pictures, the still pictures are shown side by side as before.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let paused = false;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator.connection && navigator.connection.saveData);
const ICON = '<i class="mv-i" aria-hidden="true"><svg class="mv-pause" viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg><svg class="mv-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></i>';

export function photosHTML(x) {
  const src = i => `./img/ex/${encodeURIComponent(x.id)}/${i}.jpg`, n = Math.min(x.photos, 2);
  const img = i => `<img src="${src(i)}" alt="${esc(x.name)}, ${i ? 'end' : 'start'} position" loading="lazy">`;
  if (n < 2 || still()) return `<div class="photos">${Array.from({ length: n }, (_, i) => img(i)).join('')}</div>`;
  return `<button class="mv${paused ? ' paused' : ''}" type="button" data-mv aria-pressed="${paused}" aria-label="${esc(x.name)}: pause or play the pictures">${img(0)}${img(1)}${ICON}</button>`;
}
export function wire(root) {
  root.addEventListener('click', e => {
    if (!e.target.closest('[data-mv]')) return;
    paused = !paused;
    root.querySelectorAll('[data-mv]').forEach(b => {
      // stop on the picture that is showing, never halfway between the two
      const end = b.querySelectorAll('img')[1];
      end.style.opacity = paused ? (+getComputedStyle(end).opacity > .5 ? 1 : 0) : '';
      b.classList.toggle('paused', paused); b.setAttribute('aria-pressed', paused);
    });
  });
  // a picture that cannot be loaded (offline, not seen before): show the one that did
  root.addEventListener('error', e => { const b = e.target.closest && e.target.closest('[data-mv]'); if (b) b.classList.add(e.target === b.querySelector('img') ? 'only-end' : 'only-start'); }, true);
}
