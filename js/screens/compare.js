// Compare two exercises side by side (#/compare/<id>/<id>), opened from the hold menu of an exercise. Only what the library knows:
// nothing is scored. "Easier to learn" comes from the hand-made Easier / Harder tags; without a tag that line is left out.
import * as data from '../data.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const names = (x, l) => x.muscles.filter(m => m[1] === l).map(m => m[0]).join(data.lang() === 'fa' ? '، ' : ', ');

// 'a', 'b' or '' when there is no tag between the two
export function easier(a, b) {
  const tag = (x, y) => ((x.alt || []).find(z => z[0] === y.id) || [])[1];
  const ab = tag(a, b), ba = tag(b, a);
  return ab === 'easier' || ba === 'harder' ? 'b' : ab === 'harder' || ba === 'easier' ? 'a' : '';
}

export async function render(view, idA, idB) {
  const d = await data.load(), a = d.byId.get(idA), b = d.byId.get(idB);
  if (!a || !b) { view.innerHTML = '<p><a href="#/exercises" class="back" data-back>‹ Back</a></p><p>Exercise not found.</p>'; return; }
  const L = data.langAttr(), e = easier(a, b);
  const head = x => `<a class="cp-x" href="#/ex/${encodeURIComponent(x.id)}"><img src="./img/ex/${encodeURIComponent(x.id)}/0.jpg" alt=""><b${L}>${esc(x.name)}</b><span class="small">Guide ›</span></a>`;
  const row = (label, f) => { const [p, q] = [f(a), f(b)]; return p || q ? `<h2 class="label">${label}</h2><div class="cp-r"><p${L}>${esc(p || '–')}</p><p${L}>${esc(q || '–')}</p></div>` : ''; };
  view.innerHTML = `<p><a href="#/exercises" class="back" data-back>‹ Back</a></p><h1>Compare</h1>
    <div class="cp-r cp-top">${head(a)}${head(b)}</div>
    ${e ? `<h2 class="label">Easier to learn</h2><p class="cp-easy"${L}>${esc((e === 'a' ? a : b).name)}</p>` : ''}
    ${row('Main muscles', x => names(x, 'M'))}
    ${row('Also works', x => names(x, 'S'))}
    ${row('Equipment', x => [x.eq, ...(x.gear || [])].map(g => data.term('eq', g)).join(' + '))}
    ${row('Level', x => data.term('level', x.level))}
    ${row('Type', x => data.term('type', { compound: 'Compound', isolation: 'Isolation' }[x.mech] || ''))}
    <p class="muted small">Neither is better. Pick the one that feels good and that your gym has.</p>`;
}
