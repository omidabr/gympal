import * as data from '../data.js';
import * as db from '../db.js';
import { bodyMapHTML } from '../ui/bodymap.js';
import * as langSw from '../ui/lang.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PAGE = 60;
const state = { q: '', group: '', eq: '', mine: false, saved: false, shown: PAGE, showAll: false };
let mineSet = null; // equipment the user has, or null = not set up yet

export async function render(view) {
  const d = await data.load();
  const saved = await db.getSetting('myGym', null);
  mineSet = saved && saved.length ? new Set(saved) : null;
  const bookmarks = new Set((await db.getSetting('bookmarks', [])) || []);
  view.innerHTML = `
    <div class="lib-head">
      <div class="lib-title"><h1>Exercises</h1>${langSw.switchHTML()}</div>
      <input id="q" class="search" type="search" placeholder="Search, e.g. chest, butt, pull-down" autocomplete="off" enterkeyhint="search" value="${esc(state.q)}">
      <div class="chips" id="chips"></div>
    </div>
    <p class="muted small" id="count"></p>
    <ul class="exlist" id="list"></ul>
    <div id="more"></div>`;
  const $ = id => view.querySelector('#' + id);
  const q = $('q');
  q.addEventListener('input', () => { state.q = q.value; state.shown = PAGE; update(); });

  function chips() {
    const c = [];
    c.push(chip('mine', 'My gym', state.mine));
    if (bookmarks.size) c.push(chip('saved', 'Saved', state.saved));
    c.push(chip('muscle', state.group ? data.GROUPS[state.group] + ' ✕' : 'Muscle', !!state.group));
    for (const e of ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight']) c.push(chip('eq:' + e, e, state.eq === e));
    $('chips').innerHTML = c.join('');
  }
  const chip = (k, label, on) => `<button class="chip${on ? ' on' : ''}" data-k="${k}" aria-pressed="${on}">${esc(label)}</button>`;

  $('chips').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const k = b.dataset.k;
    if (k === 'mine') {
      if (!mineSet) { location.hash = '#/settings'; return; }
      state.mine = !state.mine;
    } else if (k === 'saved') {
      state.saved = !state.saved;
    } else if (k === 'muscle') {
      if (state.group) state.group = ''; else return openMuscleSheet();
    } else if (k.startsWith('eq:')) {
      const v = k.slice(3); state.eq = state.eq === v ? '' : v;
    }
    state.shown = PAGE; state.showAll = false; update();
  });

  function openMuscleSheet() {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div class="scrim" id="ms-scrim" style="z-index:40"></div>
      <section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Pick a muscle">
        <div class="sheet-head"><h2>Tap a muscle</h2><button class="btn ghost" id="ms-close">Close</button></div>
        ${bodyMapHTML(state.group)}
        <div class="chips wrap" id="ms-list">${Object.entries(data.GROUPS).map(([g, l]) => `<button class="chip" data-g="${g}">${l}</button>`).join('')}</div>
      </section>`;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    const pick = g => { state.group = g; state.shown = PAGE; state.showAll = false; close(); update(); };
    wrap.querySelector('#ms-scrim').onclick = close;
    wrap.querySelector('#ms-close').onclick = close;
    wrap.addEventListener('click', e => { const t = e.target.closest('[data-g]'); if (t) pick(t.dataset.g); });
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'Enter') { const t = e.target.closest('[data-g]'); if (t) pick(t.dataset.g); } });
  }

  const row = x => `<li><a class="exrow" href="#/ex/${encodeURIComponent(x.id)}" data-hold="ex" data-id="${esc(x.id)}">
      <img src="./img/ex/${encodeURIComponent(x.id)}/0.jpg" alt="" loading="lazy" width="64" height="64">
      <span class="t"${data.langAttr()}><b>${esc(x.name)}</b>${data.enName(x)}<small>${esc(data.mainLine(x))}</small></span></a></li>`;

  function update() {
    chips();
    const res = data.search(d, { q: state.q, group: state.group, eq: state.eq ? [state.eq] : null, mine: state.mine && mineSet ? mineSet : null });
    if (state.saved) { res.list = res.list.filter(x => bookmarks.has(x.id)); res.rest = res.rest.filter(x => bookmarks.has(x.id)); }
    const shownList = state.showAll ? res.list.concat(res.rest) : res.list;
    $('count').textContent = state.q || state.group || state.eq || state.mine || state.saved ? shownList.length + ' found' : 'Common exercises first · ' + d.list.length + ' in total · hold one for options';
    $('list').innerHTML = shownList.slice(0, state.shown).map(row).join('') || '<li class="empty muted">Nothing found. Try another word, or clear a filter.</li>';
    let more = '';
    if (shownList.length > state.shown) more += `<button class="btn ghost full" id="more-btn">Show more</button>`;
    else if (!state.showAll && res.rest.length) more += `<button class="btn ghost full" id="all-btn">Show ${res.rest.length} more (not at my gym)</button>`;
    $('more').innerHTML = more;
    const mb = $('more-btn'); if (mb) mb.onclick = () => { state.shown += PAGE; update(); };
    const ab = $('all-btn'); if (ab) ab.onclick = () => { state.showAll = true; update(); };
  }
  langSw.wire(view, () => render(view).then(() => { const qq = view.querySelector('#q'); if (qq) qq.value = state.q; }));
  update();
}
