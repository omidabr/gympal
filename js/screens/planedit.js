// Plan editor: name, days, exercises with sets / reps / rest / note. Every change is saved straight away.
import * as data from '../data.js';
import * as db from '../db.js';
import * as pd from '../plans-data.js';
import * as workout from './workout.js';
import * as share from '../share.js';
import * as undo from '../ui/undo.js';
import * as wu from '../ui/warmup.js';
import * as cir from '../circuit.js';
import { menu } from '../ui/hold.js';
import { startDay } from '../ui/freestart.js';
import { TYPES } from './interval.js';
import { LOGS, saveOwn } from './newex.js';
import { planGroups } from '../ui/weekly.js';
import { heatHTML } from '../ui/bodymap.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function undoPlan(id, fn) {
  const p = (await db.getAll('plans')).find(x => x.id === id); if (!p) return;
  fn(p); await pd.save(p);
}
const move = (arr, i, dir) => { const j = i + dir; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };

export async function render(view, id) {
  let [d, all, chosen] = await Promise.all([data.load(), db.getAll('plans'), pd.myPlanId()]);
  const plan = all.find(p => p.id === id);
  if (!plan) { view.innerHTML = '<a href="#/plans" class="back">‹ Workouts</a><h1>Not found</h1><p class="muted">It may have been deleted.</p>'; return; }
  const single = pd.isSingle(plan) && chosen !== plan.id;   // one workout on its own: one list, no days
  const save = () => { if (single) plan.days[0].name = plan.name; plan.days.forEach(cir.sync); return pd.save(plan); };   // a circuit day's exercises always follow its circuit

  const newItem = pd.newItem;
  // add to a day: a normal exercise, or one more move of its circuit
  const addTo = (day, x) => { if (cir.isCircuit(day)) { if (day.circuit.moves.length < cir.MAX.moves) day.circuit.moves.push({ id: x.id }); } else day.items.push(newItem(x)); };
  // a move the list doesn't have: name + how it is logged; saved like the Exercises tab's "Add an exercise" (this phone only)
  function ownSheet(di) {
    const wrap = document.createElement('div');
    let log = 'wr', warned = '';
    const paint = keep => {
      const name = keep ? wrap.querySelector('#ow-name').value : '';
      wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px${keep ? ';animation:none' : ''}" role="dialog" aria-modal="true" aria-label="Your own exercise">
        <div class="sheet-head"><h2>Your own exercise</h2><button class="btn ghost" id="ow-close">Close</button></div>
        <label class="ie-l">Name <input class="search" id="ow-name" maxlength="60" placeholder="for example: Kettlebell swing" value="${esc(name)}" autocomplete="off"></label>
        <p class="label">How do you log it?</p><div class="wl-opts nx-log" role="radiogroup">${LOGS.map(([k, t, sub]) =>
          `<button type="button" class="wl-opt${log === k ? ' on' : ''}" role="radio" aria-checked="${log === k}" data-log="${k}"><b>${t}</b><small>${sub}</small></button>`).join('')}</div>
        <p class="muted small" id="ow-msg"${warned ? '' : ' hidden'}>${warned}</p>
        <button class="btn full" id="ow-add" type="button">${single ? 'Add to the workout' : 'Add to the plan'}</button>
        <p class="muted small">Saved on this phone only. Change it later in the Exercises tab.</p></section>`;
      const q = sel => wrap.querySelector(sel), close = () => wrap.remove();
      q('.scrim').onclick = close; q('#ow-close').onclick = close;
      wrap.querySelectorAll('[data-log]').forEach(b => b.onclick = () => { log = b.dataset.log; paint(true); });
      if (q('[data-use]')) q('[data-use]').onclick = () => { addTo(plan.days[di], d.byId.get(q('[data-use]').dataset.use)); save(); close(); draw(); };
      q('#ow-add').onclick = async () => {
        const n = q('#ow-name').value.trim().replace(/\s+/g, ' ');
        if (!n) { warned = 'Give it a name first.'; paint(true); q('#ow-name').focus(); return; }
        const same = d.list.find(x => data.norm(x.nameEn) === data.norm(n) || data.norm(x.name) === data.norm(n));
        if (same && !warned.includes('data-use')) { warned = `GymPal already has <button class="link" type="button" data-use="${esc(same.id)}">${esc(same.name)}</button> (tap it to use it, with its guide). Or tap ${single ? 'Add to the workout' : 'Add to the plan'} again to add yours.`; paint(true); return; }
        const ex = await saveOwn({ name: n, log });
        d = await data.load();
        addTo(plan.days[di], ex); save(); close(); draw();
      };
      if (!keep) setTimeout(() => q('#ow-name').focus(), 50);
    };
    document.body.appendChild(wrap); paint(false);
  }
  let muscles = false;   // the "Sets per muscle" part stays open while you change the plan
  function draw() {
    const wk = pd.weekly(plan, d);
    view.innerHTML = `<div id="pe"><a href="#/plans" class="back">‹ Workouts</a>
      <input class="search pe-name" id="pe-name" value="${esc(plan.name)}" aria-label="${single ? 'Workout name' : 'Plan name'}" maxlength="60">
      <textarea class="search pe-note" id="pe-note" rows="3" maxlength="3000" aria-label="${single ? 'Notes' : 'Notes for this plan'}" placeholder="${single ? 'Notes (optional)' : 'Notes for this plan (optional): rules, tips, which day is which'}">${esc(plan.note || '')}</textarea>
      ${plan.days.map((day, di) => `<section class="card pe-day" data-d="${di}">
        ${single ? '' : `<div class="pe-dayhead"><input class="search" data-dname="${di}" value="${esc(day.name)}" aria-label="Day name" maxlength="60">
          <button class="ic" data-dup="${di}" aria-label="Move day up" ${di === 0 ? 'disabled' : ''}>↑</button><button class="ic" data-ddown="${di}" aria-label="Move day down" ${di === plan.days.length - 1 ? 'disabled' : ''}>↓</button></div>`}
        ${(day.warmup || []).length ? `<p class="label pe-wulabel">Warm-up · optional</p><ol class="pe-items list pe-wu">${day.warmup.map((w, wi) => `<li><button class="pe-row" data-wedit="${di}:${wi}"><b>${esc(wu.nameOf(w, d))}</b><small>${esc(wu.amountOf(w))}${wu.amountOf(w) && w.cue ? ' · ' : ''}${esc(w.cue || '')}</small></button></li>`).join('')}</ol>${cir.isCircuit(day) ? '' : '<p class="label pe-wulabel">Exercises</p>'}` : ''}
        ${cir.isCircuit(day) ? circuitHTML(day, di) : `<ol class="pe-items list">${day.items.map((it, ii) => {
          const x = d.byId.get(it.id);
          return `<li><button class="pe-row" data-edit="${di}:${ii}"><b>${esc(x ? x.name : it.id)}</b><small>${it.sets} × ${esc(String(it.reps).replace('-', '–'))}${it.rest && !it.ss ? ' · rest ' + it.rest + ' s' : ''}${it.ss ? ' · back to back with the next' : ''}${it.note ? ' · ' + esc(it.note) : ''}</small></button></li>`;
        }).join('') || '<li class="muted small pe-empty">No exercises yet.</li>'}</ol>`}
        ${(day.timers || []).length ? `<p class="label pe-wulabel">Timers · after the exercises</p><ol class="pe-items list pe-wu">${day.timers.map((t, ti) => `<li><button class="pe-row" data-tedit="${di}:${ti}"><b>⏱ ${esc(t.name || 'Timer')}</b><small>${esc(pd.timerLine(t))}${t.short ? ' · in the short version' : ''}</small></button></li>`).join('')}</ol>` : ''}
        <button class="btn ghost full" data-add="${di}">${cir.isCircuit(day) ? 'Add moves' : 'Add exercise'}</button>
        <button class="btn ghost full" data-wadd="${di}">Add warm-up item</button>
        ${cir.isCircuit(day) ? '' : `<button class="btn ghost full" data-tadd="${di}">Add timer (Tabata, EMOM, AMRAP)</button>`}
        <button class="btn ghost full" data-circ="${di}">${cir.isCircuit(day) ? single ? 'Change to a normal workout' : 'Change to a normal day' : single ? 'Make it a circuit' : 'Make this day a circuit'}</button>
        ${plan.days.length > 1 ? `<button class="btn ghost full${day.extra ? ' on' : ''}" data-extra="${di}" aria-pressed="${!!day.extra}">${day.extra ? '✓ Extra day: not in the order' : 'Extra day (not in the order, e.g. yoga)'}</button>` : ''}
        ${plan.days.length > 1 ? `<button class="btn-text" data-ddel="${di}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete this day</button>` : ''}</section>`).join('')}
      ${single ? '' : '<button class="btn ghost full" id="pe-addday">Add day</button>'}
      <button class="btn ghost full" id="pe-share">${single ? 'Share this workout' : 'Share this plan'}</button><p class="muted small" id="pe-share-msg" role="status"></p>
      ${single ? `<button class="btn full" id="pe-go"${plan.days[0].items.length ? '' : ' disabled'}>Do it today</button>` : `<button class="btn full" id="pe-use">${chosen === plan.id ? 'This is my usual plan ✓' : 'Use as my usual plan'}</button>
      <div class="list secs"><details class="sec" id="pe-mus"${muscles ? ' open' : ''}><summary>Sets per muscle each week</summary><div>${wk.length ? `${heatHTML(planGroups(plan, d))}<ul class="wk-list">${wk.map(([n, v]) => `<li><span>${esc(n)}</span><b>${Math.round(v * 10) / 10}</b></li>`).join('')}</ul>
        <p class="muted small">A rough estimate: a main muscle counts 1 set, a secondary muscle half a set, minor muscles are not counted. It assumes you do every day once a week.</p>` : '<p class="muted small">Add exercises to see this.</p>'}</div></details></div>`}
      <button class="btn-text pe-del" id="pe-del"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>${single ? 'Delete this workout' : 'Delete this plan'}</button></div>`;
    wire();
  }
  function wire() {
    const $ = s => view.querySelector(s), all$ = s => view.querySelectorAll(s);
    if ($('#pe-mus')) $('#pe-mus').addEventListener('toggle', e => { muscles = e.target.open; });
    $('#pe-name').oninput = e => { plan.name = e.target.value.trim() || (single ? 'My workout' : 'My plan'); save(); };
    $('#pe-note').oninput = e => { plan.note = e.target.value.replace(/\s+$/, ''); save(); };
    all$('[data-dname]').forEach(i => i.oninput = () => { plan.days[+i.dataset.dname].name = i.value.trim() || 'Day ' + (+i.dataset.dname + 1); save(); });
    all$('[data-dup]').forEach(b => b.onclick = () => { move(plan.days, +b.dataset.dup, -1); save(); draw(); });
    all$('[data-ddown]').forEach(b => b.onclick = () => { move(plan.days, +b.dataset.ddown, 1); save(); draw(); });
    all$('[data-ddel]').forEach(b => b.onclick = () => {
      const di = +b.dataset.ddel, [gone] = plan.days.splice(di, 1); save(); draw();
      undo.show('Day deleted', () => undoPlan(plan.id, p => p.days.splice(di, 0, gone)));
    });
    // tick several exercises at once; "Not in the list?" adds the ticked ones, then lets you type your own
    all$('[data-add]').forEach(b => b.onclick = () => {
      const di = +b.dataset.add, add = list => { list.forEach(x => addTo(plan.days[di], x)); if (list.length) { save(); draw(); } };
      workout.openMultiPicker(d, add, { title: cir.isCircuit(plan.days[di]) ? 'Add moves' : 'Add exercises', goLabel: n => `Add ${n} ${cir.isCircuit(plan.days[di]) ? 'move' : 'exercise'}${n === 1 ? '' : 's'}`,
        emptyLabel: 'Not in the list? Add your own', onEmpty: list => { add(list); ownSheet(di); } });
    });
    all$('[data-wadd]').forEach(b => b.onclick = () => {
      const day = plan.days[+b.dataset.wadd];
      const add = w => { (day.warmup = day.warmup || []).push(w); save(); draw(); editWarm(+b.dataset.wadd, day.warmup.length - 1); };
      workout.openPicker(d, x => add({ ex: x.id }), { title: 'Add warm-up item', own: () => add({ name: 'Warm-up item' }) });
    });
    all$('[data-extra]').forEach(b => b.onclick = () => { const day = plan.days[+b.dataset.extra]; if (day.extra) delete day.extra; else day.extra = true; save(); draw(); });   // Home's "up next" skips extra days
    all$('[data-tadd]').forEach(b => b.onclick = () => {
      const di = +b.dataset.tadd, day = plan.days[di];
      (day.timers = day.timers || []).push({ name: 'Finisher', type: 'tabata', cfg: tCfg('tabata', {}) }); save(); draw(); editTimer(di, day.timers.length - 1);
    });
    all$('[data-tedit]').forEach(b => b.onclick = () => { const [di, ti] = b.dataset.tedit.split(':').map(Number); editTimer(di, ti); });
    all$('[data-circ]').forEach(b => b.onclick = () => toggleCircuit(+b.dataset.circ));
    all$('[data-creps]').forEach(b => b.onclick = () => editRounds(+b.dataset.creps));
    all$('[data-crun]').forEach(b => b.onclick = () => { const [di, k] = b.dataset.crun.split(':'); editRun(+di, k); });
    all$('[data-cmove]').forEach(b => b.onclick = () => { const [di, mi] = b.dataset.cmove.split(':').map(Number); editMove(di, mi); });
    all$('[data-wedit]').forEach(b => b.onclick = () => { const [di, wi] = b.dataset.wedit.split(':').map(Number); editWarm(di, wi); });
    all$('[data-edit]').forEach(b => b.onclick = () => { const [di, ii] = b.dataset.edit.split(':').map(Number); editItem(di, ii); });
    // a new empty day, or a copy of one of your single workouts
    if ($('#pe-addday')) $('#pe-addday').onclick = async () => {
      const empty = () => { plan.days.push({ name: 'Day ' + (plan.days.length + 1), items: [] }); save(); draw(); };
      const singles = (await pd.loadAll()).singles.map(data.trPlan).filter(p => p.days[0].items.length);
      if (!singles.length) return empty();
      menu({ title: 'Add day', actions: [{ label: 'An empty day', run: empty },
        ...singles.map(p => ({ label: p.name, sub: 'A copy of your workout · ' + cir.countText(p.days[0]), run: () => { pd.addDay(plan, p); save(); draw(); } }))] });
    };
    if ($('#pe-go')) $('#pe-go').onclick = async () => { await save(); startDay(plan, plan.days[0]); };
    $('#pe-share').onclick = async () => {
      const link = share.makeLink(plan), msg = $('#pe-share-msg');
      try { if (navigator.share) { await navigator.share({ title: plan.name, text: (single ? 'My workout in GymPal: ' : 'My plan in GymPal: ') + plan.name, url: link }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(link); msg.textContent = 'Link copied. Send it to your friend: they get their own copy.'; }
      catch (e) { msg.innerHTML = 'Copy this link and send it to your friend:<br><input class="search" readonly value="' + esc(link) + '" onfocus="this.select()">'; }
    };
    if ($('#pe-use')) $('#pe-use').onclick = async () => { await db.setSetting('myPlan', plan.id); render(view, id); };
    $('#pe-del').onclick = async () => {
      if (single) { const snap = JSON.parse(JSON.stringify(plan)); await pd.remove(plan.id); location.hash = '#/plans'; undo.show('Workout deleted', () => pd.save(snap)); return; }
      if (!await undo.confirmDialog({ title: 'Delete this plan?', text: 'The whole plan, with all its days and exercises, will be deleted. Your finished workouts stay in History.', ok: 'Delete plan' })) return;
      await pd.remove(plan.id); location.hash = '#/plans';
    };
  }
  /* ---- circuit day: rounds and reps, moves, start and finish (DESIGN.md "Circuit days") ---- */
  const nameOf = id => { const x = d.byId.get(id); return x ? x.name : id; };
  function circuitHTML(day, di) {
    const c = day.circuit, run = (k, label, eg) => `<ol class="pe-items list pe-wu"><li><button class="pe-row" data-crun="${di}:${k}"><b>${c[k] ? esc(nameOf(c[k].id)) : 'Add a ' + label}</b><small>${c[k] ? esc([label[0].toUpperCase() + label.slice(1), c[k].amount].filter(Boolean).join(' · ')) : eg}</small></button></li></ol>`;
    return `<p class="label pe-wulabel">Circuit</p>
      <ol class="pe-items list pe-wu"><li><button class="pe-row" data-creps="${di}"><b>${c.reps.length === 1 ? '1 round' : c.reps.length + ' rounds'}: ${esc(cir.scheme(c))}</b><small>Reps of each move, round by round</small></button></li></ol>
      ${run('start', 'start', 'Optional, once before the rounds: for example run 1000 m')}
      <p class="label pe-wulabel">Moves of every round</p>
      <ol class="pe-items list">${c.moves.map((m, mi) => `<li><button class="pe-row" data-cmove="${di}:${mi}"><b>${esc(nameOf(m.id))}</b>${m.note ? `<small>${esc(m.note)}</small>` : ''}</button></li>`).join('') || '<li class="muted small pe-empty">No moves yet.</li>'}</ol>
      ${run('finish', 'finish', 'Optional, once after the last round')}`;
  }
  function toggleCircuit(di) {
    const day = plan.days[di], was = JSON.parse(JSON.stringify(day)), on = !cir.isCircuit(day), timers = on && (day.timers || []).length;
    if (on) {
      // cardio at the very start or end of the day (a run) becomes the circuit's start or finish
      const list = [...day.items], cardio = i => { const x = i && d.byId.get(i.id); return !!x && x.log === 'min'; }, run = i => ({ id: i.id, amount: String(i.reps) });
      const start = cardio(list[0]) ? run(list.shift()) : null, finish = cardio(list[list.length - 1]) ? run(list.pop()) : null;
      day.circuit = { reps: [10, 10, 10], ...(start ? { start } : {}), ...(finish ? { finish } : {}), moves: list.slice(0, cir.MAX.moves).map(i => ({ id: i.id, ...(i.note ? { note: i.note } : {}) })) };
      delete day.timers;
    } else {
      const c = day.circuit; delete day.circuit;   // the exercises stay: the moves with one set per round, start and finish as one set
      const run = r => (r ? [{ id: r.id, sets: 1, reps: String(r.amount || '1').slice(0, 12), rest: 0 }] : []);
      day.items = [...run(c.start), ...c.moves.map(m => { const it = newItem(d.byId.get(m.id) || { id: m.id }); return { ...it, sets: Math.min(12, c.reps.length), reps: it.reps === '8-12' ? repsRange(c.reps) : it.reps, ...(m.note ? { note: m.note } : {}) }; }), ...run(c.finish)];
    }
    save(); draw();
    undo.show(on ? 'This day is a circuit now' + (timers ? '. Its timers were removed' : '') : 'This is a normal day now', () => undoPlan(plan.id, p => { p.days[di] = was; }));
  }
  const repsRange = r => { const lo = Math.min(...r), hi = Math.max(...r); return lo === hi ? String(lo) : lo + '-' + hi; };
  // a sheet that redraws itself: html() gives the inside, wireUp(q, close, paint) the taps
  function sheet(label, html, wireUp) {
    const wrap = document.createElement('div'); let first = true;
    const close = () => { wrap.remove(); draw(); };
    const paint = () => {
      const top = first ? 0 : wrap.querySelector('.sheet').scrollTop;
      wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px${first ? '' : ';animation:none'}" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="sheet-head"><h2>${esc(label)}</h2></div>${html()}</section>`;
      first = false; wrap.querySelector('.sheet').scrollTop = top; wrap.querySelector('.scrim').onclick = close;
      wireUp(s => wrap.querySelectorAll(s), close, paint);
    };
    document.body.appendChild(wrap); paint();
  }
  const SCHEMES = [[12, 9, 6, 3], [21, 15, 9], [10, 10, 10]];
  function editRounds(di) {
    const c = plan.days[di].circuit;
    sheet('Rounds and reps', () => `<p class="muted small">One number is one round: how many reps of each move. Moves logged by time (like a plank) count it as seconds.</p>
      <div class="chips wrap">${SCHEMES.map((x, i) => `<button class="chip${x.join() === c.reps.join() ? ' on' : ''}" type="button" data-sch="${i}">${x.join(', ')}</button>`).join('')}</div>
      ${c.reps.map((n, i) => `<div class="stp"><span>Round ${i + 1}</span><button class="stp-b" data-r="${i}" data-d="-1" aria-label="Fewer reps in round ${i + 1}">−</button><b>${n}</b><button class="stp-b" data-r="${i}" data-d="1" aria-label="More reps in round ${i + 1}">+</button></div>`).join('')}
      <div class="ie-acts"><button class="btn ghost" type="button" id="cr-add" ${c.reps.length >= cir.MAX.rounds ? 'disabled' : ''}>Add a round</button><button class="btn ghost" type="button" id="cr-del" ${c.reps.length < 2 ? 'disabled' : ''}>Remove the last</button></div>`,
    (q, close, paint) => {
      const done = () => { save(); paint(); };
      q('[data-sch]').forEach(b => b.onclick = () => { c.reps = [...SCHEMES[+b.dataset.sch]]; done(); });
      q('[data-r]').forEach(b => b.onclick = () => { const i = +b.dataset.r; c.reps[i] = Math.min(cir.MAX.reps, Math.max(1, c.reps[i] + +b.dataset.d)); done(); });
      q('#cr-add')[0].onclick = () => { c.reps.push(c.reps[c.reps.length - 1]); done(); };
      q('#cr-del')[0].onclick = () => { c.reps.pop(); done(); };
    });
  }
  function editRun(di, k) {
    const c = plan.days[di].circuit, first = !c[k];
    const pick = then => workout.openPicker(d, x => { c[k] = { id: x.id, amount: c[k] ? c[k].amount : '1000 m' }; save(); draw(); then(); }, { title: k === 'start' ? 'Start with' : 'Finish with' });
    const open = () => sheet(k === 'start' ? 'Start' : 'Finish', () => `<p class="ie-l"><b>${esc(nameOf(c[k].id))}</b></p>
      <label class="ie-l">How much <input class="search" id="cr-amt" value="${esc(c[k].amount || '')}" maxlength="${cir.MAX.amount}" placeholder="for example: 1000 m, 5 min" aria-label="How much"></label>
      <div class="ie-acts"><button class="btn ghost" type="button" id="cr-ex">Change exercise</button></div><button class="btn-text" type="button" id="cr-rm">Remove</button>`,
    (q, close, paint) => {
      q('#cr-amt')[0].oninput = e => { c[k].amount = e.target.value.trim(); save(); };
      q('#cr-ex')[0].onclick = () => pick(paint);
      q('#cr-rm')[0].onclick = () => { const gone = c[k]; delete c[k]; save(); close(); undo.show('Removed', () => undoPlan(plan.id, p => { const y = p.days[di]; if (cir.isCircuit(y)) { y.circuit[k] = gone; cir.sync(y); } })); };
    });
    if (first) pick(open); else open();
  }
  function editMove(di, mi) {
    const c = plan.days[di].circuit;
    sheet('Move', () => { const m = c.moves[mi]; return `<p class="ie-l"><b>${mi + 1}. ${esc(nameOf(m.id))}</b></p>
      <label class="ie-l">Note <input class="search" id="cr-note" value="${esc(m.note || '')}" maxlength="${cir.MAX.note}" placeholder="for example: total reps, switch arms" aria-label="Note"></label>
      <div class="ie-acts"><button class="btn ghost" type="button" id="cr-up" ${mi ? '' : 'disabled'}>Move up</button><button class="btn ghost" type="button" id="cr-down" ${mi < c.moves.length - 1 ? '' : 'disabled'}>Move down</button></div>
      <div class="ie-acts"><button class="btn ghost" type="button" id="cr-ex">Change exercise</button></div><button class="btn-text" type="button" id="cr-rm">Delete move</button>`; },
    (q, close, paint) => {
      const m = c.moves[mi], step = dir => { move(c.moves, mi, dir); mi += dir; save(); draw(); paint(); };
      q('#cr-note')[0].oninput = e => { const v = e.target.value.trim(); if (v) m.note = v; else delete m.note; save(); };
      q('#cr-up')[0].onclick = () => step(-1); q('#cr-down')[0].onclick = () => step(1);
      q('#cr-ex')[0].onclick = () => workout.openPicker(d, x => { m.id = x.id; save(); paint(); }, { title: 'Change exercise' });
      q('#cr-rm')[0].onclick = () => { c.moves.splice(mi, 1); save(); close(); undo.show('Move deleted', () => undoPlan(plan.id, p => { const y = p.days[di]; if (cir.isCircuit(y)) { y.circuit.moves.splice(mi, 0, m); cir.sync(y); } })); };
    });
  }
  function editItem(di, ii) {
    const day = plan.days[di], it = day.items[ii];
    let x = d.byId.get(it.id);
    const wrap = document.createElement('div');
    let first = true;
    const paint = () => {
      wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Edit exercise">
        <div class="sheet-head"><h2>${esc(x ? x.name : it.id)}</h2><button class="btn ghost" id="ie-done">Close</button></div>
        <button class="btn ghost full" id="ie-swap" type="button">Change exercise</button>
        <div class="stp"><span>Sets</span><button class="stp-b" data-f="sets" data-d="-1" aria-label="Fewer sets">−</button><b>${it.sets}</b><button class="stp-b" data-f="sets" data-d="1" aria-label="More sets">+</button></div>
        <div class="stp"><span>Rest</span><button class="stp-b" data-f="rest" data-d="-1" aria-label="Less rest">−</button><b>${it.rest ? it.rest + ' s' : 'None'}</b><button class="stp-b" data-f="rest" data-d="1" aria-label="More rest">+</button></div>
        ${ii < day.items.length - 1 ? `<button class="btn ghost full${it.ss ? ' on' : ''}" id="ie-ss" aria-pressed="${!!it.ss}">${it.ss ? '✓ Back to back with the next exercise' : 'Back to back with the next exercise (superset)'}</button>` : ''}
        <div class="stp"><span>Short version</span><button class="stp-b" data-f="short" data-d="-1" aria-label="Fewer sets in the short version">−</button><b>${it.short === undefined ? 'Auto' : it.short ? it.short + ' set' + (it.short === 1 ? '' : 's') : 'Left out'}</b><button class="stp-b" data-f="short" data-d="1" aria-label="More sets in the short version">+</button></div>
        <p class="muted small">Auto on every exercise of the day = the first half of the day. Once one exercise has sets here, the short version is only the exercises with sets here.</p>
        <label class="ie-l">Reps <input class="search" id="ie-reps" data-digits value="${esc(it.reps)}" maxlength="12" aria-label="Reps, for example 8-12"></label>
        <label class="ie-l">Note <input class="search" id="ie-note" value="${esc(it.note || '')}" maxlength="60" placeholder="for example: per arm" aria-label="Note"></label>
        <div class="ie-acts"><button class="btn ghost" id="ie-up" ${ii === 0 ? 'disabled' : ''}>Move up</button><button class="btn ghost" id="ie-down" ${ii === day.items.length - 1 ? 'disabled' : ''}>Move down</button></div>
        ${plan.days.length > 1 ? `<p class="label">Move to another day</p><div class="chips wrap">${plan.days.map((dy, k) => k === di ? '' : `<button class="chip" type="button" data-today="${k}">${esc(dy.name)}</button>`).join('')}</div>` : ''}<button class="btn-text" id="ie-rm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete exercise</button></section>`;
      const q = s => wrap.querySelector(s);
      if (!first) q('.sheet').style.animation = 'none';
      first = false;
      wrap.querySelectorAll('.stp-b').forEach(b => b.onclick = () => {
        const dir = +b.dataset.d;
        if (b.dataset.f === 'sets') it.sets = Math.min(12, Math.max(1, it.sets + dir));
        else if (b.dataset.f === 'short') {   // Auto (no value) → Left out (0) → 1, 2 … sets
          const v = it.short === undefined ? -1 : it.short, n = Math.min(it.sets, Math.max(-1, v + dir));
          if (n < 0) delete it.short; else it.short = n;
        }
        else it.rest = Math.min(300, Math.max(0, (it.rest || 0) + 15 * dir));
        save(); paint();
      });
      if (q('#ie-ss')) q('#ie-ss').onclick = () => { if (it.ss) delete it.ss; else it.ss = true; save(); paint(); };   // superset: rest only after the last of the group
      q('#ie-reps').oninput = e => { it.reps = e.target.value.trim() || '8-12'; save(); };
      q('#ie-note').oninput = e => { const v = e.target.value.trim(); if (v) it.note = v; else delete it.note; save(); };
      const close = () => { wrap.remove(); draw(); };
      q('.scrim').onclick = close; q('#ie-done').onclick = close;
      // swap for another exercise in the same place; sets, rest and note stay. Reps change only if they were still the starting ones.
      q('#ie-swap').onclick = () => workout.openPicker(d, y => {
        const was = newItem(x || { log: 'wr' }), now = newItem(y);
        it.id = y.id; x = y;
        if (it.reps === was.reps && now.reps !== was.reps) it.reps = now.reps;
        save(); paint();
      }, { title: 'Change exercise' });
      // moving keeps the sheet open, so a few taps move it far
      const step = dir => { const j = ii + dir; if (j < 0 || j >= day.items.length) return; move(day.items, ii, dir); ii = j; save(); draw(); paint(); };
      // to the end of another day (a superset mark doesn't travel)
      wrap.querySelectorAll('[data-today]').forEach(b => b.onclick = () => { const [gone] = day.items.splice(ii, 1); delete gone.ss; const to = plan.days[+b.dataset.today]; if (cir.isCircuit(to)) to.circuit.moves.push({ id: gone.id, ...(gone.note ? { note: gone.note } : {}) }); else to.items.push(gone); save(); wrap.remove(); draw(); });
      q('#ie-up').onclick = () => step(-1);
      q('#ie-down').onclick = () => step(1);
      q('#ie-rm').onclick = () => { const [gone] = day.items.splice(ii, 1); save(); wrap.remove(); draw(); undo.show('Exercise removed', () => undoPlan(plan.id, p => p.days[di] && p.days[di].items.splice(ii, 0, gone))); };
    };
    document.body.appendChild(wrap); paint();
  }
  // a timer block's setup: the interval timer's own fields, with moves and a note
  const TT = ['tabata', 'emom', 'amrap'];
  function tCfg(type, c) {
    const o = {}; TYPES[type].fields.forEach(f => { o[f.k] = Number.isFinite(c[f.k]) ? Math.min(f.max, Math.max(f.min, c[f.k])) : f.d; });
    if (c.moves && c.moves.length) o.moves = c.moves; if (c.note) o.note = c.note; return o;
  }
  function editTimer(di, ti) {
    const day = plan.days[di], t = day.timers[ti], wrap = document.createElement('div');
    let first = true;
    const paint = () => {
      const T = TYPES[t.type], val = f => t.cfg[f.k] + (f.u ? ' ' + f.u : '');
      wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Edit timer">
        <div class="sheet-head"><h2>Timer</h2><button class="btn ghost" id="te-done">Close</button></div>
        <p class="muted small">A timer comes after the exercises of this day, for example a finisher. In the workout, open it and tap "Start this timer".</p>
        <label class="ie-l">Name <input class="search" id="te-name" value="${esc(t.name || '')}" maxlength="40" placeholder="for example: Finisher" aria-label="Name"></label>
        <div class="chips">${TT.map(k => `<button class="chip${k === t.type ? ' on' : ''}" data-tt="${k}" aria-pressed="${k === t.type}">${esc(TYPES[k].name)}</button>`).join('')}</div>
        <p class="muted small">${esc(T.blurb)}</p>
        ${T.fields.filter(f => !f.show || f.show(t.cfg)).map(f => `<div class="stp"><span>${esc(f.l)}</span><button class="stp-b" data-k="${f.k}" data-d="-1" aria-label="Less ${esc(f.l)}">−</button><b>${esc(val(f))}</b><button class="stp-b" data-k="${f.k}" data-d="1" aria-label="More ${esc(f.l)}">+</button></div>`).join('')}
        <label class="ie-l">Moves, one per line <textarea class="search" id="te-moves" rows="3" maxlength="500" placeholder="for example:&#10;10 squats&#10;10 push-ups">${esc((t.cfg.moves || []).join('\n'))}</textarea></label>
        <label class="ie-l">Note <input class="search" id="te-note" value="${esc(t.cfg.note || '')}" maxlength="200" placeholder="for example: keep your back flat" aria-label="Note"></label>
        <button class="btn ghost full${t.short ? ' on' : ''}" id="te-short" aria-pressed="${!!t.short}">${t.short ? '✓ Also in the short version' : 'Also in the short version'}</button>
        <div class="ie-acts"><button class="btn ghost" id="te-up" ${ti === 0 ? 'disabled' : ''}>Move up</button><button class="btn ghost" id="te-down" ${ti === day.timers.length - 1 ? 'disabled' : ''}>Move down</button></div><button class="btn-text" id="te-rm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete timer</button></section>`;
      const q = s => wrap.querySelector(s);
      if (!first) q('.sheet').style.animation = 'none';
      first = false;
      q('#te-name').oninput = e => { t.name = e.target.value.trim(); save(); };
      wrap.querySelectorAll('[data-tt]').forEach(b => b.onclick = () => { t.type = b.dataset.tt; t.cfg = tCfg(t.type, t.cfg); save(); paint(); });
      wrap.querySelectorAll('.stp-b').forEach(b => b.onclick = () => { const f = T.fields.find(x => x.k === b.dataset.k); t.cfg[f.k] = Math.min(f.max, Math.max(f.min, t.cfg[f.k] + f.step * +b.dataset.d)); save(); paint(); });
      q('#te-moves').oninput = e => { const m = e.target.value.split('\n').map(x => x.trim().slice(0, 40)).filter(Boolean).slice(0, 12); if (m.length) t.cfg.moves = m; else delete t.cfg.moves; save(); };
      q('#te-note').oninput = e => { const v = e.target.value.trim(); if (v) t.cfg.note = v; else delete t.cfg.note; save(); };
      q('#te-short').onclick = () => { if (t.short) delete t.short; else t.short = true; save(); paint(); };
      const close = () => { if (!t.name) t.name = 'Timer'; save(); wrap.remove(); draw(); };
      q('.scrim').onclick = close; q('#te-done').onclick = close;
      q('#te-up').onclick = () => { move(day.timers, ti, -1); save(); wrap.remove(); draw(); };
      q('#te-down').onclick = () => { move(day.timers, ti, 1); save(); wrap.remove(); draw(); };
      q('#te-rm').onclick = () => { const [gone] = day.timers.splice(ti, 1); if (!day.timers.length) delete day.timers; save(); wrap.remove(); draw(); undo.show('Timer removed', () => undoPlan(plan.id, p => { if (p.days[di]) (p.days[di].timers = p.days[di].timers || []).splice(ti, 0, gone); })); };
    };
    document.body.appendChild(wrap); paint();
  }
  // one warm-up item: own name, amount, short cue, the exercise its Guide link opens
  function editWarm(di, wi) {
    const day = plan.days[di], w = day.warmup[wi], wrap = document.createElement('div');
    let first = true;
    const paint = () => {
      const x = w.ex && d.byId.get(w.ex);
      wrap.innerHTML = `<div class="scrim" style="z-index:40"></div><section class="sheet" style="z-index:41;padding-bottom:24px" role="dialog" aria-modal="true" aria-label="Edit warm-up item">
        <div class="sheet-head"><h2>Warm-up item</h2><button class="btn ghost" id="we-done">Close</button></div>
        <p class="muted small">Warm-up items are an optional checklist on the workout page. They are ticked, not logged as sets.</p>
        <label class="ie-l">Name <input class="search" id="we-name" value="${esc(w.name || '')}" maxlength="60" placeholder="${esc(x ? x.name : 'for example: Easy bike')}" aria-label="Name"></label>
        <label class="ie-l">How much <input class="search" id="we-amt" value="${esc(w.amount || '')}" maxlength="60" placeholder="for example: 8 min, 10 per side" aria-label="How much"></label>
        <label class="ie-l">Short tip <input class="search" id="we-cue" value="${esc(w.cue || '')}" maxlength="240" placeholder="for example: easy pace, you can talk" aria-label="Short tip"></label>
        <div class="stp"><span>Rounds</span><button class="stp-b" data-wr="-1" aria-label="Fewer rounds">−</button><b>${w.rounds || 1}</b><button class="stp-b" data-wr="1" aria-label="More rounds">+</button></div>
        ${cir.isCircuit(day) ? '<p class="muted small">Items next to each other with the same rounds are shown one by one, round after round.</p>' : ''}
        <p class="ie-l">Guide opens: <b>${x ? esc(x.name) : 'nothing'}</b></p>
        <div class="ie-acts"><button class="btn ghost" id="we-ex" type="button">${x ? 'Change exercise' : 'Pick exercise'}</button>${x ? '<button class="btn ghost" id="we-unex" type="button">No guide</button>' : ''}</div>
        <div class="ie-acts"><button class="btn ghost" id="we-up" ${wi === 0 ? 'disabled' : ''}>Move up</button><button class="btn ghost" id="we-down" ${wi === day.warmup.length - 1 ? 'disabled' : ''}>Move down</button></div><button class="btn-text" id="we-rm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete warm-up item</button></section>`;
      const q = s => wrap.querySelector(s);
      if (!first) q('.sheet').style.animation = 'none';
      first = false;
      const field = (sel, k) => { q(sel).oninput = e => { const v = e.target.value.trim(); if (v) w[k] = v; else delete w[k]; save(); }; };
      wrap.querySelectorAll('[data-wr]').forEach(b => b.onclick = () => { const n = Math.min(10, Math.max(1, (w.rounds || 1) + +b.dataset.wr)); if (n > 1) w.rounds = n; else delete w.rounds; save(); paint(); });
      field('#we-name', 'name'); field('#we-amt', 'amount'); field('#we-cue', 'cue');
      const close = () => { if (!w.name && !w.ex) w.name = 'Warm-up item'; save(); wrap.remove(); draw(); };
      q('.scrim').onclick = close; q('#we-done').onclick = close;
      q('#we-ex').onclick = () => workout.openPicker(d, y => { w.ex = y.id; save(); paint(); }, { title: 'Exercise for the Guide' });
      if (q('#we-unex')) q('#we-unex').onclick = () => { if (!w.name) w.name = x.name; delete w.ex; save(); paint(); };
      q('#we-up').onclick = () => { move(day.warmup, wi, -1); save(); wrap.remove(); draw(); };
      q('#we-down').onclick = () => { move(day.warmup, wi, 1); save(); wrap.remove(); draw(); };
      q('#we-rm').onclick = () => { const [gone] = day.warmup.splice(wi, 1); save(); wrap.remove(); draw(); undo.show('Warm-up item removed', () => undoPlan(plan.id, p => { if (p.days[di]) (p.days[di].warmup = p.days[di].warmup || []).splice(wi, 0, gone); })); };
    };
    document.body.appendChild(wrap); paint();
  }
  draw();
}
