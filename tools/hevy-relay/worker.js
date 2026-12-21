// GymPal Hevy relay: a tiny Cloudflare Worker (free plan) that reads ONE shared Hevy routine and hands GymPal only what it needs.
// Why it exists: a Hevy routine link (hevy.com/routine/<id>) has no exercises in the page; the page asks Hevy's server for them,
// and Hevy's server only answers the hevy.com website. A phone running GymPal is refused, so this relay asks on its behalf.
// What it does NOT do: no accounts, no logging, no storage, no cookies. It only answers GymPal's own address.
// Note: it uses the key Hevy's own website uses. That is not an official Hevy API, so Hevy can change or block it at any time.
// Set-up steps for Omid: tools/hevy-relay/README.md

const ALLOW = ['https://omidabr.github.io'];   // GymPal's address; localhost is allowed too, for testing on a computer
const HEVY = 'https://api.hevyapp.com/routine_with_short_id/';

export default {
  async fetch(req) {
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOW.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    const cors = ok ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    const m = new URL(req.url).pathname.match(/^\/routine\/([A-Za-z0-9]{4,32})$/);
    if (req.method !== 'GET' || !m) return json({ error: 'not-found' }, 404, cors);
    if (!ok) return json({ error: 'origin' }, 403, cors);
    let r;
    try {
      r = await fetch(HEVY + m[1], { headers: { 'x-api-key': 'shelobs_hevy_web', 'hevy-platform': 'web', accept: 'application/json' }, cf: { cacheTtl: 300, cacheEverything: true } });
    } catch (e) { return json({ error: 'hevy-down' }, 502, cors); }
    if (r.status === 404) return json({ error: 'no-routine' }, 404, cors);
    if (!r.ok) return json({ error: 'hevy', status: r.status }, 502, cors);
    let body;
    try { body = await r.json(); } catch (e) { return json({ error: 'hevy-changed' }, 502, cors); }
    const x = body && body.routine;
    if (!x || !Array.isArray(x.exercises)) return json({ error: 'hevy-changed' }, 502, cors);
    return json(slim(x), 200, { ...cors, 'Cache-Control': 'public, max-age=300' });
  },
};

// only the plan itself: no user name, no pictures, no ids of people
function slim(x) {
  const num = v => (typeof v === 'number' && isFinite(v) ? v : null);
  return {
    v: 1,
    title: String(x.title || '').trim().slice(0, 80),
    notes: String(x.notes || '').trim().slice(0, 2000),
    ex: x.exercises.slice(0, 60).map(e => ({
      name: String(e.title || '').trim().slice(0, 80),
      type: String(e.exercise_type || ''),
      eq: String(e.equipment_category || ''),
      group: String(e.muscle_group || ''),
      rest: num(e.rest_seconds),
      ss: e.superset_id == null ? null : e.superset_id,
      note: String(e.notes || '').trim().slice(0, 300),
      sets: (Array.isArray(e.sets) ? e.sets : []).slice(0, 30).map(s => ({
        k: String(s.indicator || 'normal'), kg: num(s.weight_kg), reps: num(s.reps),
        lo: s.rep_range ? num(s.rep_range.start) : null, hi: s.rep_range ? num(s.rep_range.end) : null,
        sec: num(s.duration_seconds), m: num(s.distance_meters),
      })),
    })),
  };
}

const json = (o, status, headers) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', ...headers } });
