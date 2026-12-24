// "Print or save as PDF" for a plan: a clean black-on-white page, with empty boxes to write weights by hand.
// Uses the phone's own print screen (which can save a PDF). The page is only shown on paper (css/app.css "@media print").
import * as pd from '../plans-data.js';
import * as data from '../data.js';
import * as wu from './warmup.js';
import * as cir from '../circuit.js';
import * as persian from '../persian.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ltr = s => (persian.on() ? `<bdi style="white-space:nowrap">${esc(persian.tr(s))}</bdi>` : `<bdi dir="ltr">${esc(s)}</bdi>`);   // "3 × 6–10" and "90 s" read the same way in Farsi
const auto = s => `<bdi>${esc(s)}</bdi>`;

function dayHTML(day, d) {
  const name = id => { const x = d.byId.get(id); return x ? x.name : id; };
  const warm = (day.warmup || []).length ? `<p><b>Warm-up (optional):</b> ${day.warmup.map(w => auto([wu.nameOf(w, d), wu.amountOf(w)].filter(Boolean).join(' '))).join(' · ')}</p>` : '';
  const timers = (day.timers || []).map(t => `<p><b>Timer:</b> ${auto(t.name || 'Timer')} · ${auto(pd.timerLine(t))}${t.cfg && t.cfg.moves ? ' · ' + t.cfg.moves.map(auto).join(', ') : ''}</p>`).join('');
  let table;
  if (cir.isCircuit(day)) {
    const c = day.circuit, run = (t, r) => (r ? `<p><b>${t}:</b> ${auto(name(r.id))} ${auto(r.amount)}</p>` : '');
    table = `${run('Start', c.start)}<p><b>${c.reps.length === 1 ? '1 round' : c.reps.length + ' rounds'}:</b> ${esc(cir.scheme(c))} reps of each move</p>
      <table><thead><tr><th>Move</th><th>Note</th><th class="pp-w">Weight</th></tr></thead><tbody>${c.moves.map((m, i) => `<tr><td>${i + 1}. ${auto(name(m.id))}</td><td>${auto(m.note)}</td><td></td></tr>`).join('')}</tbody></table>${run('Finish', c.finish)}`;
  } else {
    const lab = pd.labels(day.items);
    table = day.items.length ? `<table><thead><tr><th>Exercise</th><th>Sets × reps</th><th>Rest</th><th class="pp-w">Weight</th></tr></thead><tbody>${day.items.map((it, i) =>
      `<tr><td>${esc(lab[i])}. ${auto(name(it.id))}${it.note ? `<small>${auto(it.note)}</small>` : ''}</td><td>${ltr(it.sets + ' × ' + String(it.reps).replace('-', '–'))}</td><td>${it.ss ? 'none, go to the next' : it.rest ? ltr(it.rest + ' s') : '–'}</td><td></td></tr>`).join('')}</tbody></table>` : '<p>No exercises yet.</p>';
  }
  return `<section><h2>${auto(day.name)}</h2>${warm}${table}${timers}</section>`;
}

export function print(plan, d) {
  document.getElementById('print')?.remove();
  const box = document.createElement('div');
  box.id = 'print'; box.dir = data.lang() === 'fa' ? 'rtl' : 'ltr';
  box.innerHTML = `<h1>${auto(plan.name)}</h1>${plan.note ? `<p class="pp-note" dir="auto">${esc(plan.note)}</p>` : ''}${plan.days.map(day => dayHTML(day, d)).join('')}`;
  persian.apply(box);   // now: the print screen opens before the page is translated by itself
  document.body.appendChild(box);   // left in place until the next print: iPhones print after this function has ended
  const title = document.title;
  document.title = plan.name;   // the suggested file name of the PDF
  addEventListener('afterprint', () => { document.title = title; }, { once: true });
  window.print();
}
