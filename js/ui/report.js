// "Report a problem": opens WhatsApp or the email app with a ready message. The person can read and edit it before sending.
// The message holds only technical facts: no workout data, plans or names.
import { APP_VERSION } from '../version.js';
import { OMID_WHATSAPP, OMID_EMAIL, isPlaceholder } from '../config.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const when = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };

export function message() {
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const errs = (window.gympalErrors ? window.gympalErrors() : []).slice(-5);
  return ['What happened:', '', '', '---',
    'App version: ' + APP_VERSION,
    'Device: ' + navigator.userAgent,
    'Screen: ' + screen.width + 'x' + screen.height + ' (window ' + innerWidth + 'x' + innerHeight + ')',
    'Installed: ' + (standalone ? 'yes, installed app' : 'no, in the browser'),
    'Last errors: ' + (errs.length ? '' : 'none'),
    ...errs.map(e => '- ' + when(e.t) + ' · ' + e.m + (e.f ? ' · ' + e.f : ''))].join('\n');
}
export const whatsappUrl = msg => `https://wa.me/${OMID_WHATSAPP}?text=${encodeURIComponent(msg)}`;
export const emailUrl = msg => `mailto:${OMID_EMAIL}?subject=GymPal%20problem&body=${encodeURIComponent(msg)}`;

export function openSheet() {
  const msg = message(), wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Report a problem">
    <div class="sheet-head"><h2>Report a problem</h2></div>
    <p class="muted small">This opens WhatsApp or your email with a message already written. You can read and change it before you send. It has no workout data, plans or names.</p>
    <div class="rp-b"><a class="btn full" id="rp-wa" href="${esc(whatsappUrl(msg))}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a class="btn ghost full" id="rp-mail" href="${esc(emailUrl(msg))}">Email</a></div>
    <p class="small muted" id="rp-note" role="status" hidden>Omid hasn't added his contact details yet, so this can't send anything. (See js/config.js.)</p>
    <details class="rp-pre"><summary class="small">See the message</summary><pre>${esc(msg)}</pre></details></section>`;
  document.body.appendChild(wrap);
  wrap.querySelector('.scrim').onclick = () => wrap.remove();
  const note = wrap.querySelector('#rp-note');
  for (const [id, v] of [['#rp-wa', OMID_WHATSAPP], ['#rp-mail', OMID_EMAIL]]) {
    if (isPlaceholder(v)) wrap.querySelector(id).addEventListener('click', e => { e.preventDefault(); note.hidden = false; });
  }
}
