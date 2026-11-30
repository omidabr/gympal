// "Learn more" links: plain outbound links to YouTube Shorts and Google. No player, no keys, no tracking.
// Omid will replace this with YouTube's own "Type → Shorts" filter value later.
export const SHORTS_FILTER = 'EgIYAQ%3D%3D';

const query = x => encodeURIComponent((x.searchName || x.name || '').trim());
export const shortsUrl = x => `https://www.youtube.com/results?search_query=${query(x)}+form+%23shorts&sp=${SHORTS_FILTER}`;
export const googleUrl = x => `https://www.google.com/search?q=${query(x)}+exercise+how+to`;

const OUT = 'target="_blank" rel="noopener noreferrer" data-learn';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" class="fill"><path d="M8 5v14l11-7z"/></svg>';
const SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>';

export function learnMoreHTML(x) {
  return `<div class="learn"><b class="learn-t">Learn more</b>
    <div class="learn-row">
      <a class="learn-b" href="${shortsUrl(x)}" ${OUT}>${PLAY}<span>YouTube Shorts</span></a>
      <a class="learn-b" href="${googleUrl(x)}" ${OUT}>${SEARCH}<span>Google</span></a>
    </div>
    <p class="muted small">Videos are from YouTube creators, not checked by GymPal. If something looks unsafe, follow the safety notes above.</p></div>`;
}

export const videoLinkHTML = x => `<a class="small" href="${shortsUrl(x)}" ${OUT}>Video ›</a>`;

let timer;
export function toast(msg) {
  let el = document.getElementById('gtoast');
  if (!el) { el = document.createElement('div'); el.id = 'gtoast'; el.className = 'gtoast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false;
  clearTimeout(timer); timer = setTimeout(() => { el.hidden = true; }, 3500);
}

// Offline: the links stay visible and tappable, but we say why nothing opens.
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-learn]');
  if (a && navigator.onLine === false) { e.preventDefault(); toast("Needs internet — try again when you're online"); }
});
