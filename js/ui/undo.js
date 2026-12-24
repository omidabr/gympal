// Undo instead of "Are you sure?": delete at once, then a 6 s toast with Undo.
// Only one toast at a time: a new one replaces the old one, and the old delete becomes final.
// A real confirmation dialog is kept only for deleting a whole plan and restoring a backup.
let timer, undoFn = null;

// One toast at a time (design system: Toast). With an action it stays 10 s, without 4 s.
function bar() {
  let el = document.getElementById('utoast');
  if (!el) {
    el = document.createElement('div'); el.id = 'utoast'; el.className = 'utoast'; el.setAttribute('role', 'status'); el.hidden = true;
    el.innerHTML = '<span id="utoast-msg"></span><button type="button" id="utoast-btn">Undo</button>';
    document.body.appendChild(el);
    el.querySelector('button').onclick = async () => {
      const fn = undoFn; hide();
      if (fn) { try { await fn(); } catch (e) { console.warn('undo failed', e); } refresh(); }
    };
  }
  return el;
}
function hide() { clearTimeout(timer); undoFn = null; const el = document.getElementById('utoast'); if (el) el.hidden = true; }

// Draw the screen again from what is saved.
export const refresh = () => dispatchEvent(new Event('hashchange'));

// "Set deleted" + Undo
export function show(what, undo) {
  const el = bar();
  undoFn = undo || null;
  el.querySelector('#utoast-msg').textContent = what || 'Deleted';
  el.querySelector('button').hidden = !undo;
  el.hidden = false;
  clearTimeout(timer); timer = setTimeout(hide, undo ? 10000 : 4000);
}
// a message with no action (4 s)
export const notice = msg => show(msg, null);

export function confirmDialog({ title, text, ok = 'OK', no = 'Cancel' }) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div class="scrim" style="z-index:70"></div><section class="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t">
      <h2 id="dlg-t">${title}</h2><p class="muted">${text}</p>
      <div class="dlg-b"><button class="btn ghost" type="button" id="dlg-no">${no}</button><button class="btn" type="button" id="dlg-ok">${ok}</button></div></section>`;
    document.body.appendChild(wrap);
    const done = v => { wrap.remove(); resolve(v); };
    wrap.querySelector('#dlg-no').onclick = () => done(false);
    wrap.querySelector('.scrim').onclick = () => done(false);
    wrap.querySelector('#dlg-ok').onclick = () => done(true);
    wrap.querySelector('#dlg-no').focus();
  });
}
