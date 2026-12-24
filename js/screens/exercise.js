import { side } from '../persian.js';
import * as data from '../data.js';
import * as db from '../db.js';
import { bodyMapHTML } from '../ui/bodymap.js';
import { learnMoreHTML } from '../ui/links.js';
import * as progress from '../ui/progress.js';
import * as pain from '../ui/pain.js';
import * as langSw from '../ui/lang.js';
import * as undo from '../ui/undo.js';
import * as moving from '../ui/moving.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TAG = { similar: 'Similar', easier: 'Easier to learn', harder: 'Harder', machine: 'Machine' };
const LEVEL = { M: ['Main', '●●●'], S: ['Secondary', '●●'], m: ['Minor', '●'] };

function musclesBlock(x) {
  const rows = ['M', 'S', 'm'].map(l => {
    const ms = x.muscles.filter(m => m[1] === l);
    return ms.length ? `<li><span class="dots" aria-hidden="true">${LEVEL[l][1]}</span> <b>${esc(data.ui(LEVEL[l][0]))}</b>: ${ms.map(m => esc(m[0])).join(data.lang() === 'fa' ? '، ' : ', ')}</li>` : '';
  }).join('');
  const levels = {};
  for (const [, l, g] of x.muscles) { const rank = { M: 3, S: 2, m: 1 }; if (!levels[g] || rank[l] > rank[levels[g]]) levels[g] = l; }
  return `<ul class="levels"${data.langAttr()}>${rows}</ul>${x.does ? `<div${data.partAttr(x, 'does')}>${list(x.does)}</div>` : ''}${bodyMapHTML(null, levels)}
    <p class="muted small"${data.langAttr()}>${esc(data.ui('Darkest = main. This shows which muscles work, not exact amounts.'))}</p>`;
}

const list = (arr, ordered) => arr && arr.length ? `<${ordered ? 'ol' : 'ul'} class="plain">${arr.map(a => `<li>${esc(a)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>` : '';
const sec = (title, body, extra = '', attr = '', inner = '') => body ? `<details class="sec ${extra}"${attr}><summary>${title}</summary><div${inner}>${body}</div></details>` : '';

function pageHTML(x, d) {
  const type = data.term('type', { compound: 'Compound', isolation: 'Isolation' }[x.mech] || (x.cat ? x.cat[0].toUpperCase() + x.cat.slice(1) : ''));
  const meta = [data.term('eq', x.eq) + (x.gear ? ' + ' + x.gear.map(g => data.term('eq', g)).join(', ') : ''), data.term('level', x.level), type].filter(Boolean).join(' · ');
  const L = data.langAttr();
  const cues = x.cues ? `<div class="cues"${L}><b class="label-b">${esc(data.ui('3 key cues'))}</b><ol${data.partAttr(x, 'cues')}>${x.cues.map(c => `<li>${esc(c)}</li>`).join('')}</ol></div>` : '';
  const basic = x.curated ? '' : x.custom ? `<p class="muted small">${x.made ? 'Your own exercise, saved on this phone only. Hold it in the Exercises list to delete it.' : 'Your own exercise, added when you imported workouts.'}</p>` : `<p class="muted small"${L}>${esc(data.ui('Basic info from the exercise database. Hand-written tips for this one come later.'))}</p>`;
  return `<article class="pg" data-id="${esc(x.id)}">
    ${moving.photosHTML(x)}
    <h1 class="ex-name"${L}>${esc(x.name)}</h1>${data.enName(x, 'p')}
    <p class="ex-main"${L}>${esc(data.mainLine(x))}</p>
    <p class="muted small"${L}>${esc(meta)}</p>
    <div data-pain-for="${esc(x.id)}"></div>${cues}${learnMoreHTML(x)}${basic}
    <label class="note"><span class="muted small">My note (e.g. machine settings)</span>
      <textarea rows="2" data-note="${esc(x.id)}" placeholder="Only you see this"></textarea></label>
    <div class="list secs">${sec(esc(data.ui('Steps')), list(x.steps, true), '', L, data.partAttr(x, 'steps'))}
    ${sec(esc(data.ui('Common mistakes')), list(x.mistakes), '', L, data.partAttr(x, 'mistakes'))}
    ${sec('<span class="warn-i" aria-hidden="true">⚠</span> ' + esc(data.ui('Safety')), list([...(x.feel || []), ...(x.safety || [])]), 'safety', L, data.partAttr(x, 'safety'))}
    ${sec(esc(data.ui('Setup tips')), list(x.setup), '', L, data.partAttr(x, 'setup'))}
    ${x.muscles.length ? sec(esc(data.ui('Muscles worked')), musclesBlock(x), '', L) : ''}
    ${sec('My history', `<p class="muted" data-hist="${esc(x.id)}">Do this exercise twice to see your progress.</p>`)}</div>
  </article>`;
}

export async function render(view, id, alt) {
  const d = await data.load();
  const x = d.byId.get(id);
  if (!x) { view.innerHTML = '<p><a href="#/exercises" data-back>‹ Back</a></p><p>Exercise not found.</p>'; return; }
  const alts = (x.alt || []).map(([aid, tag]) => ({ x: d.byId.get(aid), tag })).filter(a => a.x);
  const pages = [{ x, tag: '' }, ...alts];
  const bookmarks = new Set((await db.getSetting('bookmarks', [])) || []);

  view.innerHTML = `<div class="ex-top">
      <a href="#/exercises" class="icon-btn" data-back aria-label="Go back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></a>
      <span class="ex-count" id="count">1 of ${pages.length}</span>
      ${langSw.switchHTML('sm')}
      <button class="icon-btn" id="bm" aria-label="Save exercise" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>
    </div>
    <div class="ex-dots" id="dots" aria-hidden="${pages.length < 2}">${pages.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}<span id="tag" class="tag"></span></div>
    <div class="pager" id="pager">${pages.map(p => pageHTML(p.x, d)).join('')}</div>
    ${pages.length > 1 ? '<p class="muted small center">Swipe sideways for similar exercises.</p>' : ''}`;

  const $ = s => view.querySelector(s);
  const pager = $('#pager');
  moving.wire(pager);
  const cur = () => pages[Math.max(0, Math.min(pages.length - 1, Math.round(Math.abs(pager.scrollLeft) / pager.clientWidth)))];
  function sync() {
    const i = pages.indexOf(cur());
    $('#count').textContent = (i + 1) + ' of ' + pages.length;
    [...$('#dots').querySelectorAll('i')].forEach((el, k) => el.classList.toggle('on', k === i));
    const t = TAG[pages[i].tag] || '';
    $('#tag').textContent = i === 0 ? '' : (t ? data.ui(t) + ' · ' + data.ui('same main muscles') : '');
    const on = bookmarks.has(pages[i].x.id);
    $('#bm').setAttribute('aria-pressed', on); $('#bm').classList.toggle('on', on);
    document.title = 'GymPal · ' + pages[i].x.name;
  }
  let raf; pager.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sync); });
  $('#bm').addEventListener('click', async () => {
    const pid = cur().x.id;
    bookmarks.has(pid) ? bookmarks.delete(pid) : bookmarks.add(pid);
    await db.setSetting('bookmarks', [...bookmarks]); sync();
    undo.notice(bookmarks.has(pid) ? 'Saved · find it under Saved in Exercises' : 'Removed from Saved');
  });
  sync();
  // switching language keeps you on the same exercise (the one you swiped to)
  langSw.wire(view, () => { const i = pages.indexOf(cur()); render(view, id, false).then(() => { const p = view.querySelector('#pager'); if (p && i > 0) { p.scrollLeft = p.clientWidth * i * side(); p.dispatchEvent(new Event('scroll')); } }); });
  if (alt && pages.length > 1) requestAnimationFrame(() => { pager.scrollLeft = pager.clientWidth * side(); sync(); });

  // notes: saved as you type
  for (const ta of view.querySelectorAll('textarea[data-note]')) {
    const nid = ta.dataset.note;
    db.get('notes', nid).then(n => { if (n) ta.value = n.text; });
    let t; ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => db.put('notes', { id: nid, text: ta.value }), 400); });
  }
  // progress: line of the best set per workout, and the last 5 workouts
  db.getAll('workouts').then(ws => {
    for (const el of view.querySelectorAll('[data-hist]')) {
      const x = d.byId.get(el.dataset.hist); if (!x) continue;
      el.outerHTML = progress.progressHTML(x, ws);
    }
    progress.wire(view);
    // a note from last time: one grey line (with a link to the alternatives on the first page)
    view.querySelectorAll('[data-pain-for]').forEach((el, i) => {
      const p = pain.lastPain(ws, el.dataset.painFor, null);
      el.outerHTML = pain.lineHTML(p, el.dataset.painFor, false).replace('</span></p>', (i === 0 && pages.length > 1 ? ' · <button class="link" type="button" data-alts>See alternatives</button>' : '') + '</span></p>');
    });
    const altBtn = view.querySelector('[data-alts]'); if (altBtn) altBtn.onclick = () => pager.scrollTo({ left: pager.clientWidth * side(), behavior: 'smooth' });
  }).catch(() => {});
}
