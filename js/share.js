// Share a plan as a link (a copy: the other person gets their own plan; nothing is ever overwritten).
// The plan is packed into the link itself, so no server is needed.
const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = t => decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))));

export function makeLink(plan) {
  const pack = { v: 1, n: plan.name, d: plan.days.map(d => [d.name, d.items.map(i => [i.id, i.sets, String(i.reps), i.rest || 0, i.note || ''])]) };
  return location.origin + location.pathname + '#/import/' + b64(JSON.stringify(pack));
}

const clamp = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const str = (v, max) => String(v == null ? '' : v).slice(0, max);

// returns { plan, dropped } or null if the link is not a plan
export function readLink(token, byId) {
  let p;
  try { p = JSON.parse(unb64(token)); } catch (e) { return null; }
  if (!p || p.v !== 1 || !Array.isArray(p.d) || p.d.length > 14) return null;
  let dropped = 0;
  const days = p.d.map((d, i) => {
    const items = [];
    for (const it of Array.isArray(d[1]) ? d[1].slice(0, 40) : []) {
      if (!Array.isArray(it) || !byId.has(it[0])) { dropped++; continue; }
      const o = { id: it[0], sets: clamp(it[1], 1, 12, 3), reps: str(it[2], 12).replace(/[^0-9a-zA-Z\-–+ ]/g, '') || '8-12' };
      const rest = clamp(it[3], 0, 600, 0); if (rest) o.rest = rest;
      const note = str(it[4], 60).trim(); if (note) o.note = note;
      items.push(o);
    }
    return { name: str(d[0], 60).trim() || 'Day ' + (i + 1), items };
  });
  return { plan: { name: str(p.n, 60).trim() || 'Shared plan', note: '', days }, dropped };
}
