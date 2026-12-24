// Welcome: shown once on a brand-new phone, a short tour plus a few questions the app really uses.
// Design: DESIGN.md "Welcome (first time, Dec 10)". Every answer can be changed later in Settings.
// Steps are #/welcome/0 … #/welcome/5, so the phone's Back button goes back one step.
import * as db from '../db.js';
import * as data from '../data.js';
import * as pd from '../plans-data.js';
import * as today from './today.js';
import * as rest from '../ui/rest.js';
import { freeWorkout } from '../ui/freestart.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LAST = 5;
const PLANS = [
  ['example-full-body', 'Full body A/B', '2–3 days a week · about 45 min · made for beginners'],
  ['example-machines', 'Machines only', '2 days a week · machines and cables only'],
  ['omid-3day', "Omid's 3-day plan", '3 days a week · longer workouts'],
  ['none', 'No plan', "I'll pick my moves each time"],
  ['build', 'Build my own', 'Make your own plan, day by day'],
];

// Android (Chrome) offers its own install prompt: keep it for the last step
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// a phone that already has something in it (like Omid's) never gets the welcome on its own
export async function shouldShow() {
  if (await db.getSetting('welcomeSeen', false)) return false;
  const [w, p, name, lang, plan] = await Promise.all([db.getAll('workouts'), db.getAll('plans'),
    db.getSetting('userName', ''), db.getSetting('exLang', undefined), db.getSetting('myPlan', undefined)]);
  let old = false;   // the old gym-plan app on this site: only the key names are looked at, never read or changed
  try { for (let i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).indexOf('omid') === 0) { old = true; break; } } catch (e) {}
  if (w.length || p.length || name || lang !== undefined || plan !== undefined || old) {
    // never chose a plan: a phone that was really used before keeps Omid's plan as it always had; a welcome left halfway gets no plan
    if (plan === undefined) await db.setSetting('myPlan', w.length || p.length || old ? 'omid-3day' : null);
    await db.setSetting('welcomeSeen', true); return false;
  }
  return true;
}

let pick = null;   // the plan choice on screen (saved when leaving that step); '' = nothing picked, which means no plan
const phoneLang = () => { const l = (navigator.language || '').slice(0, 2).toLowerCase(); return ['fa', 'it'].includes(l) ? l : 'en'; };

// A plan sent by link (Pegah's, Dec 13). On iPhone the link opens in Safari, whose storage the Home Screen app does not share;
// the link page leaves a small cookie with the plan's code, which iOS 17.2+ copies into the Home Screen app when it is added
// (only cookies are copied, not the app's data). So a fresh Home Screen app can offer that plan here. A code can also be typed.
let codePlan = null;   // { id, name } of the plan found from the cookie or a typed code
export const COOKIE = 'gympalPlan';
const cookieCode = () => { const m = document.cookie.match(/(?:^|;\s*)gympalPlan=([a-z0-9-]{2,40})/i); return m ? m[1] : ''; };
async function savePlan(choice) {
  if (choice && choice.startsWith('link:')) { await pd.addLinked(choice.slice(5)); return; }
  if (choice === 'build' || choice === 'keep') return;   // made at the end, so going back and forth doesn't make empty plans
  await db.setSetting('myPlan', !choice || choice === 'none' ? null : choice);
}
// Skip (or the last step): what isn't answered yet keeps the pre-picked choice; no plan is ever picked for them
async function finish(step) {
  if (await db.getSetting('welcomeSeen', false)) return;   // opened again from Settings: Skip changes nothing more
  if (step <= 2 && await db.getSetting('exLang', undefined) === undefined) { await data.setLang(phoneLang()); await data.load(); }
  if (step <= 3) await savePlan(pick);
  await db.setSetting('welcomeSeen', true);
}

const frame = (step, body, next = 'Next', extra = '') => `<div class="wl">
  <div class="wl-top">${step ? `<button class="btn-text" type="button" id="wl-back">‹ Back</button>` : '<span></span>'}
    <span class="wl-dots" aria-label="Step ${step + 1} of ${LAST + 1}">${Array.from({ length: LAST + 1 }, (_, i) => `<i${i === step ? ' class="on"' : ''}></i>`).join('')}</span>
    ${step < LAST ? '<button class="btn-text" type="button" id="wl-skip">Skip</button>' : '<span></span>'}</div>
  <div class="wl-body">${body}</div>
  <div class="wl-foot">${next ? `<button class="btn full big" type="button" id="wl-next">${next}</button>` : ''}${extra}</div></div>`;

export async function render(view, stepArg) {
  const step = Math.min(LAST, Math.max(0, parseInt(stepArg, 10) || 0));
  const go = s => { location.hash = '#/welcome/' + s; };
  const [name, kg, myPlan, lang, seen] = await Promise.all([db.getSetting('userName', ''), db.getSetting('bodyKg', ''), db.getSetting('myPlan', undefined), db.getSetting('exLang', undefined), db.getSetting('welcomeSeen', false)]);
  // a plan of their own in use (welcome opened again from Settings): offer to keep it, pre-picked
  let own = null;
  if (myPlan && !PLANS.some(p => p[0] === myPlan)) { const pl = await pd.loadAll(); own = [...pl.mine, ...pl.linked].find(p => p.id === myPlan) || null; }
  if (pick === null) pick = myPlan === undefined ? '' : myPlan === null ? 'none' : own ? 'keep' : PLANS.some(p => p[0] === myPlan) ? myPlan : '';
  if (!codePlan && !own && cookieCode()) { const c = await pd.byCode(cookieCode()).catch(() => null); if (c) { codePlan = { id: c.id, name: data.trPlan(c).name }; if (!pick) pick = 'link:' + c.id; } }
  const sent = codePlan && !(own && own.id === codePlan.id) ? [['link:' + codePlan.id, codePlan.name, 'The plan that was sent to you']] : [];
  const plans = [...sent, ...(own ? [['keep', 'Keep “' + own.name + '”', 'The plan you use now']] : []), ...PLANS];

  if (step === 0) {
    view.innerHTML = frame(0, `<h1 class="wl-h">GymPal</h1><p class="wl-lead">Your guide in the gym.</p>
      <ul class="wl-list">
        <li><b>Follow a plan, or pick moves on the spot.</b> Both work the same way.</li>
        <li><b>Every exercise has a guide:</b> how to do it, safety notes, and similar moves (swipe sideways).</li>
        <li><b>Free, no account.</b> Everything stays on this phone.</li></ul>
      <p class="muted small">GymPal is a guide, not a coach: it never tells you what weight to lift.</p>
      <p class="muted small">Heart problems, chest pain, dizziness or pregnant? Talk to a doctor first.</p>`, 'Get started');
  } else if (step === 1) {
    view.innerHTML = frame(1, `<h1 class="wl-h">What's your name?</h1><p class="muted">Optional. It's only used to say hi on the first page, and it stays on this phone.</p>
      <input class="search" id="wl-name" maxlength="30" placeholder="Your name" aria-label="Your name" autocomplete="given-name" value="${esc(name || '')}">`);
  } else if (step === 2) {
    const cur = lang === undefined ? phoneLang() : data.lang();
    view.innerHTML = frame(2, `<h1 class="wl-h">Exercise language</h1><p class="muted">Exercise names and guides. The rest of the app stays in English.</p>
      <div class="wl-opts" role="radiogroup" aria-label="Exercise language">${data.LANGS.map(([k, , full]) =>
        `<button type="button" class="wl-opt${cur === k ? ' on' : ''}" role="radio" aria-checked="${cur === k}" data-v="${k}" lang="${k}"><b>${full}</b></button>`).join('')}</div>`);
  } else if (step === 3) {
    view.innerHTML = frame(3, `<h1 class="wl-h">How do you want to train?</h1><p class="muted">Not sure yet? Tap Next. You can make or pick a plan any time in Workouts.</p>
      <div class="wl-opts" role="radiogroup" aria-label="Plan">${plans.map(([k, t, s]) =>
        `<button type="button" class="wl-opt${pick === k ? ' on' : ''}" role="radio" aria-checked="${pick === k}" data-v="${k}"><b>${esc(t)}</b><small>${s}</small></button>`).join('')}</div>
      ${sent.length ? '' : `<div class="wl-code"><label class="muted small" for="wl-code">Got a plan code from a friend?</label>
        <div class="wl-code-row"><input class="search" id="wl-code" maxlength="40" placeholder="Code" autocapitalize="none" autocomplete="off" spellcheck="false"><button class="btn ghost" type="button" id="wl-code-ok">Use</button></div>
        <p class="muted small" id="wl-code-msg" hidden></p></div>`}`);
  } else if (step === 4) {
    view.innerHTML = frame(4, `<h1 class="wl-h">Body weight</h1><p class="muted">Optional. Only used for a rough calorie estimate after a workout. It stays on this phone. Leave it empty to see no calories.</p>
      <div class="wl-kg"><input class="search" id="wl-kg" inputmode="decimal" maxlength="5" placeholder="Body weight" aria-label="Your body weight in kilos" value="${esc(kg || '')}"><span>kg</span></div>`);
  } else {
    const how = standalone() ? '' : isIOS
      ? `<div class="wl-box"><b>Add GymPal to your Home Screen</b><p class="muted small">In Safari tap <b>Share</b>, then <b>Add to Home Screen</b>, and open GymPal from there. Otherwise Safari can delete your data after 7 days without a visit.</p></div>`
      : installPrompt ? `<div class="wl-box"><b>Install GymPal</b><p class="muted small">Opens like an app and works without internet.</p><button class="btn ghost full" type="button" id="wl-inst">Install</button></div>` : '';
    const first = pick === 'build' ? 'Build my plan' : !pick || pick === 'none' ? 'Pick my moves' : seen ? 'Start a workout' : 'Start my first workout';
    view.innerHTML = frame(5, `<h1 class="wl-h">You're ready</h1>
      <ul class="wl-list">
        <li><b>Home</b> shows your plan's next day. Want something else that day? Tap Another workout. On other pages, the round <b>Start</b> button at the bottom has the same.</li>
        <li><b>Tick a set</b> when it's done: the rest timer starts by itself.</li>
        <li><b>Felt pain?</b> Tap it on the exercise to note it. Next time you'll see a reminder and similar moves to try.</li>
        <li><b>Back up</b> now and then in Settings: your data lives only on this phone.</li></ul>${how}`,
      first, '<button class="btn ghost full" type="button" id="wl-home">Go to Home</button>');
  }

  const q = s => view.querySelector(s);
  view.querySelectorAll('.wl-opt').forEach(b => b.onclick = async () => {
    view.querySelectorAll('.wl-opt').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    if (step === 2) { await data.setLang(b.dataset.v); await data.load(); }
    if (step === 3) pick = b.dataset.v;
  });
  if (q('#wl-code-ok')) {
    const use = async () => {
      const c = await pd.byCode(q('#wl-code').value).catch(() => null);
      if (!c) { const m = q('#wl-code-msg'); m.hidden = false; m.textContent = 'No plan has that code. Check it and try again.'; return; }
      codePlan = { id: c.id, name: data.trPlan(c).name }; pick = 'link:' + c.id; render(view, step);
    };
    q('#wl-code-ok').onclick = use; q('#wl-code').onkeydown = e => { if (e.key === 'Enter') use(); };
  }
  if (q('#wl-back')) q('#wl-back').onclick = () => history.back();
  if (q('#wl-skip')) q('#wl-skip').onclick = async () => { await saveStep(); await finish(step); location.hash = '#/today'; };
  if (q('#wl-inst')) q('#wl-inst').onclick = async () => { const p = installPrompt; installPrompt = null; q('#wl-inst').closest('.wl-box').remove(); try { await p.prompt(); } catch (e) {} };
  if (q('#wl-home')) q('#wl-home').onclick = async () => { await end(); location.hash = '#/today'; };
  async function saveStep() {
    if (step === 1) await db.setSetting('userName', q('#wl-name').value.trim());
    if (step === 2) { const v = q('.wl-opt.on').dataset.v; if (v !== data.lang() || lang === undefined) { await data.setLang(v); await data.load(); } }
    if (step === 3) await savePlan(pick);
    if (step === 4) { const v = parseFloat(q('#wl-kg').value.replace(',', '.')); await db.setSetting('bodyKg', v >= 25 && v <= 300 ? String(Math.round(v * 10) / 10) : ''); }
  }
  // leaving the last step: a "Build my own" plan is made now
  async function end() {
    await finish(LAST);
    if (pick === 'build') { const p = await pd.create('My plan'); await db.setSetting('myPlan', p.id); return p; }
    return null;
  }
  q('#wl-next').onclick = async () => {
    await saveStep();
    if (step < LAST) return go(step + 1);
    const p = await end();
    if (p) { location.hash = '#/plan/' + encodeURIComponent(p.id); return; }
    if (!pick || pick === 'none') { location.hash = '#/today'; setTimeout(freeWorkout, 300); return; }
    rest.unlock();
    if (await today.startToday(false)) location.hash = '#/workout'; else location.hash = '#/today';
  };
  if (q('#wl-name')) q('#wl-name').onkeydown = e => { if (e.key === 'Enter') q('#wl-next').click(); };
}
// Settings → "Show welcome again": starts at the first step with the current answers pre-picked
export function reopen() { pick = null; location.hash = '#/welcome/0'; }
