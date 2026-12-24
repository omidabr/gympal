// The guided circuit screen: one move at a time, tap Done, the next one opens (DESIGN.md "Circuit days").
// Drawn by js/screens/workout.js for a workout with `circuit`; the logic is in js/circuit.js.
import * as data from '../data.js';
import * as db from '../db.js';
import * as rest from '../ui/rest.js';
import * as gear from '../ui/gear.js';
import * as plates from '../ui/plates.js';
import * as ht from '../ui/holdtimer.js';
import * as wu from '../ui/warmup.js';
import * as cir from '../circuit.js';
import * as U from '../units.js';
import { videoLinkHTML } from '../ui/links.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true" class="fill"><path d="M8 5v14l11-7z"/></svg>';
const DOUBLE = 600;   // ms: a second tap this soon after a step changed is an accident
let changed = 0;

// ctx: what the workout page lends: { save, begin, elapsed, finish, notNow }
export function render(view, w, d, ctx) {
  const all = cir.steps(w), c = w.circuit;
  const name = id => { const x = d.byId.get(id); return x ? x.name : id; };
  let steps = null;     // weight steps per exercise, read once
  let cfg = null;
  const at = () => Math.min(all.length, Math.max(0, c.at || 0));

  /* ---------- moving between steps ---------- */
  async function go(i, scroll = true) {
    c.at = i; changed = Date.now(); ht.stop();
    await ctx.save();
    if (i >= all.length) return ctx.finish();
    draw(); if (scroll) scrollTo(0, 0);
  }
  async function next() {
    if (Date.now() - changed < DOUBLE) return;
    changed = Date.now();
    const i = at(), st = all[i];
    if (st.type !== 'rest') cir.setDone(w, st, true);
    try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
    let n = i + 1;
    // steps already ticked are passed over (you jumped back to one); so is the pause before a round that is finished
    while (n < all.length && (cir.isDone(w, all[n]) || (all[n].type === 'rest' && all.slice(n + 1).filter(z => z.type === 'move' && z.r === all[n].r + 1).every(z => cir.isDone(w, z))))) n++;
    await go(n);
  }
  async function back() {
    let i = at() - 1; if (i < 0) return;
    // "Skip warm-up" jumped here: Back goes to where it was tapped
    if (c.skip !== undefined && all[i].type === 'wu' && all[at()].type !== 'wu') i = c.skip;
    if (all[i].type === 'wu') delete c.skip;
    if (all[i].type !== 'rest') cir.setDone(w, all[i], false);
    await go(i);
  }
  async function skipWarm() { c.skip = at(); const n = all.findIndex(z => z.type !== 'wu'); await go(n < 0 ? all.length : n); }

  /* ---------- texts ---------- */
  const repsText = (st, x) => { const u = cir.unitOf(x); return st.reps + (u ? ' ' + u : ''); };
  const bd = s => '<bdi>' + esc(s) + '</bdi>';   // Farsi and English side by side keep their own direction
  function nextHTML(i) {
    const z = all[i + 1];
    if (!z) return 'Next: the end';
    if (z.type === 'rest') return `Next: a break, then ${c.reps[z.r + 1]} reps of each`;
    if (z.type === 'wu') { const x = w.warmup[z.wi]; return 'Next: ' + [x.amount, wu.nameOf(x, d)].filter(Boolean).map(bd).join(' · '); }
    const it = w.items[z.ii], x = d.byId.get(it.exerciseId);
    return 'Next: ' + (z.type === 'move' ? repsText(z, x) + ' × ' : it.amount ? bd(it.amount) + ' · ' : '') + bd(name(it.exerciseId));
  }
  const top = (i, st) => `<div class="cg-top"><div class="cg-bar"><a class="cg-out" href="#/today" aria-label="Leave the workout. It is saved, you can continue later"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>
      <b>${esc(cir.where(w, st))}</b><span class="cg-time" id="wk-time"></span></div>
    <div class="cg-prog" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${i}"><i style="width:${(i / all.length * 100).toFixed(1)}%"></i></div></div>`;
  const small = i => `<div class="cg-small"><button class="h-link" type="button" id="cg-back" ${i ? '' : 'disabled'} data-tr="Go back">Back</button><button class="h-link" type="button" id="cg-all">All steps</button></div>`;

  function weightHTML(it, x) {
    const log = x.log || 'wr'; if (log !== 'wr' && log !== 'assist') return '';
    const i = all[at()].si, kg = gear.shown(it, it.sets[i].kg), label = log === 'assist' ? 'Help in ' + U.word() : gear.label(it);
    const hint = log === 'assist' ? 'Less help = stronger.' : it.equip === 'dumbbell' ? (U.isLb() ? 'Total: two 20 lb dumbbells = 40' : 'Total: two 10 kg dumbbells = 20') : it.equip === 'barbell' ? (gear.totalLine(it, it.sets[i].kg, cfg) || `Plates only. The bar (${U.text(it.bar)}) is added.`) : it.equip === 'body' ? 'Only extra weight.' : '';
    return `<div class="cg-kg"><div class="cg-kgl"><b>${log === 'assist' ? 'Help' : 'Weight'} <span class="muted">${U.unit()} · optional</span></b><small class="muted" id="cg-hint">${esc(hint)}</small></div>
      <div class="stepper"><button class="stbtn" type="button" data-kg="-1" aria-label="Less ${esc(label.toLowerCase())}">−</button><input class="in" id="cg-kg" inputmode="decimal" maxlength="6" placeholder="–" aria-label="${esc(label)}, for every round" value="${esc(kg)}"><button class="stbtn" type="button" data-kg="1" aria-label="More ${esc(label.toLowerCase())}">+</button></div></div>`;
  }
  const minHTML = it => `<div class="cg-kg"><div class="cg-kgl"><b>Minutes <span class="muted">· optional</span></b><small class="muted">Your time, for the calorie estimate.</small></div><div class="stepper one"><input class="in" id="cg-min" inputmode="decimal" maxlength="5" placeholder="–" aria-label="Minutes" value="${esc(it.sets[0].min ?? '')}"></div></div>`;
  function photos(x) {
    if (!x || !x.photos) return '<div class="cg-ph none"></div>';
    return `<div class="cg-ph">${Array.from({ length: Math.min(2, x.photos) }, (_, k) => `<img src="./img/ex/${encodeURIComponent(x.id)}/${k}.jpg" alt="">`).join('')}</div>`;
  }

  /* ---------- the screens ---------- */
  function draw() {
    if (w.overview) return overview();
    const i = at(), st = all[i];
    if (!st) return ctx.finish();
    document.body.classList.add('cg-on');
    if (st.type === 'rest') {
      const n = c.reps[st.r + 1];
      view.innerHTML = `<div class="cg">${top(i, st)}<div class="cg-mid cg-rest"><span class="cg-ok">${CHECK}</span><h1>Round ${st.r + 1} done</h1><p>Next: <b>${n} reps of each</b></p><p class="muted">Rest as long as you need.</p></div>
        <div class="cg-foot"><button class="btn full cg-done" type="button" id="cg-done">Start round ${st.r + 2}</button>${small(i)}</div></div>`;
    } else {
      const w1 = st.type === 'wu' ? w.warmup[st.wi] : null, it = w1 ? null : w.items[st.ii], x = d.byId.get(w1 ? w1.ex : it.exerciseId);
      const m = st.type === 'move' ? c.moves[st.k] : null, secs = w1 ? ht.secondsOf(w1.amount) : 0;
      const title = w1 ? wu.nameOf(w1, d) : name(it.exerciseId), LA = w1 && w1.name ? '' : data.langAttr();
      const big = m ? `<b class="cg-n">${st.reps}</b><span>${cir.unitOf(x) || 'reps'}</span>` : `<b class="cg-n sm" dir="auto">${esc((w1 ? w1.amount : it.amount) || '')}</b>`;
      const cue = w1 ? w1.cue || '' : (x && x.cues && x.cues[0]) || '', cueL = !w1 && x ? data.partAttr(x, 'cues') : ' dir="auto"';
      view.innerHTML = `<div class="cg">${top(i, st)}
        <div class="cg-mid">${cir.isDone(w, st) ? '<p class="cg-was">✓ Already done</p>' : ''}
          <p class="cg-big">${big}</p><h1${LA}>${esc(title)}</h1>
          ${m && m.note ? `<p class="cg-note" dir="auto">${esc(m.note)}</p>` : ''}
          ${photos(x)}
          ${cue ? `<p class="cg-cue"${cueL}>${esc(cue)}</p>` : ''}
          ${x ? `<p class="cg-links"><a class="small" href="#/ex/${encodeURIComponent(x.id)}">Guide ›</a>${videoLinkHTML(x)}</p>` : ''}
          ${secs ? `<button class="btn ghost full" type="button" id="cg-timer">${PLAY}<span></span></button>` : ''}
          ${it && m && x ? weightHTML(it, x) : ''}${it && !m && x && x.log === 'min' ? minHTML(it) : ''}</div>
        <div class="cg-foot">${w1 ? '<button class="h-link cg-skip" type="button" id="cg-skip">Skip warm-up</button>' : ''}<p class="cg-next muted">${nextHTML(i)}</p>
          <button class="btn full cg-done" type="button" id="cg-done">Done</button>${small(i)}</div></div>`;
      wireStep(st, it, x, w1, secs, title);
    }
    const q = s => view.querySelector(s);
    q('#cg-done').onclick = () => { rest.unlock(); next(); };
    q('#cg-back').onclick = back; q('#cg-all').onclick = allSheet;
    ctx.tick();
  }
  function wireStep(st, it, x, w1, secs, title) {
    const q = s => view.querySelector(s);
    if (q('#cg-skip')) q('#cg-skip').onclick = skipWarm;
    // a timed warm-up item: the same countdown as the warm-up checklist; at zero it is ticked and the next step opens
    if (q('#cg-timer')) {
      const id = 'cg:' + at(), label = () => { const b = q('#cg-timer'); if (b) b.querySelector('span').textContent = ht.runningIndex() === id ? ht.leftText() + ' left' : 'Start the timer · ' + (secs % 60 ? secs + ' s' : secs / 60 + ' min'); };
      label();
      q('#cg-timer').onclick = () => ht.open({ holds: [{ i: id, name: title, secs, cue: w1.cue || '', step: 10, isDone: () => cir.isDone(w, st) }], start: 0, onChange: label,
        onDone: () => setTimeout(() => { if (all[at()] === st) { changed = 0; next(); } }, 1200) });
    }
    // weight: set once, used for this round and the later ones; earlier rounds only where it was still empty
    if (q('#cg-kg')) {
      const inp = q('#cg-kg'), assist = x.log === 'assist';
      const put = v => { const kg = gear.stored(it, v); it.sets.forEach((z, k) => { if (k >= st.si ? k === st.si || !z.done : z.kg === '' || z.kg == null) z.kg = kg; });
        if (it.equip === 'barbell') q('#cg-hint').textContent = gear.totalLine(it, kg, cfg) || `Plates only. The bar (${U.text(it.bar)}) is added.`; };
      let t = 0;
      inp.oninput = () => { inp.value = inp.value.replace(/[^\d.,]/g, ''); put(inp.value); clearTimeout(t); t = setTimeout(ctx.save, 300); };
      view.querySelectorAll('[data-kg]').forEach(b => b.onclick = async () => {
        const step = steps[x.id] || U.stepDefault(it.equip), cur = parseFloat(inp.value.replace(',', '.')) || 0;
        inp.value = String(Math.round(Math.max(0, cur + step * +b.dataset.kg) * 100) / 100); put(inp.value); await ctx.save();
      });
    }
    if (q('#cg-min')) q('#cg-min').oninput = e => { e.target.value = e.target.value.replace(/[^\d.,]/g, ''); it.sets[0].min = e.target.value.replace(',', '.'); ctx.save(); };
  }

  // before it starts: what is coming, and one Start button (opening is not starting)
  function overview() {
    document.body.classList.remove('cg-on');
    const full = w.fullCircuit || c, wuN = (w.warmup || []).length, half = cir.shortOf(full).reps.length;
    view.innerHTML = `<div class="wk"><h1${data.planDayName(w.name) ? data.langAttr() : ''}>${esc(data.planDayName(w.name) || w.name)}</h1>
      <p class="muted">${wuN ? 'Warm-up, then ' : ''}${esc(cir.roundsText(c))}: ${esc(cir.scheme(c))} reps. The app shows one move at a time.</p>
      <button class="btn full" type="button" id="cg-start">${PLAY}Start</button>
      ${full.reps.length > 1 ? `<p class="center"><button class="h-link cg-ink" type="button" id="cg-short">${w.fullCircuit ? 'Back to all ' + full.reps.length + ' rounds' : `Short version (${half === 1 ? 'only the first round' : 'the first ' + half + ' rounds'})`}</button></p>` : ''}
      ${planHTML({ warmup: w.warmup, circuit: c }, d, data.planDayName(w.name) ? data.langAttr() : '')}
      <button class="btn ghost full" type="button" id="cg-notnow">Not now</button></div>`;
    const q = s => view.querySelector(s);
    q('#cg-start').onclick = async () => { rest.unlock(); delete w.overview; ctx.begin(); await go(0); };
    if (q('#cg-short')) q('#cg-short').onclick = async () => {
      if (w.fullCircuit) { const f = w.fullCircuit; delete w.fullCircuit; cir.setRounds(w, f, d); }
      else { const f = { ...c }; delete f.at; w.fullCircuit = f; cir.setRounds(w, cir.shortOf(f), d); }
      await ctx.save(); render(view, w, d, ctx);
    };
    q('#cg-notnow').onclick = ctx.notNow;
  }

  // every step by round; tap one to jump to it
  function allSheet() {
    const wrap = document.createElement('div'), cur = at();
    let html = '', head = '';
    all.forEach((st, i) => {
      if (st.type === 'rest') return;
      const h = st.type === 'wu' ? 'Warm-up' + (st.rounds > 1 ? ' · round ' + (st.r + 1) : '') : st.type === 'move' ? `Round ${st.r + 1} · ${st.reps} of each` : st.type === 'start' ? 'Start' : 'Finish';
      if (h !== head) { html += `${head ? '</div>' : ''}<h3 class="label">${esc(h)}</h3><div class="cg-list">`; head = h; }
      const x = st.type === 'wu' ? w.warmup[st.wi] : w.items[st.ii];
      const sub = st.type === 'wu' ? x.amount : st.type === 'move' ? '' : x.amount;
      html += `<button type="button" class="cg-row${i === cur ? ' on' : ''}" data-i="${i}"${i === cur ? ' aria-current="step"' : ''}><span>${esc(st.type === 'wu' ? wu.nameOf(x, d) : name(x.exerciseId))}${sub ? ` <small class="muted"><bdi>${esc(sub)}</bdi></small>` : ''}</span>${cir.isDone(w, st) ? '<span class="chk" aria-label="Done">✓</span>' : ''}</button>`;
    });
    wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet cg-steps" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="All steps">
      <div class="sheet-head"><h2>All steps</h2></div>${html}</div><button class="btn ghost full" type="button" id="cg-end">Finish workout now</button></section>`;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.querySelector('.scrim').onclick = close;
    wrap.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { close(); go(+b.dataset.i); });
    wrap.querySelector('#cg-end').onclick = () => { close(); ht.stop(); ctx.finish(); };
    const on = wrap.querySelector('.cg-row.on'); if (on) on.scrollIntoView({ block: 'center' });
  }

  // load every picture of the circuit now, so they are there if the gym has no signal later (sw.js keeps them)
  for (const id of new Set([...(w.warmup || []).map(x => x.ex), ...w.items.map(it => it.exerciseId)])) {
    const x = id && d.byId.get(id); for (let k = 0; x && k < Math.min(2, x.photos || 0); k++) new Image().src = `./img/ex/${encodeURIComponent(x.id)}/${k}.jpg`;
  }
  Promise.all([db.getSetting(U.stepsKey(), {}), plates.load()]).then(([a, b]) => { steps = a || {}; cfg = b; draw(); });
}
export function leave() { document.body.classList.remove('cg-on'); }

/* ---------- read-only list of a circuit day (plan page, link pages, before the start) ---------- */
export function planHTML(day, d, L = '') {
  const c = day.circuit;
  const li = (id, sub) => { const x = d.byId.get(id); return x ? `<li><a href="#/ex/${encodeURIComponent(id)}" data-hold="ex" data-id="${esc(id)}"><b${data.langAttr()}>${esc(x.name)}</b>${sub ? `<small${L || ' dir="auto"'}>${esc(sub)}</small>` : ''}</a></li>` : ''; };
  const run = (t, r) => (r ? `<p class="label cg-pl">${t}</p><ul class="plan-items cg-run">${li(r.id, r.amount)}</ul>` : '');
  return `${wu.planHTML(day.warmup, d, L)}${run('Start', c.start)}
    <p class="label cg-pl">${esc(c.reps.length === 1 ? '1 round' : c.reps.length + ' rounds')}: ${esc(cir.scheme(c))} reps of each</p>
    <ol class="plan-items">${c.moves.map(m => li(m.id, m.note)).join('')}</ol>${run('Finish', c.finish)}`;
}
