import * as cir from './circuit.js';
// Share a plan as a link (a copy: the other person gets their own plan; nothing is ever overwritten).
// The plan is packed into the link itself, so no server is needed.
const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = t => decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))));

// v2 (Dec 13, 2026) also carries the plan note, extra days, warm-up checklists, timer blocks, groups and the short version.
// Dec 23: a circuit day has its circuit as a 6th part (its items are made from it), and a warm-up item its rounds as a 5th.
// A day: [name, items, flags, warm-up, timers, circuit?]; an item: [id, sets, reps, rest, note, short (-1 = auto), back-to-back (1/0)].
export function makeLink(plan) {
  // a plan sent by link (Pegah's): the short link opens the plan as it is in GymPal, translations and later changes included
  if (plan.example && plan.code) return location.origin + location.pathname + '#/get/' + plan.code;
  const pack = { v: 2, n: plan.name, t: plan.note || '', ...(plan.home ? { h: 1 } : {}), ...(plan.single ? { o: 1 } : {}), d: plan.days.map(d => [d.name,
    (cir.isCircuit(d) ? [] : d.items).map(i => [i.id, i.sets, String(i.reps), i.rest || 0, i.note || '', typeof i.short === 'number' ? i.short : -1, i.ss ? 1 : 0]),
    d.extra ? 1 : 0,
    (d.warmup || []).map(w => [w.ex || '', w.name || '', w.amount || '', w.cue || '', ...(w.rounds > 1 ? [w.rounds] : [])]),
    (d.timers || []).map(t => [t.name || '', t.type, t.cfg || {}, t.short ? 1 : 0]), ...(cir.isCircuit(d) ? [d.circuit] : [])]) };
  return location.origin + location.pathname + '#/import/' + b64(JSON.stringify(pack));
}

const clamp = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const str = (v, max) => String(v == null ? '' : v).slice(0, max);
// timer fields a shared link may set: [key, min, max, default] (the same limits as the interval timer)
const TIMER = {
  tabata: [['rounds', 1, 50, 8], ['work', 5, 300, 20], ['rest', 0, 300, 10], ['sets', 1, 20, 1], ['setRest', 0, 600, 60]],
  emom: [['every', 1, 10, 1], ['rounds', 1, 60, 10]],
  amrap: [['minutes', 1, 90, 10]],
};

// returns { plan, dropped } or null if the link is not a plan
export function readLink(token, byId) {
  let p;
  try { p = JSON.parse(unb64(token)); } catch (e) { return null; }
  if (!p || (p.v !== 1 && p.v !== 2) || !Array.isArray(p.d) || p.d.length > 14) return null;
  let dropped = 0;
  const days = p.d.map((d, i) => {
    const items = [];
    for (const it of Array.isArray(d[1]) ? d[1].slice(0, 40) : []) {
      if (!Array.isArray(it) || !byId.has(it[0])) { dropped++; continue; }
      const o = { id: it[0], sets: clamp(it[1], 1, 12, 3), reps: str(it[2], 12).replace(/[^0-9a-zA-Z\-–+ ]/g, '') || '8-12' };
      const rest = clamp(it[3], 0, 600, 0); if (rest) o.rest = rest;
      const note = str(it[4], 60).trim(); if (note) o.note = note;
      if (Number.isFinite(Number(it[5])) && Number(it[5]) >= 0) o.short = clamp(it[5], 0, o.sets, 0);
      if (it[6] === 1) o.ss = true;
      items.push(o);
    }
    const day = { name: str(d[0], 60).trim() || 'Day ' + (i + 1), items };
    if (d[2] === 1) day.extra = true;
    const wu = (Array.isArray(d[3]) ? d[3].slice(0, 20) : []).filter(Array.isArray).map(w => {
      const o = {}; if (w[0] && byId.has(w[0])) o.ex = String(w[0]);
      for (const [k, j, max] of [['name', 1, 60], ['amount', 2, 60], ['cue', 3, 240]]) { const v = str(w[j], max).trim(); if (v) o[k] = v; }
      const rounds = clamp(w[4], 1, 10, 1); if (rounds > 1) o.rounds = rounds;
      return o.ex || o.name ? o : null;
    }).filter(Boolean);
    if (wu.length) day.warmup = wu;
    const tm = (Array.isArray(d[4]) ? d[4].slice(0, 6) : []).filter(t => Array.isArray(t) && TIMER[t[1]]).map(t => {
      const c = t[2] && typeof t[2] === 'object' ? t[2] : {}, cfg = {};
      for (const [k, lo, hi, def] of TIMER[t[1]]) cfg[k] = clamp(c[k], lo, hi, def);
      const mv = (Array.isArray(c.moves) ? c.moves : []).map(m => str(m, 40).trim()).filter(Boolean).slice(0, 12); if (mv.length) cfg.moves = mv;
      const nt = str(c.note, 200).trim(); if (nt) cfg.note = nt;
      return { name: str(t[0], 40).trim() || 'Timer', type: t[1], cfg, ...(t[3] === 1 ? { short: true } : {}) };
    });
    if (tm.length) day.timers = tm;
    if (d[5]) {
      const c = cir.clean(d[5], id => typeof id === 'string' && byId.has(id));
      if (c) { dropped += c.dropped; if (c.circuit) { day.circuit = c.circuit; delete day.timers; cir.sync(day); } }
    }
    return day;
  });
  return { plan: { name: str(p.n, 60).trim() || 'Shared plan', note: str(p.t, 3000).replace(/\s+$/, ''), ...(p.h === 1 ? { home: true } : {}), ...(p.o === 1 && days.length === 1 ? { single: true } : {}), days }, dropped };
}
