// Opening a shared plan link: show what is in it and let the person add it as their own copy.
import * as data from '../data.js';
import * as db from '../db.js';
import * as share from '../share.js';
import * as pd from '../plans-data.js';
import * as welcome from './welcome.js';
import * as cir from '../circuit.js';
import * as guided from './circuit.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export async function render(view, token) {
  const d = await data.load();
  const r = share.readLink(token || '', d.byId);
  if (!r) { view.innerHTML = '<h1>Shared plan</h1><div class="card"><p>This link does not look like a GymPal plan. Ask your friend to send it again.</p></div><a class="btn ghost full" href="#/plans">Go to Workouts</a>'; return; }
  const { plan, dropped } = r;
  const single = pd.isSingle(plan);
  view.innerHTML = `<h1>${single ? 'Shared workout' : 'Shared plan'}</h1><p class="muted">A friend sent you this ${single ? 'workout' : 'plan'}. Adding it makes your own copy: you can change it, and nothing else on your phone is touched.</p>
    <section class="card"><b>${esc(plan.name)}</b>${plan.note ? `<p class="muted small">${esc(plan.note.split('\n')[0])}</p>` : ''}${plan.days.map(day => `<details class="sec day"><summary>${esc(day.name)} <span class="muted small">· ${cir.countText(day)}${(day.warmup || []).length ? ' · warm-up' : ''}${(day.timers || []).length ? ' · timer' : ''}${day.extra ? ' · extra day' : ''}</span></summary>
      <div>${cir.isCircuit(day) ? guided.planHTML(day, d) : `<ol class="plan-items">${day.items.map(it => `<li><span class="pi"><b>${esc(d.byId.get(it.id).name)}</b><small>${it.sets} × ${esc(it.reps.replace('-', '–'))}${it.rest ? ' · rest ' + it.rest + ' s' : ''}${it.note ? ' · ' + esc(it.note) : ''}</small></span></li>`).join('')}</ol>`}</div></details>`).join('')}</section>
    ${dropped ? `<p class="muted small">${dropped} exercise${dropped === 1 ? ' was' : 's were'} left out because this version of GymPal does not have ${dropped === 1 ? 'it' : 'them'}.</p>` : ''}
    <button class="btn full" id="add">${single ? 'Add to My workouts' : 'Add to my plans'}</button><a class="btn ghost full" href="#/plans">No thanks</a>`;
  view.querySelector('#add').onclick = async () => {
    if (single) { const s = await pd.createSingle(plan.name, plan.days[0], { note: plan.note || '', ...(plan.home ? { home: true } : {}) }); location.hash = '#/plans/' + s.id; return; }
    const p = await pd.create(plan.name); p.days = plan.days; p.note = plan.note || ''; if (plan.home) p.home = true; await pd.save(p);
    location.hash = '#/plan/' + p.id;
  };
}

// Opening a plan sent by link (#/get/<code>, Dec 13): a plan kept in GymPal itself but not listed for everyone (Pegah's).
// Adding it lists it on this phone and makes it the plan in use; it stays the app's own plan, so translations and later fixes come along.
// Nothing else is touched: other plans, workouts and settings stay as they are.
export async function renderGet(view, code) {
  const [d, orig] = await Promise.all([data.load(), pd.byCode(decodeURIComponent(code || ''))]);
  if (!orig) { view.innerHTML = '<h1>Plan link</h1><div class="card"><p>This link does not open a plan in this version of GymPal. Check the link, or ask for it again.</p></div><a class="btn ghost full" href="#/plans">Go to Workouts</a>'; return; }
  const p = data.trPlan(orig), L = p.tr ? data.langAttr() : '';
  const chosen = await pd.myPlanId();
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = isIOS && !standalone;   // iPhone in Safari: the Home Screen app keeps its own data, so the steps to get it there come first
  const count = day => cir.countText(day) + ((day.warmup || []).length ? ' · warm-up' : '') + ((day.timers || []).length ? ' · finisher' : '') + (day.extra ? ' · extra day' : '');
  // a plan that is only added to the list (the board workout): the plan in use stays, so no steps that would make it the plan
  const listOnly = orig.add === 'list', has = listOnly && (await db.getSetting('linkPlans', []).catch(() => [])).includes(orig.id);
  const lead = String(p.note || '').split('\n')[0].trim();
  // the Home Screen app, opened from an icon added on this page (it starts here): once this page was answered, it opens Home as usual
  const seen = await db.getSetting('linkSeen', []).catch(() => []);
  if (!listOnly && standalone && (seen.includes(orig.code) || chosen === orig.id)) { location.replace('#/today'); return; }
  const markSeen = () => db.setSetting('linkSeen', [...seen.filter(c => c !== orig.code), orig.code]).catch(() => {});
  // iPhone in Safari: the icon made with Add to Home Screen opens this page, so the plan is one tap away in the Home Screen app.
  // iOS reads the page's manifest when the icon is added; manifest-<code>.webmanifest is the app's own manifest with start_url = this page.
  if (safari && orig.code === 'pegah') { const ln = document.querySelector('link[rel="manifest"]'); if (ln) ln.href = './manifest-pegah.webmanifest'; }
  // remember the code in a cookie: iPhone (iOS 17.2+) copies cookies into the Home Screen app when it is added, so its welcome can offer this plan
  if (!listOnly) try { document.cookie = welcome.COOKIE + '=' + encodeURIComponent(orig.code) + '; path=' + location.pathname.replace(/[^/]*$/, '') + '; max-age=' + 60 * 60 * 24 * 60 + '; SameSite=Lax'; } catch (e) {}
  view.innerHTML = `<h1>${listOnly ? 'A workout for you' : 'A plan for you'}</h1><p class="muted">${listOnly ? 'Adding it puts it in Workouts, under My workouts. The plan you use now stays the same, and nothing else on your phone changes.' : 'Someone sent you this plan. Adding it makes it your plan: Home will show your next day from it. Nothing else on your phone changes.'}</p>
    ${safari && listOnly ? `<div class="card get-ios"><b>On iPhone</b><p class="small">Using GymPal from your Home Screen? Open it there, go to Workouts, tap <b>Add by link</b> and type <b>${esc(orig.code)}</b>. Safari keeps its own separate copy.</p></div>` : safari ? `<div class="card get-ios"><b>On iPhone</b><ol class="small">
      <li>Tap <b>Share</b> at the bottom of Safari, then <b>Add to Home Screen</b>.</li>
      <li>Open GymPal from your Home Screen and tap <b>Add and use this plan</b>.</li></ol>
      <p class="muted small">If it opens without this plan: when it asks how you want to train, pick <b>${esc(p.name)}</b>, or type the code <b>${esc(orig.code)}</b>.</p>
      <p class="muted small">Already have GymPal on your Home Screen? Open it, go to Workouts, tap <b>Add by link</b> and type <b>${esc(orig.code)}</b>.</p></div>` : ''}
    <section class="card"><b${L}>${esc(p.name)}</b>${lead ? `<p class="muted small"${L}>${esc(lead)}</p>` : ''}
      ${p.days.map(day => `<p class="get-day"><span${L}>${esc(day.name)}</span><small class="muted">${count(day)}</small></p>`).join('')}</section>
    <button class="btn ${safari && !listOnly ? 'ghost ' : ''}full" id="add">${listOnly ? (has || chosen === orig.id ? 'In My workouts ✓ · Open it' : 'Add to My workouts') : chosen === orig.id ? 'This is my plan ✓' : safari ? 'Use it here in Safari instead' : 'Add and use this plan'}</button><a class="btn ghost full" href="#/plans" id="no">No thanks</a>`;
  view.querySelector('#no').onclick = markSeen;
  view.querySelector('#add').onclick = async () => {
    // a brand-new phone still gets the welcome (name, exercise language …), asked before the plan is saved; its plan step then keeps this plan pre-picked
    markSeen();
    const fresh = await welcome.shouldShow().catch(() => false);
    await pd.addLinked(orig.id, !listOnly);
    location.hash = fresh ? '#/welcome/0' : '#/plans/' + encodeURIComponent(orig.id);
  };
}
