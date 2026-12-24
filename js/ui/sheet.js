// Shared sheet behaviour (docs/design/DESIGN-SYSTEM.md, "Sheet"): every sheet gets a visible 48px close button,
// closes on swipe down, on the scrim and on the phone's Back button. Watches the page, so each sheet only has to
// have a ".sheet" element next to its ".scrim" (the Start now sheet has #sheet + #scrim).
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
let tracking = null;      // the sheet element we pushed a history entry for
let pushed = false;

function visible(el) { return !el.hidden && el.isConnected; }
function openOnes() { return [...document.querySelectorAll('.sheet')].filter(visible); }
function scrimOf(sheet) {
  const p = sheet.previousElementSibling;
  return p && p.classList.contains('scrim') ? p : document.getElementById('scrim');
}
export function closeTop() {
  const s = openOnes().pop();
  if (!s) return false;
  const sc = scrimOf(s);
  if (sc) sc.click(); else s.remove();
  return true;
}

function enhance(sheet) {
  if (sheet.dataset.sx) return;
  sheet.dataset.sx = '1';
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
  const head = sheet.querySelector('.sheet-head');
  if (head && !head.querySelector('.sheet-x')) {
    // a plain "Close" button is replaced by the round x
    head.querySelectorAll('button').forEach(b => { if (/^(close|بستن)$/i.test(b.textContent.trim())) b.remove(); });
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'sheet-x'; x.setAttribute('aria-label', 'Close'); x.innerHTML = X;
    head.appendChild(x);
  }
  const x = sheet.querySelector('.sheet-x');
  if (x && !x.dataset.bound) { x.dataset.bound = '1'; x.addEventListener('click', () => closeTop()); }
  // swipe down from the grabber / title area
  let y0 = null, dy = 0, pid = null;
  const zone = e => { const r = sheet.getBoundingClientRect(); return e.clientY - r.top < 64 && !e.target.closest('button,a,input,select,textarea'); };
  sheet.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !zone(e)) return; y0 = e.clientY; dy = 0; pid = e.pointerId; sheet.style.animation = 'none'; });
  sheet.addEventListener('pointermove', e => {
    if (y0 === null || e.pointerId !== pid) return;
    dy = Math.max(0, e.clientY - y0);
    sheet.style.transform = 'translateY(' + dy + 'px)';
  });
  const end = e => {
    if (y0 === null || e.pointerId !== pid) return;
    const go = dy > 80; y0 = null; sheet.style.transform = '';
    if (go) closeTop();
  };
  sheet.addEventListener('pointerup', end); sheet.addEventListener('pointercancel', end);
}

function sync() {
  const open = openOnes();
  open.forEach(enhance);
  if (open.length > 1) {                    // one sheet at a time: the new one wins, the older closes
    const keep = open[open.length - 1];
    open.slice(0, -1).forEach(s => { const sc = scrimOf(s); if (s.id === 'sheet' && sc) sc.click(); });
    void keep;
  }
  if (open.length && !pushed) {
    pushed = true; tracking = open[open.length - 1];
    try { history.pushState({ gpSheet: 1 }, ''); } catch (e) {}
  } else if (!open.length && pushed) {
    pushed = false; tracking = null;
    // the sheet closed without Back: take our extra history entry away again (not if the person moved on to another page)
    if (history.state && history.state.gpSheet) { skipPop = true; try { history.back(); } catch (e) {} }
  }
}
let skipPop = false, waiting = [];
const done = () => { const w = waiting; waiting = []; w.forEach(f => f()); };
// resolves once a sheet that just closed has taken its Back step away (at most half a second)
export function closed() {
  return new Promise(res => setTimeout(() => { if (!skipPop) return res(); waiting.push(res); setTimeout(done, 500); }, 0));
}
addEventListener('popstate', () => {
  if (skipPop) { skipPop = false; done(); return; }
  if (pushed) { pushed = false; tracking = null; closeTop(); }
});

let queued = false;
new MutationObserver(() => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; sync(); }); })
  .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
addEventListener('keydown', e => { if (e.key === 'Escape') closeTop(); });
