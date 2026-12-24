// The options that open when you hold a plan, a day of a plan, an exercise or a finished workout (DESIGN.md "Hold for options").
import { date } from '../persian.js';
import * as data from '../data.js';
import * as db from '../db.js';
import * as pd from '../plans-data.js';
import * as share from '../share.js';
import * as workout from '../screens/workout.js';
import { startDay } from './freestart.js';
import * as calendar from './calendar.js';
import * as picture from './picture.js';
import * as printplan from './printplan.js';
import * as undo from './undo.js';
import { askName } from './amount.js';
import { menu, shareOut, on } from './hold.js';
import * as cir from '../circuit.js';
import * as U from '../units.js';

const appUrl = () => location.origin + location.pathname;
const say = m => { if (m) undo.notice(m); };

on('plan', id => planMenu(id));
on('ex', id => exerciseMenu(id));
on('workout', id => workoutMenu(id));
on('day', id => dayMenu(id));

/* ---- a plan (orig = the plan as saved, with English day names for the calendar) ---- */
export async function planMenu(id) {
  const [d, chosen, { all }] = await Promise.all([data.load(), pd.myPlanId(), pd.loadAll()]);
  const orig = all.find(x => x.id === id); if (!orig) return;
  const p = data.trPlan(orig), mine = !orig.example, isMine = chosen === orig.id;
  if (pd.isSingle(orig) && !isMine) return singleMenu(orig, p, d);
  menu({ title: p.name, sub: mine ? '' : 'Example plan', actions: [
    { label: isMine ? 'Stop using as my usual plan' : 'Use as my usual plan', sub: isMine ? 'Home will not suggest a day' : 'Home suggests your next day from it',
      run: async () => { await db.setSetting('myPlan', isMine ? null : orig.id); undo.notice(isMine ? 'No plan chosen' : 'This is now your usual plan'); undo.refresh(); } },
    { label: 'Share', sub: 'Your friend gets their own copy',
      run: async () => say(await shareOut({ title: p.name, text: 'My plan in GymPal: ' + p.name, url: share.makeLink(p) })) },
    mine ? { label: 'Edit', run: () => { location.hash = '#/plan/' + encodeURIComponent(orig.id); } }
      : { label: 'Copy and edit', run: async () => { const c = await pd.copyOf(p); location.hash = '#/plan/' + c.id; } },
    { label: 'Make a copy', hidden: !mine, sub: 'Try changes without losing this one',
      run: async () => { const c = await pd.copyOf(orig); c.name = orig.name + ' (copy)'; await pd.save(c); undo.notice('Copy made'); undo.refresh(); } },
    { label: 'Move to My workouts', hidden: !mine || isMine || orig.days.length !== 1, sub: 'It has one day: list it as a single workout',
      run: async () => { orig.single = true; orig.days[0].name = orig.name; await pd.save(orig); undo.notice('Moved to My workouts'); undo.refresh(); } },
    { label: 'Add to calendar', run: () => calendar.openSheet(orig, d) },
    { label: 'Print or save as PDF', sub: 'A clean page, to take along or send to a trainer', run: () => printplan.print(p, d) },
    { label: 'Remove from my plans', hidden: mine || !orig.code, sub: 'Opening its link again brings it back. Your workouts stay in History',
      run: async () => { await pd.removeLinked(orig.id); undo.notice('Plan removed'); if (location.hash.startsWith('#/plans/')) location.hash = '#/plans'; else undo.refresh(); } },
    { label: 'Delete', hidden: !mine, sub: 'Asks first. Your workouts stay in History',
      run: async () => {
        if (!await undo.confirmDialog({ title: 'Delete this plan?', text: 'The whole plan, with all its days and exercises, will be deleted. Your finished workouts stay in History.', ok: 'Delete plan' })) return;
        await pd.remove(orig.id); undo.notice('Plan deleted');
        if (location.hash.startsWith('#/plans/')) location.hash = '#/plans'; else undo.refresh();
      } },
  ] });
}

/* ---- a single workout ---- */
function singleMenu(orig, p, d) {
  const mine = !orig.example, day = p.days[0], gone = () => { if (location.hash.startsWith('#/plans/')) location.hash = '#/plans'; else undo.refresh(); };
  menu({ title: p.name, sub: cir.countText(day), actions: [
    { label: 'Do it today', hidden: !day.items.length, sub: 'Your usual plan stays as it is', run: () => startDay(p, day) },
    { label: 'Add to a plan', hidden: !day.items.length, sub: 'As a new day. The plan gets its own copy', run: () => toPlan(p) },
    { label: 'Share', sub: 'Your friend gets their own copy',
      run: async () => say(await shareOut({ title: p.name, text: 'My workout in GymPal: ' + p.name, url: share.makeLink(p) })) },
    mine ? { label: 'Edit', run: () => { location.hash = '#/plan/' + encodeURIComponent(orig.id); } }
      : { label: 'Copy and edit', run: async () => { const c = await pd.copyOf(p); location.hash = '#/plan/' + c.id; } },
    { label: 'Make a copy', hidden: !mine, sub: 'Try changes without losing this one',
      run: async () => { await pd.createSingle(orig.name.slice(0, 53) + ' (copy)', orig.days[0], { note: orig.note || '', ...(orig.home ? { home: true } : {}) }); undo.notice('Copy made'); undo.refresh(); } },
    { label: 'Add to calendar', run: () => calendar.openSheet(orig, d) },
    { label: 'Print or save as PDF', sub: 'A clean page, to take along or send to a trainer', run: () => printplan.print(p, d) },
    { label: 'Remove from My workouts', hidden: mine, sub: 'Opening its link again brings it back. Your workouts stay in History',
      run: async () => { await pd.removeLinked(orig.id); undo.notice('Workout removed'); gone(); } },
    { label: 'Delete', hidden: !mine, sub: 'You can undo this. What you did stays in History',
      run: async () => { const snap = JSON.parse(JSON.stringify(orig)); await pd.remove(orig.id); gone(); undo.show('Workout deleted', () => pd.save(snap)); } },
  ] });
}
// a single workout becomes a new day of one of your plans, or the first day of a new one
async function toPlan(p) {
  const { mine } = await pd.loadAll();
  const home = p.home ? { home: true } : {};
  menu({ title: 'Add to a plan', sub: p.name, actions: [
    ...mine.map(plan => ({ label: plan.name, sub: plan.days.length + ' day' + (plan.days.length === 1 ? '' : 's') + ' now', run: async () => { pd.addDay(plan, p); await pd.save(plan); undo.notice('Added to ' + plan.name); undo.refresh(); } })),
    { label: 'Make a new plan with it', sub: 'You can rename it and add more later', run: async () => { const n = await pd.create(); Object.assign(n, home); n.days = []; pd.addDay(n, p); await pd.save(n); location.hash = '#/plan/' + n.id; } },
  ] });
}

/* ---- a day of a plan (Home and a plan's page); id = "<plan id>|<day index>" ---- */
export async function dayMenu(id) {
  const cut = id.lastIndexOf('|'), planId = id.slice(0, cut), di = +id.slice(cut + 1);
  const [{ all }, chosen] = await Promise.all([pd.loadAll(), pd.myPlanId(), data.load()]);
  const orig = all.find(x => x.id === planId); if (!orig || !orig.days[di]) return;
  const p = data.trPlan(orig), day = p.days[di], onPage = location.hash.startsWith('#/plans/' + encodeURIComponent(planId));
  const n = day.items.length;
  menu({ title: day.name, sub: p.name + ' · ' + cir.countText(day), actions: [
    // up next on Home follows the last day you finished, so a day started out of order moves it; an extra day never does
    { label: 'Do it today', hidden: !n, sub: planId !== chosen ? 'Your usual plan stays as it is' : day.extra ? 'Up next on Home stays the same' : 'Up next on Home goes on from this day',
      run: () => startDay(p, day) },
    { label: 'Copy to My workouts', hidden: !n, sub: 'To use it on its own',
      run: async () => { await pd.createSingle(day.title || pd.dayTitle(day.name), day, p.home ? { home: true } : {}); undo.notice('Copied to My workouts'); } },
    { label: 'See the exercises', hidden: onPage, run: () => { location.hash = '#/plans/' + encodeURIComponent(planId) + '/' + di; } },
    { label: 'Edit plan', hidden: !!orig.example, run: () => { location.hash = '#/plan/' + encodeURIComponent(planId); } },
  ] });
}

/* ---- an exercise ---- */
export async function exerciseMenu(id) {
  const [d, bm, active] = await Promise.all([data.load(), db.getSetting('bookmarks', []), workout.getActive()]);
  const x = d.byId.get(id); if (!x) return;
  const saved = new Set(bm || []);
  const inWorkout = active && active.items.some(i => i.exerciseId === id);
  menu({ title: x.name, sub: data.mainLine(x), actions: [
    { label: 'Add to a workout or plan', sub: 'Pick which one', run: () => pickDay(x) },
    { label: 'Add to my workout', hidden: !active || !!active.circuit, sub: inWorkout ? 'It is already in it: this adds it again' : 'At the end of the open workout',
      run: async () => { if (await workout.addToActive(x)) undo.notice('Added to your workout'); } },
    { label: saved.has(id) ? 'Remove from Saved' : 'Save', sub: saved.has(id) ? '' : 'Find it under Saved in Exercises',
      run: async () => { saved.has(id) ? saved.delete(id) : saved.add(id); await db.setSetting('bookmarks', [...saved]); undo.notice(saved.has(id) ? 'Saved' : 'Removed from Saved'); if (location.hash.startsWith('#/exercises')) undo.refresh(); } },
    { label: 'Share', sub: 'A link that opens it in GymPal',
      run: async () => say(await shareOut({ title: x.name, text: x.name + ' in GymPal', url: appUrl() + '#/ex/' + encodeURIComponent(id) })) },
    { label: 'Compare with another', sub: 'Two exercises side by side', run: () => pickCompare(d, x) },
    // an exercise you added yourself (the plus on Exercises): delete it; plans that use it skip it, History keeps its sets
    { label: 'Delete', hidden: !x.made, sub: 'Only exercises you added. Asks first',
      run: async () => {
        if (!await undo.confirmDialog({ title: 'Delete this exercise?', text: 'It goes from Exercises and from your plans. Workouts you already did keep it in History.', ok: 'Delete exercise' })) return;
        await db.setSetting('customExercises', ((await db.getSetting('customExercises', [])) || []).filter(c => c.id !== id)); data.reload();
        undo.notice('Exercise deleted'); if (location.hash.startsWith('#/ex/')) location.hash = '#/exercises'; else undo.refresh();
      } },
    { label: 'See similar exercises', hidden: !(x.alt || []).some(([a]) => d.byId.has(a)), sub: 'Same main muscles',
      run: () => { location.hash = '#/ex/' + encodeURIComponent(id) + '/alt'; } },
  ] });
}

// "Compare with another": the similar exercises first, or any other one
function pickCompare(d, x) {
  const go = y => { location.hash = '#/compare/' + encodeURIComponent(x.id) + '/' + encodeURIComponent(y.id); };
  const alts = (x.alt || []).map(([id]) => d.byId.get(id)).filter(Boolean);
  const any = () => workout.openPicker(d, y => go(y), { title: 'Compare with' });
  if (!alts.length) return any();
  menu({ title: 'Compare with', sub: x.name, actions: [...alts.map(y => ({ label: y.name, sub: data.mainLine(y), run: () => go(y) })), { label: 'Another exercise', sub: 'Search the whole list', run: any }] });
}

// "Add to a workout or plan": every day of your own plans, and your single workouts, in one list
async function pickDay(x) {
  const pl = await pd.loadAll(), mine = [...pl.singles.filter(p => !p.example), ...pl.mine];
  const add = async (plan, di) => {
    const day = plan.days[di];
    if (cir.isCircuit(day)) { day.circuit.moves.push({ id: x.id }); cir.sync(day); }   // a circuit day: one more move in every round
    else day.items.push({ id: x.id, sets: 3, reps: '8-12', rest: 90 });
    await pd.save(plan);
    undo.notice(pd.isSingle(plan) ? 'Added to ' + plan.name : 'Added to ' + plan.name + ' · ' + plan.days[di].name + '. Change sets in Edit plan.');
  };
  if (!mine.length) {
    return menu({ title: 'Add to a workout or plan', sub: 'You have none of your own yet', actions: [
      { label: 'Make a new workout with it', sub: 'You can rename it and add more later',
        run: async () => { const p = await pd.createSingle(''); await add(p, 0); location.hash = '#/plan/' + p.id; } },
      { label: 'Make a new plan with it', sub: 'You can rename it and add more later',
        run: async () => { const p = await pd.create(); await add(p, 0); location.hash = '#/plan/' + p.id; } },
    ] });
  }
  const actions = [];
  for (const plan of mine) plan.days.forEach((day, di) => {
    const has = day.items.some(i => i.id === x.id);
    actions.push({ label: pd.isSingle(plan) ? plan.name : (mine.length > 1 ? plan.name + ' · ' : '') + day.name, sub: has ? 'Already in this day: adds it again' : day.items.length + ' exercise' + (day.items.length === 1 ? '' : 's'), run: () => add(plan, di) });
  });
  menu({ title: 'Add ' + x.name + ' to', sub: mine.length === 1 ? mine[0].name : '', actions });
}

/* ---- a finished workout in History ---- */
const when = ts => date(new Date(ts), { weekday: 'short', day: 'numeric', month: 'short' });
function setText(s) {
  const kg = s.kg !== '' && s.kg != null ? U.text(s.kg) : '', reps = s.reps !== '' && s.reps != null ? s.reps : '';
  if (s.min) return s.min + ' min';
  if (s.sec) return (kg ? kg + ' · ' : '') + s.sec + ' s';
  return kg && reps ? kg + ' × ' + reps : kg || (reps ? reps + ' reps' : '');
}
export function workoutText(w, d) {
  const lines = [w.name + ' · ' + when(w.startedAt)];
  for (const it of w.items || []) {
    const sets = it.sets.filter(s => s.done && !s.warmup).map(setText).filter(Boolean);
    if (!sets.length && !(w.circuit && it.sets.some(s => s.done))) continue;
    const x = d.byId.get(it.exerciseId);
    if (w.circuit) { lines.push('• ' + cir.line(it, x ? x.nameEn || x.name : it.exerciseId)); continue; }   // one line per move
    lines.push('• ' + (x ? x.nameEn || x.name : it.name || it.exerciseId) + ': ' + sets.join(', '));
  }
  return lines.join('\n');
}
export async function workoutMenu(id) {
  const [d, w, active] = await Promise.all([data.load(), db.get('workouts', id), workout.getActive()]);
  if (!w || !w.finishedAt) return;
  const isTimer = w.type === 'timer';
  menu({ title: w.name, sub: when(w.startedAt), actions: [
    { label: 'Repeat', hidden: isTimer, sub: active ? 'Finish your open workout first' : 'Same exercises, numbers from this one',
      run: async () => { if (active) { location.hash = '#/workout'; return; } await workout.startFromWorkout(w); location.hash = '#/workout'; } },
    { label: 'Keep in My workouts', hidden: isTimer || !(w.items || []).length, sub: 'Do it again any day',
      run: () => askName({ title: 'Keep this workout', placeholder: 'e.g. Shoulders and arms', value: w.planId ? pd.dayTitle(w.name) : '',
        onOk: async n => { await pd.keep(w, n, d); await db.put('workouts', w); undo.notice('Kept in My workouts'); undo.refresh(); } }) },
    { label: 'Share as text', hidden: isTimer, sub: 'Exercises and sets, to send to a friend',
      run: async () => say(await shareOut({ title: w.name, text: workoutText(w, d) })) },
    { label: 'Share as a picture', hidden: isTimer || !(w.items || []).some(it => it.sets.some(s => s.done && !s.warmup)), sub: 'You see it first, weights only if you want', run: () => picture.openSheet(w, d) },
    { label: 'Open', sub: 'See it or fix it', run: () => { location.hash = '#/history/' + encodeURIComponent(w.id); } },
    { label: 'Delete', sub: 'You can undo this',
      run: async () => { const snap = JSON.parse(JSON.stringify(w)); await db.remove('workouts', w.id); undo.refresh(); undo.show('Workout deleted', () => db.put('workouts', snap)); } },
  ] });
}
