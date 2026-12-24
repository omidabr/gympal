// Persian menus and the Persian calendar. Both are off until switched on in Settings, and only offered when the
// exercise language is Farsi (DESIGN.md "Persian menus and calendar"). When off, nothing here is loaded or changed.
//
// The screens are written in English. With the menus on, every text that appears on the page is looked up in
// data/i18n/ui-fa.txt and replaced before it is painted. A text that is not in the file stays English.
// Spoken words, shared texts, calendar files and spreadsheets stay English, because they don't pass through the page.
import * as db from './db.js';

let menus = false, cal = false;
export const on = () => menus;          // the menus are in Persian, right to left
export const calendar = () => cal;      // dates in the Persian calendar
export const side = () => (menus ? -1 : 1);   // sideways scrolling counts the other way when the page is right to left

const wanted = async () => {
  const [lang, m, c] = await Promise.all([db.getSetting('exLang', 'en'), db.getSetting('faMenus', false), db.getSetting('faCal', false)]);
  return [lang === 'fa' && !!m, lang === 'fa' && !!c];
};
// after a change of language or of the two switches: open the page again when that changes the menus or the dates
export async function recheck() {
  const [m, c] = await wanted();
  if (m !== menus || c !== cal) { mark(m); location.reload(); }
}
// index.html reads this mark, so the page is right to left from the first moment (settings are only known a little later)
const mark = m => { try { m ? localStorage.setItem('gympalFa', '1') : localStorage.removeItem('gympalFa'); } catch (e) {} };

export async function load() {
  try {
    [menus, cal] = await wanted();
    if (menus) {
      const txt = await fetch('./data/i18n/ui-fa.txt').then(r => (r.ok ? r.text() : ''));
      if (txt) read(txt); else menus = false;
    }
  } catch (e) { menus = false; }
  mark(menus);
  const h = document.documentElement;
  if (menus) h.dir = 'rtl'; else h.removeAttribute('dir'); h.lang = menus ? 'fa' : 'en';
  const css = document.getElementById('rtl-css');
  if (menus && !css) document.head.insertAdjacentHTML('beforeend', '<link id="rtl-css" rel="stylesheet" href="./css/rtl.css?v=65">');
  if (!menus && css) css.remove();
  if (menus) {
    apply(document.body);
    new MutationObserver(list => {
      for (const r of list) {
        if (r.type === 'characterData') text(r.target);
        else if (r.type === 'attributes') attr(r.target, r.attributeName);
        else r.addedNodes.forEach(n => (n.nodeType === 3 ? text(n) : n.nodeType === 1 && apply(n)));
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  h.classList.remove('fa-wait');
}

/* ---------- the word list ---------- */
// One text per line: English | Persian. {} = anything, {n} = a number, (s) = with or without that s.
// The Persian side takes the pieces in order ({}), or by number ({2} {1}).
const exact = new Map(), lower = new Map(), cache = new Map();
let pats = [];
const NUM = '([\\d۰-۹½¼¾][\\d۰-۹.,:/–~½¼¾+%-]*)';
function read(txt) {
  for (const line of txt.split('\n')) {
    const i = line.indexOf(' | '); if (i < 0 || line[0] === '#') continue;
    add(line.slice(0, i).trim(), line.slice(i + 3).trim());
    if (line.startsWith('· ')) add(line.slice(2, i).trim(), line.slice(i + 5).trim());   // the same without its leading dot
  }
  pats.sort((a, b) => b.len - a.len);   // the most exact line wins
}
function add(en, fa) {
  if (!fa) return;
  if (!/\{n?\}|\(s\)/.test(en)) { exact.set(en, fa); lower.set(en.toLowerCase(), fa); return; }
  const re = en.split(/(\{n?\}|\(s\))/).map(p => p === '{}' ? '(.+?)' : p === '{n}' ? NUM : p === '(s)' ? 's?' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('');
  pats.push({ re: new RegExp('^' + re + '$', 's'), fa, len: en.replace(/\{n?\}|\(s\)/g, '').length + (en.includes('{n}') ? .5 : 0) });
}

const FA = '۰۱۲۳۴۵۶۷۸۹';
const digits = s => s.replace(/([\d؀-ۿ)]), /g, '$1، ').replace(/(\d)\.(?=\d)/g, '$1٫').replace(/(\d),(?=\d{3})/g, '$1٬').replace(/(?<![A-Za-z]\d*)\d/g, d => FA[d]);
const LATIN = /[A-Za-z]/;
function find(s, depth) {
  if (!LATIN.test(s)) return s;
  const hit = exact.get(s) || lower.get(s.toLowerCase()); if (hit) return hit;
  if (depth > 5) return null;
  for (const p of pats) {
    const m = p.re.exec(s); if (!m) continue;
    const got = m.slice(1).map(x => { const [, a, b, c] = /^(\s*)(.*?)(\s*)$/s.exec(x); return a + (find(b, depth + 1) ?? b) + c; }); let i = 0;
    return p.fa.replace(/\{(\d?)\}/g, (_, n) => got[n ? n - 1 : i++] ?? '');
  }
  // not in the list as a whole: try its parts
  for (const [cut, join, all] of [[' · ', ' · '], [/(?<=[.!?])\s+/, ' ', 1], [': ', ': '], [', ', '، ', 1]]) {
    const parts = s.split(cut); if (parts.length < 2) continue;
    const out = parts.map(x => find(x.trim(), depth + 1));
    if (all && out.includes(null)) continue;   // never half a sentence: someone's own note stays as they typed it
    if (out.some((x, k) => x !== null && x !== parts[k])) return out.map((x, k) => x ?? parts[k]).join(join);
  }
  // "2 eggs", "½ glass": the measure without its number and plural
  const q = /^([\d۰-۹½¼¾.×]+(?: ×)?) (.+)$/.exec(s);
  if (q) for (const w of [q[2], q[2].replace(/s\b(?=( \(.*)?$)/, ''), q[2].replace(/es\b(?=( \(.*)?$)/, ''), q[2].replace(/ies\b/, 'y'), q[2].replace(/ves\b/, 'f')]) { const x = find(w, depth + 1); if (x !== null) return q[1] + ' ' + x; }
  const m = /^([\s·,:(+–−✓›]*)(.*?)([\s·,.:)…›✓]*)$/s.exec(s);
  if (m && (m[1] || m[3]) && m[2]) { const x = find(m[2], depth + 1); if (x !== null) return m[1] + x + m[3].replace(',', '،'); }
  return null;
}
// a text in Persian, or unchanged when the menus are English (also used for the picture card, which is drawn, not written)
export function tr(s) {
  if (!menus || !s) return s;
  s = String(s); let out = cache.get(s);
  if (out === undefined) {
    const [, a, mid, z] = /^(\s*)(.*?)(\s*)$/s.exec(s);
    out = mid ? a + digits((LATIN.test(mid) && find(mid.replace(/\s+/g, ' '), 0)) || mid) + z : s;
    if (cache.size > 4000) cache.clear();
    cache.set(s, out);
  }
  return out;
}

/* ---------- the page ---------- */
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
const SKIP = 'script,style,textarea,code,pre,[lang=en],[lang=it],[dir=auto]';
const done = new WeakMap();
function text(n) {
  const v = n.nodeValue; if (!v || done.get(n) === v || !/[A-Za-z0-9]/.test(v)) return;
  if (n.parentElement && n.parentElement.closest(SKIP)) return;
  const el = n.parentElement && n.parentElement.closest('[data-tr]');   // the same English word with another meaning: data-tr says which
  const t = tr(el ? el.dataset.tr : v); done.set(n, t); if (t !== v) n.nodeValue = t;
}
function attr(el, a) {
  const v = el.getAttribute(a); if (!v || !/[A-Za-z0-9]/.test(v)) return;
  const t = tr(v); if (t !== v) el.setAttribute(a, t);
}
export function apply(root) {
  if (!menus) return;
  for (const el of [root, ...root.querySelectorAll('[aria-label],[placeholder],[title],[alt]')]) for (const a of ATTRS) if (el.hasAttribute(a)) attr(el, a);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) text(w.currentNode);
}

/* ---------- dates ---------- */
const locale = () => (menus ? 'fa-IR' : 'en-GB') + '-u-ca-' + (cal ? 'persian' : 'gregory');
// like toLocaleDateString; "usual" is the phone's own language, as before
export function date(d, opts, usual = []) {
  if (!menus && !cal) return d.toLocaleDateString(usual, opts);
  const p = Object.fromEntries(new Intl.DateTimeFormat(locale(), opts).formatToParts(d).map(x => [x.type, x.value]));
  return [p.weekday, p.day, p.month, p.year].filter(Boolean).join(' ');
}
export const time = d => d.toLocaleTimeString(menus ? 'fa-IR' : [], { hour: '2-digit', minute: '2-digit' });
// the first day of the month a date is in, and the same some months on
const dayNo = d => (cal ? +new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { day: 'numeric' }).format(d) : d.getDate());
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const monthStart = d => plus(d, 1 - dayNo(d));
export const monthMove = (first, n) => monthStart(plus(first, n > 0 ? 32 : -1));
export const weekStart = () => (cal ? 6 : 1);   // Saturday or Monday
