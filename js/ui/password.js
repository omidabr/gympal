// Ask for a password in a sheet. ask({ make: true }) = choose one for a backup file (typed twice); otherwise type the one of a file.
// check(password) may return a message to stay open ("Wrong password"). Resolves to the password, or null when closed.
export function ask({ make = false, check = async () => '' } = {}) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    const field = (id, label) => `<label class="ie-l">${label} <input class="search" type="password" id="${id}" maxlength="200" autocomplete="${make ? 'new-password' : 'off'}" autocapitalize="none" spellcheck="false"></label>`;
    wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Password">
      <div class="sheet-head"><h2>${make ? 'Backup with a password' : 'This backup has a password'}</h2></div>
      <p class="muted small">${make ? '<b>If you lose the password, nobody can open the file, also not GymPal.</b> Write it down somewhere safe. A few random words work well.' : 'Type the password you chose when you saved it.'}</p>
      <form>${field('pw1', 'Password')}${make ? field('pw2', 'The same again') : ''}<p class="small" id="pw-msg" role="status"></p>
      <button class="btn full" type="submit">${make ? 'Save the backup' : 'Open'}</button></form></section>`;
    document.body.appendChild(wrap);
    const q = s => wrap.querySelector(s); let done = false;
    const end = v => { if (done) return; done = true; seen.disconnect(); wrap.remove(); resolve(v); };
    // every way of closing the sheet (x, swipe down, Back) counts as "no"
    const seen = new MutationObserver(() => { if (!document.body.contains(wrap)) end(null); }); seen.observe(document.body, { childList: true });
    q('.scrim').onclick = () => end(null);
    q('form').onsubmit = async e => {
      e.preventDefault(); const p = q('#pw1').value, msg = q('#pw-msg'), b = q('button[type=submit]');
      if (make && p.length < 8) { msg.textContent = 'Use at least 8 characters.'; return; }
      if (!p) return;
      if (make && p !== q('#pw2').value) { msg.textContent = 'The two passwords are not the same.'; return; }
      msg.textContent = 'One moment…'; b.disabled = true;
      const bad = await check(p); if (!done) b.disabled = false;
      if (bad) msg.textContent = bad; else end(p);
    };
    setTimeout(() => q('#pw1').focus(), 50);
  });
}
