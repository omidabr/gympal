// Number fields accept Persian and Arabic digits (۴۰ or ٤٠): they turn into 40 while you type, so the app can count with them.
// One listener for every number field (inputmode decimal/numeric) and any field marked data-digits.
// It runs before the screens' own listeners (capture), so they only ever see 0-9.
const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
export const latin = s => String(s).replace(/[۰-۹]/g, d => FA.indexOf(d)).replace(/[٠-٩]/g, d => AR.indexOf(d)).replace(/٫/g, '.');

document.addEventListener('input', e => {
  const el = e.target;
  if (!el.matches || !el.matches('input[inputmode="decimal"], input[inputmode="numeric"], input[data-digits]')) return;
  const v = latin(el.value);
  if (v === el.value) return;
  const at = el.selectionStart;   // same length, so the cursor stays where it was
  el.value = v;
  try { el.setSelectionRange(at, at); } catch (err) {}
}, true);
