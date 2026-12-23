// GymPal's own line drawings for moves that Workout Guide doesn't draw (Dec 13, 2026).
// Run by tools/own_drawings.py:  node tools/drawings/poses.mjs <out folder>
// Writes <id>_<frame>.svg and a .png of each (rendered with Playwright's Chromium).
import fs from 'fs';
import path_ from 'path';
import { createRequire } from 'module';
import { P, go, group, svg, torso, line, path, ik, angle, dist, legJ, armJ, frontTorso2, smooth, rrect, ellipse, chain, L, T } from './fig.mjs';
const out = {};
const FL = 330; // floor
const mat = (x1, x2, y = FL) => group([rrect(x1, y, x2 - x1, 9, 4)]);
const body = t => group([...t.shapes, ...t.neck, t.headEl], t.belt);

// ---------- Relaxation: lying on back, legs straight, arms a little away ----------
{
  const hip = P(330, FL - 31);
  const t = torso(hip, 180, 182, { front: 1 });
  const kneeN = go(hip, L.thigh, 1), ankN = go(kneeN, L.shin, 5);
  const legN = legJ(hip, kneeN, ankN, -62, { back: 1 });
  const hipF = P(hip.x + 4, hip.y - 4), kneeF = go(hipF, L.thigh, -1), ankF = go(kneeF, L.shin, 3);
  const legF = legJ(hipF, kneeF, ankF, -78, { back: 1 });
  const el = go(t.sh, 88, 6), wr = go(el, 80, 3);
  const armN = armJ(t.sh, el, P(wr.x, FL - 9), 0);
  out.Relaxation_Breathing = [svg(mat(40, 600) + group(legF.shapes) + body(t) + group(legN.shapes, legN.hem) + group(armN.shapes), 640, 400)];
}
// ---------- Belly breathing: knees bent, feet flat, hand on belly + hand on chest ----------
{
  const hip = P(330, FL - 31);
  const t = torso(hip, 180, 182, { front: 1 });
  const ank = P(445, FL - 13), knee = ik(hip, ank, L.thigh, L.shin, -1);
  const legN = legJ(hip, knee, ank, 0, { back: 1 });
  const hipF = P(hip.x + 6, hip.y - 3), ankF = P(452, FL - 15), kneeF = ik(hipF, ankF, L.thigh, L.shin, -1);
  const legF = legJ(hipF, kneeF, ankF, -2, { back: 1 });
  // near hand on the belly: elbow on the floor beside the waist, forearm up, hand on top of the belly
  const el = P(hip.x - 74, FL - 13), wr = P(hip.x - 60, hip.y - 26);
  const armN = armJ(t.sh, el, wr, -20, { hand: 16 });
  // far hand on the chest: the far arm is behind the body, only the hand shows on top of the chest
  const elF = P(t.sh.x + 64, FL - 22), wrF = P(t.sh.x + 46, hip.y - 40);
  const armF = armJ(go(t.sh, 6, -90), elF, wrF, -150, { hand: 16 });
  const farHand = group(armF.shapes);
  out.Belly_Breathing = [svg(mat(40, 600) + group(legF.shapes) + farHand + body(t) + group(legN.shapes, legN.hem) + group(armN.shapes), 640, 400)];
}
// ---------- Half-kneeling ankle rock (start, knee forward) ----------
function ankleRock(fwd) {
  const F = 470, ank = P(380, F - 13), kneeB = P(250, F - 17);
  const kneeF = fwd ? go(ank, L.shin, -64) : go(ank, L.shin, -90);
  const hip = ik(kneeB, kneeF, L.thigh, L.thigh, -1); // hip sits between both knees (thigh lengths)
  const t = torso(hip, fwd ? -84 : -88, -86, { front: 1 });
  const legN = legJ(hip, kneeF, ank, 0, { back: -1 });
  const ankB = go(kneeB, L.shin, 178);
  const legB = legJ(hip, kneeB, ankB, 160, { back: 1 });
  // hands rest on the front knee
  const hand = P(kneeF.x - 6, kneeF.y - 22), wrist = go(hand, -20, 15);
  const el = ik(t.sh, wrist, L.uarm, L.farm, 1);
  const armN = armJ(t.sh, el, wrist, 15);
  const pad = group([rrect(kneeB.x - 40, F - 6, 80, 12, 5)]);
  const floor = line([P(60, F + 6), P(560, F + 6)], 3);
  return svg(floor + pad + group(legB.shapes, legB.hem) + body(t) + group(legN.shapes, legN.hem) + group(armN.shapes), 640, 500);
}
out.Half_Kneeling_Ankle_Rock = [ankleRock(false), ankleRock(true)];


// ---------- Half-kneeling band pull-down (arms up, elbows down) ----------
function pulldown(down) {
  const F = 470, kneeB = P(250, F - 17), hip = P(258, F - 17 - L.thigh);
  const ank = P(398, F - 13), kneeF = ik(hip, ank, L.thigh, L.shin, -1);
  const t = torso(hip, -90, -88, { front: 1 });
  const legN = legJ(hip, kneeF, ank, 0, { back: -1 });
  const legB = legJ(hip, kneeB, go(kneeB, L.shin, 178), 170, { back: 1 });
  const anchor = P(560, 34);
  let el, wr;
  if (!down) { const a = angle(t.sh, anchor); el = go(t.sh, L.uarm, a + 4); wr = go(el, L.farm, a); }
  else { el = P(t.sh.x - 4, t.sh.y + 86); wr = P(t.sh.x + 34, t.sh.y + 18); }
  const hand = go(wr, 16, angle(wr, anchor));
  const armN = armJ(t.sh, el, wr, angle(wr, anchor), { hand: 18 });
  const armF = armJ(go(t.sh, 6, -90), go(el, 6, -90), go(wr, 6, -90), angle(wr, anchor), { hand: 18 });
  const door = group([rrect(552, 20, 16, F - 14, 2)]) + group([rrect(546, 28, 16, 14, 3)]);
  const band = line([P(552, 36), go(hand, 4, 0)], 3.2) + line([P(552, 38), go(hand, 4, 90)], 3.2);
  const floor = line([P(60, F + 6), P(600, F + 6)], 3);
  return svg(floor + door + group(legB.shapes, legB.hem) + group(armF.shapes) + band + body(t) + group(legN.shapes, legN.hem) + group(armN.shapes), 640, 500);
}
out.Half_Kneeling_Band_Pulldown = [pulldown(false), pulldown(true)];

// ---------- 90/90 hip switch (seen from above; knees to one side, then the other) ----------
function hip9090() {
  const c = P(300, 196);
  const hipF = P(c.x - 24, c.y), hipB = P(c.x + 24, c.y);
  // front leg (figure's right, screen left; the figure faces down the page): thigh straight ahead, shin across the front
  const kF = P(hipF.x - 4, hipF.y + 122), aF = P(kF.x + 114, kF.y + 6);
  const legF = legJ(hipF, kF, aF, 4, { calf: 0.5, hemAt: 0.4 });
  // back leg (figure's left): thigh out to the side, shin pointing back
  const kB = P(hipB.x + 122, hipB.y + 4), aB = P(kB.x + 6, kB.y - 112);
  const legB = legJ(hipB, kB, aB, -94, { calf: 0.5, hemAt: 0.4 });
  const pelvis = group([...chain([P(c.x - 26, c.y), P(c.x + 26, c.y)], [30, 30])]);
  // from above: shoulders, upper back and head; arms reach back to the floor
  const shL = P(c.x - 56, c.y - 18), shR = P(c.x + 56, c.y - 18);
  const armL = armJ(shL, P(shL.x - 22, shL.y - 40), P(shL.x - 50, shL.y - 76), -125, { hand: 20 });
  const armR = armJ(shR, P(shR.x + 22, shR.y - 40), P(shR.x + 50, shR.y - 76), -55, { hand: 20 });
  const chest = group([smooth([P(c.x - 64, c.y - 22), P(c.x, c.y - 44), P(c.x + 64, c.y - 22), P(c.x + 44, c.y + 4), P(c.x, c.y + 14), P(c.x - 44, c.y + 4)])]);
  const head = group([ellipse(P(c.x, c.y - 8), 26, 26, 0)]);
  const mat = group([rrect(40, 10, 520, 400, 10)]);
  return mat + group(armL.shapes) + group(armR.shapes) + group(legB.shapes, legB.hem) + group(legF.shapes, legF.hem) + pelvis + chest + head;
}
{
  const g = hip9090();
  out.Hip_90_90_Switch = [svg(g, 600, 430), svg(`<g transform="translate(600,0) scale(-1,1)">${g}</g>`, 600, 430)];
}

// ---------- Reclined butterfly (seen from above; pillows under the knees) ----------
{
  const c = P(300, 220);
  const t = frontTorso2(c, 180);
  const knee = s => P(c.x + 84, c.y + s * 112), ank = s => P(c.x + 150, c.y + s * 16);
  const legs = [-1, 1].map(s => legJ(s < 0 ? t.hipR : t.hipL, knee(s), ank(s), -s * 8 + 0, { calf: 0.3, hemAt: 0.45 }));
  // the hip joints: frontTorso's hipL/hipR sit either side of the spine
  const pillows = [-1, 1].map(s => group([rrect(c.x + 40, c.y + s * 112 - 34, 96, 68, 22)])).join('');
  const arms = [-1, 1].map(s => { const sh = s < 0 ? t.shR : t.shL; const el = P(sh.x + 80, sh.y + s * 34); const wr = P(el.x + 76, el.y + s * 10); return group(armJ(sh, el, wr, 0).shapes); }).join('');
  const mat = group([rrect(40, c.y - 150, 560, 300, 10)]);
  out.Reclined_Butterfly = [svg(mat + pillows + legs.map(l => group(l.shapes)).join('') + arms + group([...t.shapes, ...t.neck, t.headEl], t.belt), 640, 440)];
}

// ---------- Thread the needle (side view from the left: right arm slides under the body toward us) ----------
{
  const F = 330; // floor under the body; nearer things sit lower on the page
  const knee = P(200, F - 16), hip = P(196, F - 16 - L.thigh);
  const legN = legJ(hip, knee, P(84, F - 12), 180, { back: -1 });
  const legF = legJ(P(hip.x + 6, hip.y - 4), P(knee.x + 8, knee.y - 6), P(92, F - 18), 180, { back: -1 });
  const t = torso(hip, 38, 8, { front: 1 });
  const head = ellipse(P(t.sh.x + 56, F - 30), 31, 25, -4);
  const neck = chain([go(t.sh, -4, 20), P(t.sh.x + 34, F - 32)], [13, 12]);
  // right (far) arm: from under the chest it slides toward us, along the floor, palm up
  const threaded = armJ(P(t.sh.x - 6, t.sh.y + 10), P(t.sh.x - 40, F + 26), P(t.sh.x - 84, F + 52), 200, { hand: 26 });
  // left (near) arm: hand on the floor beside the head, elbow bent up
  const support = armJ(go(t.sh, 8, -90), P(t.sh.x + 50, t.sh.y - 46), P(t.sh.x + 108, F + 2), 10, { hand: 24 });
  const mat = group([`M40,${F - 40} L600,${F - 40} L620,${F + 66} L20,${F + 66} Z`]);
  out.Thread_The_Needle = [svg(mat + group(legF.shapes) + group([...t.shapes, ...neck, head], t.belt) + group(legN.shapes, legN.hem) + group(threaded.shapes) + group(support.shapes), 640, 420)];
}

// ---------- Supported bridge: hips resting on a firm pillow ----------
{
  const PH = 44; // pillow height
  const pil = group([rrect(262, FL - PH, 130, PH, 14)]);
  const hip = P(334, FL - PH - 30);
  const shP = P(hip.x - 146, FL - 30);
  const t = torso(hip, angle(hip, shP), 184, { front: 1 });
  const ank = P(476, FL - 13), knee = ik(hip, ank, L.thigh, L.shin, -1);
  const legN = legJ(hip, knee, ank, 0, { back: 1 });
  const hipF = P(hip.x + 6, hip.y - 3), ankF = P(483, FL - 15), kneeF = ik(hipF, ankF, L.thigh, L.shin, -1);
  const legF = legJ(hipF, kneeF, ankF, -2, { back: 1 });
  const el = go(t.sh, 86, 8), wr = P(el.x + 70, FL - 10);
  const armN = armJ(t.sh, el, wr, 0);
  out.Supported_Bridge = [svg(mat(40, 600) + group(legF.shapes) + body(t) + pil + group(legN.shapes, legN.hem) + group(armN.shapes), 640, 400)];
}

// ---------- Single-leg calf raise on a step (heel low, then high) ----------
function calfStep(up) {
  const S = 600, E = 250, LOW = 670; // step top, step edge, lower floor
  const ball = P(E + 12, S - 8);
  const fa = up ? 58 : -22; // foot angle heel->toe: up = on the ball of the foot (heel high)
  const ank = go(ball, -L.foot * 0.62, fa);
  const knee = go(ank, L.shin, -91), hip = go(knee, L.thigh, -90);
  const t = torso(hip, -90, -90, { front: 1 });
  const toeEnd = go(ank, L.foot, fa), heel = go(ank, L.heel, fa + 180);
  const legN = legJ(hip, knee, ank, fa, { back: -1, toeA: 0 });
  // other leg bent, foot behind the standing ankle
  const kF = go(hip, L.thigh, 96), aF = go(kF, L.shin, 160);
  const legF = legJ(P(hip.x - 4, hip.y - 2), kF, aF, 150, { back: -1 });
  // near arm holds a dumbbell by the side; far arm rests on the rail
  const el = go(t.sh, L.uarm + 6, 93), wr = go(el, L.farm + 26, 90);
  const armN = armJ(t.sh, el, wr, 90, { hand: 18 });
  const db = group([rrect(wr.x - 34, wr.y + 6, 68, 10, 5), rrect(wr.x - 42, wr.y - 8, 16, 38, 5), rrect(wr.x + 26, wr.y - 8, 16, 38, 5)]);
  const railY = hip.y - 20, railHand = P(t.sh.x + 108, railY - 4);
  const elF = ik(go(t.sh, 6, -90), railHand, L.uarm, L.farm, 1);
  const armF = armJ(go(t.sh, 6, -90), elF, railHand, 0, { hand: 18 });
  const rail = group([rrect(railHand.x - 20, railY - 6, 470 - railHand.x, 12, 6)]) + group([rrect(430, railY, 12, S - railY, 3)]);
  const stair = group([`M${E},${S} L490,${S} L490,${LOW + 40} L${E},${LOW + 40} Z`]) + line([P(110, LOW), P(E, LOW)], 3);
  return svg(stair + group(legF.shapes) + group(armF.shapes) + rail + body(t) + group(legN.shapes, legN.hem) + db + group(armN.shapes), 640, 730);
}
out.Single_Leg_Calf_Raise_Step = [calfStep(false), calfStep(true)];

// ---------- Dumbbell moves for circuits, and two warm-ups (Dec 23, 2026). Side view, facing right. ----------
const F2 = 640; // floor
const floorLine = (x1, x2) => line([P(x1, F2), P(x2, F2)], 3);
// a dumbbell seen from the side, held at point c, handle along angle a
function dumbbell(c, a = 0) {
  const s = `<g transform="translate(${c.x.toFixed(1)},${c.y.toFixed(1)}) rotate(${a})">`;
  return s + group([rrect(-34, -5, 68, 10, 4)]) + group([rrect(-46, -18, 18, 36, 5), rrect(28, -18, 18, 36, 5)]) + '</g>';
}
// two-segment arm to a hand point; bend picks the side the elbow goes to
const reach = (sh, wr, bend, ha, o) => armJ(sh, ik(sh, wr, L.uarm, L.farm, bend), wr, ha, o);
const HAND = { hand: 10 };
const far = p => P(p.x + 7, p.y - 5);
// legs by ankle, shin angle and thigh angle (from the ankle up); returns the hip
function stance(ank, shin, thigh) { const knee = go(ank, L.shin, shin); return { ank, knee, hip: go(knee, L.thigh, thigh) }; }
const STAND = () => stance(P(300, F2 - 13), -89, -91);
const DIP = () => stance(P(300, F2 - 13), -68, -122);
const SQUAT = () => stance(P(300, F2 - 13), -56, 176);
// a whole figure. s: stance, ta: torso angle, wr: near hand, wr2: far hand; front: things drawn over the figure
function person(s, ta, { wr, wr2, bend = 1, bend2 = bend, ha, db, db2, s2, headA = -88, foot = 0, foot2 = 0 }) {
  const t = torso(s.hip, ta, headA, { front: 1 });
  const legN = legJ(s.hip, s.knee, s.ank, foot, { back: -1 });
  const f = s2 || { hip: far(s.hip), knee: far(s.knee), ank: far(s.ank) };
  const legF = legJ(f.hip, f.knee, f.ank, foot2, { back: -1 });
  const near = wr ? reach(t.sh, wr, bend, ha, HAND) : null, farA = wr2 ? reach(far(t.sh), wr2, bend2, ha, HAND) : null;
  return group(legF.shapes) + (farA ? (db2 === undefined ? '' : dumbbell(wr2, db2)) + group(farA.shapes) : '')
    + body(t) + group(legN.shapes, legN.hem) + (near ? (db === undefined ? '' : dumbbell(wr, db)) + group(near.shapes) : '');
}
const shOf = (s, ta) => go(s.hip, L.torso, ta);
// dumbbells on the shoulders / overhead, in any stance
const racked = (s, ta) => { const sh = shOf(s, ta), w = P(sh.x + 40, sh.y - 4); return person(s, ta, { wr: w, wr2: far(w), bend: 1, ha: -90, db: 0, db2: 0 }); };
const overhead = (s, ta, o = {}) => { const sh = shOf(s, ta), w = P(sh.x - 4, sh.y - 167); return person(s, ta, { wr: w, wr2: P(w.x + 16, w.y - 6), bend: 1, ha: -90, db: 0, db2: 0, headA: -76, ...o }); };
const sheet = inner => svg(floorLine(120, 520) + inner, 640, 680);

const topPose = () => sheet(overhead(STAND(), -89));
const lowSquat = () => sheet(racked(SQUAT(), -72));
out.Dumbbell_Thruster = [lowSquat(), topPose()];
out.Dumbbell_Push_Press = [sheet(racked(DIP(), -88)), topPose()];
out.Dumbbell_Front_Squat = [sheet(racked(STAND(), -89)), lowSquat()];

// deadlift: dumbbells beside the shins, hips back, flat back; then standing tall
{
  const s = stance(P(300, F2 - 13), -78, -146), ta = -34, sh = shOf(s, ta), w = P(sh.x - 24, sh.y + 166);
  const u = STAND(), shU = shOf(u, -89), wU = P(shU.x + 2, shU.y + 168);
  out.Dumbbell_Deadlift = [sheet(person(s, ta, { wr: w, wr2: far(w), ha: 90, db: 0, db2: 0, headA: -40 })),
    sheet(person(u, -89, { wr: wU, wr2: far(wU), ha: 90, db: 0, db2: 0 }))];
}
// one-arm snatch: one dumbbell on the floor between the feet; then that arm straight overhead
{
  const s = stance(P(300, F2 - 13), -64, -170), ta = -24, sh = shOf(s, ta), w = P(sh.x - 20, F2 - 30);
  const free = P(sh.x + 70, sh.y + 120);
  const u = STAND(), shU = shOf(u, -89), wU = P(shU.x - 4, shU.y - 167), fr = P(shU.x + 52, shU.y + 150);
  out.Dumbbell_Snatch = [sheet(person(s, ta, { wr: w, wr2: free, bend: 1, ha: 90, db: 0, headA: -34 })),
    sheet(person(u, -89, { wr: wU, wr2: fr, bend: 1, bend2: 1, db: 0, headA: -76 }))];
}
// overhead march: one knee up, then the other
{
  const u = STAND(), up = { hip: u.hip, knee: go(u.hip, L.thigh, -4) }; up.ank = go(up.knee, L.shin, 94);
  const upF = { hip: far(u.hip), knee: far(up.knee), ank: far(up.ank) };
  out.Overhead_March = [sheet(overhead(u, -89, { s2: upF, foot2: 8 })), sheet(overhead(up, -89, { s2: { hip: far(u.hip), knee: far(u.knee), ank: far(u.ank) }, foot: 8 }))];
}
// hands on the dumbbells: push-up (arms straight, then chest low) and the floor part of the devil press
function plank(shY, headA) {
  const w = P(470, F2 - 26), ank = P(104, F2 - 40), sh = P(w.x + (shY > 100 ? 0 : 8), F2 - shY);
  const a = angle(ank, sh), d = dist(ank, sh), k = (L.shin + L.thigh + L.torso) / d;   // the body is one straight line from ankle to shoulder
  const a0 = P(sh.x - (sh.x - ank.x) * k, sh.y - (sh.y - ank.y) * k);
  const knee = go(a0, L.shin, a), hip = go(knee, L.thigh, a), t = torso(hip, a, headA, { front: 1 });
  const legN = legJ(hip, knee, a0, 74, { back: -1, foot: 36 }), legF = legJ(far(hip), far(knee), far(a0), 74, { back: -1, foot: 36 });
  const elbow = ik(sh, w, L.uarm, L.farm, 1);
  const near = armJ(sh, elbow, w, 90, HAND), fa = armJ(far(sh), far(elbow), far(w), 90, HAND);
  return svg(line([P(40, F2), P(620, F2)], 3) + group(legF.shapes) + dumbbell(far(w)) + group(fa.shapes) + body(t) + group(legN.shapes, legN.hem) + dumbbell(w) + group(near.shapes), 660, 680);
}
out.Push_Up_On_Dumbbells = [plank(192, -8), plank(82, -14)];
out.Devil_Press = [plank(52, -20), topPose()];

// squat to stand: deep squat holding the toes, chest up; then hips up, legs long, still holding the toes
{
  const s = stance(P(300, F2 - 13), -52, 163), toe = P(338, F2 - 22);
  const u = stance(P(300, F2 - 13), -96, -101);
  out.Squat_To_Stand = [sheet(person(s, -46, { wr: toe, wr2: far(toe), bend: -1, ha: 80, headA: -66 })),
    sheet(person(u, 38, { wr: toe, wr2: far(toe), bend: -1, ha: 80, headA: 34 }))];
}
// wall angel, seen from the front: back and arms on the wall, elbows bent, then arms slid up
function wallAngel(up) {
  const c = P(320, 400), t = frontTorso2(c, -90);
  const legs = [-1, 1].map(k => { const hip = k < 0 ? t.hipL : t.hipR, knee = P(hip.x + k * 6, hip.y + L.thigh), ank = P(knee.x + k * 2, knee.y + L.shin);
    return group([...legJ(hip, knee, ank, 90, { calf: 0.3, noFoot: true }).shapes, ellipse(P(ank.x + k * 4, ank.y + 12), 15, 11)], line([P(hip.x + (k < 0 ? -24 : 5), hip.y + 58), P(hip.x + (k < 0 ? -5 : 24), hip.y + 58)], 3.2)); }).join('');
  const arms = [-1, 1].map(k => { const sh = k < 0 ? t.shL : t.shR;
    const el = up ? go(sh, L.uarm, -90 + k * 38) : go(sh, L.uarm, k < 0 ? 172 : 8), wr = up ? go(el, L.farm, -90 + k * 8) : go(el, L.farm, -90 + k * 4);
    return group(armJ(sh, el, wr, angle(el, wr)).shapes); }).join('');
  const fl = 664, bricks = [];
  for (let y = 70, r = 0; y < fl - 20; y += 66, r++) for (let x = 60 + (r % 2 ? 66 : 0); x < 580; x += 132) bricks.push(line([P(x, y), P(x + 34, y)], 1.6));
  return svg(group([rrect(30, 20, 580, fl - 20, 4)]) + bricks.join('') + line([P(10, fl), P(630, fl)], 3.5) + legs + arms + group([...t.shapes, ...t.neck, t.headEl], t.belt), 640, 690);
}
out.Wall_Angel = [wallAngel(false), wallAngel(true)];

const dir = process.argv[2] || '.';
fs.mkdirSync(dir, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(), page = await browser.newPage();
for (const [id, list] of Object.entries(out)) for (const [i, s] of list.entries()) {
  const f = path_.join(dir, `${id}_${i}.svg`);
  fs.writeFileSync(f, s);
  const [, w, h] = s.match(/width="(\d+)" height="(\d+)"/);
  await page.setViewportSize({ width: +w, height: +h });
  await page.setContent(`<html><body style="margin:0">${s}</body></html>`);
  await page.screenshot({ path: f.replace(/\.svg$/, '.png') });
}
await browser.close();
console.log(Object.keys(out).join(' '));
