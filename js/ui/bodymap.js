// Simple front + back body outline. Tap a muscle area to pick it (tap again to clear).
const FRONT = [
  ['shoulders', '<ellipse cx="29" cy="46" rx="9" ry="8"/><ellipse cx="71" cy="46" rx="9" ry="8"/>'],
  ['chest', '<path d="M38 42h24c3 0 4 4 4 9v6c-3 4-9 5-16 5s-13-1-16-5v-6c0-5 1-9 4-9z"/>'],
  ['biceps', '<ellipse cx="21" cy="66" rx="6" ry="12"/><ellipse cx="79" cy="66" rx="6" ry="12"/>'],
  ['forearms', '<ellipse cx="16" cy="95" rx="5.5" ry="14"/><ellipse cx="84" cy="95" rx="5.5" ry="14"/>'],
  ['abs', '<rect x="40" y="66" width="20" height="38" rx="6"/>'],
  ['hips', '<path d="M33 106h8v12h-8zM59 106h8v12h-8z"/>'],
  ['quads', '<ellipse cx="39" cy="140" rx="11" ry="26"/><ellipse cx="61" cy="140" rx="11" ry="26"/>'],
  ['inner', '<path d="M47 124h6v32h-6z"/>'],
  ['calves', '<ellipse cx="38" cy="184" rx="7" ry="16"/><ellipse cx="62" cy="184" rx="7" ry="16"/>'],
];
const BACK = [
  ['shoulders', '<ellipse cx="29" cy="46" rx="9" ry="8"/><ellipse cx="71" cy="46" rx="9" ry="8"/>'],
  ['back', '<path d="M38 40h24l4 8v34c0 6-6 10-16 10s-16-4-16-10V48z"/>'],
  ['triceps', '<ellipse cx="21" cy="66" rx="6" ry="12"/><ellipse cx="79" cy="66" rx="6" ry="12"/>'],
  ['forearms', '<ellipse cx="16" cy="95" rx="5.5" ry="14"/><ellipse cx="84" cy="95" rx="5.5" ry="14"/>'],
  ['glutes', '<ellipse cx="41" cy="112" rx="10" ry="10"/><ellipse cx="59" cy="112" rx="10" ry="10"/>'],
  ['hamstrings', '<ellipse cx="39" cy="145" rx="11" ry="22"/><ellipse cx="61" cy="145" rx="11" ry="22"/>'],
  ['calves', '<ellipse cx="38" cy="184" rx="7" ry="16"/><ellipse cx="62" cy="184" rx="7" ry="16"/>'],
];
function view(name, regions, selected, levels) {
  const body = '<circle cx="50" cy="17" r="11" class="bm-out"/><path class="bm-out" d="M44 28h12v8H44z"/>';
  return `<figure class="bm"><svg viewBox="0 0 100 205" role="group" aria-label="${name} view">${body}` +
    regions.map(([g, shape]) => levels
      ? `<g class="bm-r l-${levels[g] || 'x'}">${shape}</g>`
      : `<g class="bm-r${selected === g ? ' on' : ''}" data-g="${g}" tabindex="0" role="button" aria-label="${g}">${shape}</g>`).join('') +
    `</svg><figcaption>${name}</figcaption></figure>`;
}
// how many sets a muscle got, as three steps of grey next to the busiest one: values = {group: sets}
export function heatHTML(values) {
  const max = Math.max(0, ...Object.values(values)), lv = {};
  for (const [g, v] of Object.entries(values)) if (v > 0) lv[g] = v >= max * 2 / 3 ? 'M' : v >= max / 3 ? 'S' : 'm';
  return `<div class="bm-heat" aria-hidden="true">${bodyMapHTML(null, lv)}<p class="bm-leg small muted"><i class="l-x"></i>None<i class="l-m"></i><i class="l-S"></i><i class="l-M"></i>Most sets</p></div>`;
}
// selected = group key to highlight (tappable map); levels = {group: 'M'|'S'|'m'} for a read-only map
export function bodyMapHTML(selected, levels) {
  return `<div class="bm-wrap">${view('Front', FRONT, selected, levels)}${view('Back', BACK, selected, levels)}</div>`;
}
