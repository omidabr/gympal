// The exercise language switch: EN · فا · IT. Changes exercise names and guides only; the rest of the app stays English.
import * as data from '../data.js';

export const switchHTML = (cls = '') => `<div class="lang-sw ${cls}" role="group" aria-label="Exercise language">${data.LANGS.map(([k, short, full]) =>
  `<button type="button" class="lang-b${data.lang() === k ? ' on' : ''}" data-lang="${k}" aria-pressed="${data.lang() === k}" lang="${k}" title="${full}">${short}</button>`).join('')}</div>`;

// tap a language: save it, read the exercise list again and draw the same screen again
export function wire(root, after) {
  root.querySelectorAll('[data-lang]').forEach(b => b.onclick = async () => {
    if (b.dataset.lang === data.lang()) return;
    await data.setLang(b.dataset.lang);
    await data.load();
    if (after) after(); else dispatchEvent(new HashChangeEvent('hashchange'));
  });
}
