// Outlined figure drawings for GymPal (black lines on white), used by poses.mjs. Units: px, y down.
// Angles in degrees: 0 = right, 90 = down, -90 = up.
export const T = 4.5; // outline width
const rad = d => d * Math.PI / 180;
export const P = (x, y) => ({ x, y });
export const go = (p, len, ang) => P(p.x + len * Math.cos(rad(ang)), p.y + len * Math.sin(rad(ang)));
const lerp = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
const ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
export const L = { neck: 24, torso: 150, uarm: 90, farm: 80, thigh: 124, shin: 116, foot: 44, heel: 10 };
const f = v => v.toFixed(1);

function circle(c, r) { return `M${f(c.x - r)},${f(c.y)} a${f(r)},${f(r)} 0 1 0 ${f(2 * r)},0 a${f(r)},${f(r)} 0 1 0 ${f(-2 * r)},0 Z`; }
function capsule(a, ra, b, rb) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001;
  const ux = dx / d, uy = dy / d, s = (ra - rb) / d, c = Math.sqrt(Math.max(0, 1 - s * s));
  const nx = -uy, ny = ux;
  const n1 = { x: ux * s + nx * c, y: uy * s + ny * c }, n2 = { x: ux * s - nx * c, y: uy * s - ny * c };
  const A1 = P(a.x + n1.x * ra, a.y + n1.y * ra), B1 = P(b.x + n1.x * rb, b.y + n1.y * rb);
  const B2 = P(b.x + n2.x * rb, b.y + n2.y * rb), A2 = P(a.x + n2.x * ra, a.y + n2.y * ra);
  return `M${f(A1.x)},${f(A1.y)} L${f(B1.x)},${f(B1.y)} L${f(B2.x)},${f(B2.y)} L${f(A2.x)},${f(A2.y)} Z ` + circle(a, ra) + ' ' + circle(b, rb);
}
export function chain(pts, rs) { const o = []; for (let i = 0; i < pts.length - 1; i++) o.push(capsule(pts[i], rs[i], pts[i + 1], rs[i + 1])); return o; }
export function ellipse(c, rx, ry, rot = 0) { return `<ellipse cx="${f(c.x)}" cy="${f(c.y)}" rx="${rx}" ry="${ry}" transform="rotate(${f(rot)} ${f(c.x)} ${f(c.y)})"/>`; }
export function group(shapes, details = '') {
  const el = s => s.startsWith('<') ? s : `<path d="${s}"/>`;
  const body = shapes.map(el).join('');
  return `<g fill="#000" stroke="#000" stroke-width="${2 * T}" stroke-linejoin="round">${body}</g><g fill="#fff">${body}</g>${details}`;
}
export const line = (pts, w = 3, extra = '') => `<polyline points="${pts.map(p => f(p.x) + ',' + f(p.y)).join(' ')}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const path = (d, w = 3, fill = 'none') => `<path d="${d}" fill="${fill}" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// short line across a limb at point t between a and b, half-length r
export function across(a, b, t, r, w = 3) { const p = lerp(a, b, t), an = ang(a, b) + 90; return line([go(p, r, an), go(p, -r, an)], w); }

// ----- body parts -----
// leg: thigh angle, shin angle, foot angle (absolute). side: which side the calf bulges (+1 = clockwise from shin direction)
export function leg(hip, ta, sa, fa, o = {}) {
  const knee = go(hip, o.thigh ?? L.thigh, ta), ankle = go(knee, o.shin ?? L.shin, sa);
  const back = o.back ?? 1; // +1: calf on the clockwise side of the shin direction
  const thighMid = go(lerp(hip, knee, 0.4), 2, ta - 90 * back);
  const calf = go(lerp(knee, ankle, 0.3), 5, sa + 90 * back);
  const toe = go(ankle, L.foot, fa), heel = go(ankle, L.heel, fa + 180), ball = go(ankle, L.foot * 0.62, fa);
  const shapes = [...chain([hip, thighMid, knee], [25, 23, 15]), ...chain([knee, calf, ankle], [15, 16, 9]), ...chain([heel, ball, toe], [9, 8, 6])];
  const hem = across(hip, knee, 0.46, 24, 3.2);
  return { hip, knee, ankle, toe, heel, shapes, hem };
}
export function arm(sh, ua, fa, ha, o = {}) {
  const elbow = go(sh, L.uarm, ua), wrist = go(elbow, L.farm, fa), hand = go(wrist, o.hand ?? 22, ha ?? fa);
  const fore = go(lerp(elbow, wrist, 0.3), 1, fa);
  const shapes = [...chain([sh, elbow], [17, 11]), ...chain([elbow, fore, wrist], [11, 11, 7.5]), ...chain([wrist, hand], [8, 7.5])];
  return { sh, elbow, wrist, hand, shapes };
}
// torso: hip -> shoulder along a; front = +1 when the chest faces the clockwise side of a (e.g. a=-90 standing, facing right => front side is +1)
export function torso(hip, a, headAng = a, o = {}) {
  const fr = o.front ?? 1;
  const glute = go(hip, 7, a - 90 * fr), waist = go(go(hip, 58, a), 1, a + 90 * fr), chest = go(go(hip, 106, a), 7, a + 90 * fr), sh = go(hip, L.torso, a);
  const neckTop = go(sh, L.neck, headAng), head = go(neckTop, 24, headAng + (o.headTilt ?? 0));
  const shapes = [...chain([glute, waist, chest, sh], [30, 26, 32, 24])];
  const neck = chain([go(sh, -6, headAng), neckTop], [12, 11]);
  const headEl = ellipse(go(head, 4, headAng + 90 * fr), 24, 30, headAng + 90);
  const belt = across(hip, sh, 0.16, 30, 3.2);
  return { hip, waist, chest, sh, neckTop, head, shapes, neck, headEl, belt };
}
export function svg(inner, w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#fff"/>${inner}</svg>`;
}

// two-bone IK: joint between a and b with lengths l1, l2; bend = +1/-1 picks the side
export function ik(a, b, l1, l2, bend = 1) {
  let d = Math.hypot(b.x - a.x, b.y - a.y); d = Math.min(d, l1 + l2 - 0.01);
  const base = Math.atan2(b.y - a.y, b.x - a.x);
  const c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), t = Math.acos(Math.max(-1, Math.min(1, c)));
  return P(a.x + l1 * Math.cos(base + bend * t), a.y + l1 * Math.sin(base + bend * t));
}
export const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
// leg by joints (hip, knee, ankle) and foot angle
export function legJ(hip, knee, ankle, fa, o = {}) {
  const back = o.back ?? 1, ta = angle(hip, knee), sa = angle(knee, ankle);
  const lp = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const thighMid = go(lp(hip, knee, 0.4), 2 * (o.calf ?? 1), ta - 90 * back);
  const calf = go(lp(knee, ankle, 0.3), 5 * (o.calf ?? 1), sa + 90 * back);
  const fl = o.foot ?? L.foot;
  const toe = go(ankle, fl, fa), heel = go(ankle, L.heel, fa + 180), ball = go(ankle, fl * 0.62, fa);
  const shapes = [...chain([hip, thighMid, knee], [o.rh ?? 25, 23, 15]), ...chain([knee, calf, ankle], [15, 16, 9])];
  const toe2 = o.toeA === undefined ? toe : go(ball, fl * 0.38, o.toeA);
  if (!o.noFoot) shapes.push(...chain([heel, ball, toe2], [9, 8, 6]));
  const hem = across(hip, knee, o.hemAt ?? 0.46, 24, 3.2);
  return { hip, knee, ankle, toe: toe2, heel, shapes, hem };
}
export function armJ(sh, elbow, wrist, ha, o = {}) {
  const lp = (a, b, t) => P(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const fa = angle(elbow, wrist), hand = go(wrist, o.hand ?? 22, ha ?? fa);
  const shapes = [...chain([sh, elbow], [o.rs ?? 17, 11]), ...chain([elbow, lp(elbow, wrist, 0.3), wrist], [11, 11, 7.5]), ...chain([wrist, hand], [8, 7.5])];
  return { sh, elbow, wrist, hand, shapes };
}
// shapes for a prop (e.g. pillow) as a rounded rect path
export function rrect(x, y, w, h, r) { return `M${x + r},${y} h${w - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${h - 2 * r} a${r},${r} 0 0 1 ${-r},${r} h${-(w - 2 * r)} a${r},${r} 0 0 1 ${-r},${-r} v${-(h - 2 * r)} a${r},${r} 0 0 1 ${r},${-r} Z`; }

// smooth closed shape through points (Catmull-Rom -> cubic Bezier)
export function smooth(pts, closed = true) {
  const n = pts.length, g = i => pts[(i + n) % n];
  let d = `M${f(pts[0].x)},${f(pts[0].y)}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = closed ? g(i - 1) : pts[Math.max(0, i - 1)], p1 = g(i), p2 = g(i + 1), p3 = closed ? g(i + 2) : pts[Math.min(n - 1, i + 2)];
    const c1 = P(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6), c2 = P(p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6);
    d += ` C${f(c1.x)},${f(c1.y)} ${f(c2.x)},${f(c2.y)} ${f(p2.x)},${f(p2.y)}`;
  }
  return d + (closed ? ' Z' : '');
}
// front torso as one smooth outline. c = pelvis centre, a = spine direction
export function frontTorso2(c, a = -90) {
  const right = a + 90, sp = (u, v) => go(go(c, u, a), v, right);
  const side = [[ -8, 44], [30, 42], [72, 34], [108, 44], [130, 50], [146, 54], [156, 30]];
  const pts = [...side.map(([u, v]) => sp(u, v)), sp(158, 0), ...side.slice().reverse().map(([u, v]) => sp(u, -v)), sp(-20, 0)];
  const shapes = [smooth(pts)];
  const neckBase = sp(150, 0), neckTop = sp(150 + L.neck, 0), head = sp(150 + L.neck + 26, 0);
  const neck = [capsule(neckBase, 14, neckTop, 13)];
  const headEl = ellipse(head, 25, 31, a + 90);
  const belt = line([sp(20, -41), sp(24, 0), sp(20, 41)], 3.2);
  return { c, hipL: sp(0, -24), hipR: sp(0, 24), shL: sp(138, -44), shR: sp(138, 44), shapes, neck, headEl, belt, sp };
}
