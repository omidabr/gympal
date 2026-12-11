// Hold to open options (DESIGN.md "Hold for options"): hold a row about half a second and a small sheet of
// actions slides up. A normal tap still does what it always did. Right-click opens the same sheet on a computer.
import { closed } from './sheet.js';
const HOLD_MS = 500, SLOP = 10;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// what each kind of row opens: on('plan', row => ...). Rows say their kind in data-hold="plan" and carry data-id.
const kinds = {};
export const on = (kind, open) => { kinds[kind] = open; };
const rowOf = e => { const r = e.target && e.target.closest ? e.target.closest('[data-hold]') : null; return r && kinds[r.dataset.hold] ? r : null; };
const show = r => kinds[r.dataset.hold](r.dataset.id, r);

// one set of listeners for the whole app, so screens only have to mark their rows
let t = null, x0 = 0, y0 = 0, row = null, fired = false;
const cancel = () => { clearTimeout(t); t = null; if (row) row.classList.remove('holding'); row = null; };
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  cancel(); fired = false;
  const r = rowOf(e); if (!r) return;
  row = r; x0 = e.clientX; y0 = e.clientY;
  r.classList.add('holding');
  t = setTimeout(() => {
    const r2 = row; cancel(); if (!r2) return;
    fired = true;
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {}   // Android only; iPhone web apps cannot vibrate
    show(r2);
  }, HOLD_MS);
});
document.addEventListener('pointermove', e => { if (row && Math.hypot(e.clientX - x0, e.clientY - y0) > SLOP) cancel(); });
['pointerup', 'pointercancel'].forEach(k => document.addEventListener(k, cancel));
addEventListener('scroll', cancel, true);
// the tap that ends a hold must not also open the row
document.addEventListener('click', e => { if (fired && rowOf(e)) { e.preventDefault(); e.stopPropagation(); } fired = false; }, true);
// Android shows its own link menu on a long press, and a computer one on right-click: show ours instead
document.addEventListener('contextmenu', e => {
  const r = rowOf(e); if (!r) return;
  e.preventDefault();
  if (!fired) { cancel(); fired = true; show(r); }   // stays on until the next touch, so a tap that may follow is ignored
});

// opts: { title, sub, actions: [{ label, sub, run, hidden }] }; the sheet closes before an action runs
export function menu({ title, sub, actions }) {
  const list = actions.filter(a => a && !a.hidden);
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div>
    <section class="sheet hold-menu" style="z-index:41;padding-bottom:calc(var(--safe-b) + 24px)" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-head"><div class="hold-t"><h2>${esc(title)}</h2>${sub ? `<p class="muted small">${esc(sub)}</p>` : ''}</div><button class="btn ghost" type="button">Close</button></div>
      <div class="list sheet-list">${list.map((a, i) => `<button class="row" type="button" data-act="${i}"><span><b>${esc(a.label)}</b>${a.sub ? `<small>${esc(a.sub)}</small>` : ''}</span></button>`).join('')}</div>
    </section>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  // the finger that held the row is still down when the sheet opens: its lift must not close the sheet or pick an action
  let armed = false;
  wrap.addEventListener('pointerdown', () => { armed = true; });
  wrap.addEventListener('keydown', () => { armed = true; });
  wrap.addEventListener('click', e => { if (e.isTrusted && !armed) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  wrap.querySelector('.scrim').onclick = close;
  wrap.querySelector('.sheet-head .btn').onclick = close;
  wrap.querySelector('.sheet-list').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    // wait until the sheet's Back step is gone, so an action that opens a screen doesn't leave an extra Back step
    close(); closed().then(() => list[+b.dataset.act].run());
  });
  const first = wrap.querySelector('[data-act]'); if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
  return close;
}

// share a link or text through the phone's share sheet, else copy it. Returns a short message to show, or ''.
export async function shareOut({ title, text, url }) {
  try { if (navigator.share) { await navigator.share(url ? { title, text, url } : { title, text }); return ''; } }
  catch (e) { if (e && e.name === 'AbortError') return ''; }
  const all = url ? text + '\n' + url : text;
  try { await navigator.clipboard.writeText(all); return url ? 'Link copied. Paste it in a message.' : 'Copied. Paste it in a message.'; }
  catch (e) { return 'Could not share or copy on this phone.'; }
}
