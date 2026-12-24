// "Share as a picture": a clean card of one workout, drawn on the phone. The person sees it first; weights only when they tick them.
import { date, on, tr } from '../persian.js';
import * as data from '../data.js';
import * as cir from '../circuit.js';
import * as U from '../units.js';
import { mins, hasTime } from '../duration.js';
import { saveFile } from '../backup.js';
import { notice } from './undo.js';

const W = 1080, PAD = 84, MAX = 10;   // px; at most 10 exercises, then "+ 3 more"
const done = it => (it.sets || []).filter(s => s.done && !s.warmup);
function setText(s, log) {
  if (s.min) return s.min + ' min';
  if (s.sec) return s.sec + ' s';
  const kg = s.kg !== '' && s.kg != null && log !== 'assist' ? U.show(s.kg) + '×' : '';
  return kg + (s.reps ?? '');
}

export async function draw(w, d, weights) {
  await Promise.all(['700 64px "Space Grotesk"', '600 40px Inter', '400 32px Inter'].map(f => document.fonts.load(f).catch(() => {})));
  const items = (w.items || []).filter(it => done(it).length), list = items.slice(0, MAX), row = weights ? 118 : 84;
  const H = Math.max(1080, 560 + list.length * row + (items.length > MAX ? 60 : 0) + 120);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), rtl = data.lang() === 'fa';
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  // with Persian menus the whole card is right to left
  const P = on(), side = x => (P ? W - x : x), al = P ? 'right' : 'left', dr = P ? 'rtl' : 'ltr';
  // one line that never runs off the card: long names end in "…"
  const text = (s, x, y, font, color, max = W - 2 * PAD, align = 'left', dir = 'ltr') => {
    g.font = font; g.fillStyle = color; g.textAlign = align; g.direction = dir; let t = String(s);
    if (g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; }
    g.fillText(t, x, y);
  };
  const D = '"Space Grotesk",system-ui,sans-serif', B = 'Inter,system-ui,sans-serif', ink = '#111', grey = '#5e5e5e';
  text(date(new Date(w.startedAt), { weekday: 'long', day: 'numeric', month: 'long' }), side(PAD), 130, '400 34px ' + B, grey, undefined, al, dr);
  const planName = data.planDayName(w.name), far = P || (rtl && !!planName);
  text(planName || tr(w.name), far ? W - PAD : PAD, 215, '700 68px ' + D, ink, undefined, far ? 'right' : 'left', far ? 'rtl' : 'ltr');
  const sets = items.reduce((n, it) => n + done(it).length, 0);
  const stats = [hasTime(w) ? [mins(w), 'minutes'] : null, [sets, sets === 1 ? 'set' : 'sets'], [items.length, items.length === 1 ? 'exercise' : 'exercises']].filter(Boolean);
  stats.forEach(([n, l], i) => { const x = side(PAD + i * 300); text(tr(n), x, 340, '700 84px ' + D, ink, 280, al, dr); text(tr(l), x, 390, '400 32px ' + B, grey, 280, al, dr); });
  g.fillStyle = '#e3e3e3'; g.fillRect(PAD, 440, W - 2 * PAD, 2);
  list.forEach((it, i) => {
    const x = d.byId.get(it.exerciseId), s = done(it), y = 520 + i * row, name = x ? x.name : it.exerciseId, n = tr(s.length + (s.length === 1 ? ' set' : ' sets'));
    text(name, rtl ? W - PAD : PAD, y, '600 40px ' + B, ink, W - 2 * PAD - 170, rtl ? 'right' : 'left', rtl ? 'rtl' : 'ltr');
    text(n, rtl ? PAD : W - PAD, y, '400 34px ' + B, grey, 160, rtl ? 'left' : 'right', dr);
    if (weights) text(s.map(z => tr(setText(z, x && x.log))).filter(Boolean).join('   ') + (s.some(z => z.kg && x && x.log !== 'assist') ? '  ' + tr(U.unit()) + ' × ' + tr('reps') : ''), rtl ? W - PAD : PAD, y + 46, '400 32px ' + B, grey, undefined, rtl ? 'right' : 'left', dr);
  });
  if (items.length > MAX) text(tr('+ ' + (items.length - MAX) + ' more'), side(PAD), 520 + MAX * row, '400 34px ' + B, grey, undefined, al, dr);
  text('GymPal', side(PAD), H - 70, '700 38px ' + D, ink, undefined, al);
  return c;
}

export function openSheet(w, d) {
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet pic" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Share as a picture">
    <div class="sheet-head"><h2>Share as a picture</h2></div><img id="pc-img" alt="Preview of the picture">
    <label class="check"><input type="checkbox" id="pc-w"> Show weights and reps</label>
    <button class="btn full" type="button" id="pc-go" disabled>Share</button><button class="btn-text" type="button" id="pc-dl">Save the picture</button></section>`;
  document.body.appendChild(wrap);
  const q = s => wrap.querySelector(s); let file = null, url = '', turn = 0;
  const paint = async () => {
    const mine = ++turn, c = await draw(w, d, q('#pc-w').checked), blob = await new Promise(r => c.toBlob(r, 'image/png'));
    if (mine !== turn || !blob) return;
    file = new File([blob], 'gympal-workout.png', { type: 'image/png' });
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob); q('#pc-img').src = url;
    const can = !!(navigator.canShare && navigator.canShare({ files: [file] })); q('#pc-go').hidden = !can; q('#pc-go').disabled = false; q('#pc-dl').className = can ? 'btn-text' : 'btn full';
  };
  q('.scrim').onclick = () => wrap.remove();
  q('#pc-w').onchange = paint;
  q('#pc-go').onclick = async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e && e.name !== 'AbortError') notice('Could not share. Save the picture instead.'); } };
  q('#pc-dl').onclick = async () => { if (file && await saveFile(file, 'GymPal workout')) notice('Picture saved'); };
  paint();
}
