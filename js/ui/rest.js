// Rest bar. Runs on an END TIME (not counting ticks), so it is right after a phone lock or a reload.
// At the end: beep, vibrate where the phone can (Android), full-screen flash where it cannot (iPhone).
import * as db from '../db.js';

const KEY = 'restTimer';
export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let state = null, iv = null, ctx = null, bar = null, flashEl = null, hideT = null;

export async function getPrefs() {
  return { seconds: await db.getSetting('restSeconds', 90), sound: await db.getSetting('restSound', true), voice: await db.getSetting('restVoice', false) };
}

/* ---------- voice (off until turned on in Settings): "Rest is over. Next: leg press" ---------- */
let nextUp = '';
// what comes after this rest, told by the workout page each time it changes; kept with the timer for a reload
export function next(text) { nextUp = text || ''; if (state && state.next !== nextUp) { state.next = nextUp; persist(); } }
export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en'; speechSynthesis.speak(u); } catch (e) {}
}
let voiceOk = false, voiceOn = false;
export async function setVoice(on) { voiceOn = on; await db.setSetting('restVoice', on); }
// iPhones only speak later if something was spoken on a tap first: an empty, silent sentence
function unlockVoice() {
  if (voiceOk || !voiceOn || !isIOS || !('speechSynthesis' in window)) return;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); voiceOk = true; } catch (e) {}
}

/* ---------- sound (unlocked by the first tap) ---------- */
export function unlock() {
  try {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC(); }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) {}
  unlockVoice();
}
export function beep() {
  try {
    unlock(); if (!ctx) return;
    [0, 0.28].forEach(off => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + off;
      o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.start(t); o.stop(t + 0.22);
    });
  } catch (e) {}
}
function tone(freq, len, vol = 0.4) {
  try {
    unlock(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = 'sine'; o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.start(t); o.stop(t + len + 0.02);
  } catch (e) {}
}
// short tick for the last 3 seconds of a phase
export function blip() { tone(660, 0.12, 0.3); }
// phase change: longer beep, plus vibration (Android) or a screen flash (iPhone)
export function phase() { tone(990, 0.4); if (navigator.vibrate) navigator.vibrate(250); else flash(); }
export function flash() {
  if (!flashEl) return;
  flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go');
}

/* ---------- bar ---------- */
function els() {
  if (bar) return;
  bar = document.createElement('div');
  bar.id = 'restbar'; bar.className = 'restbar'; bar.hidden = true; bar.setAttribute('role', 'status');
  bar.innerHTML = `<div class="rb-main"><span class="rb-label">Rest</span><b class="rb-time" id="rb-time">0:00</b>
    <button class="rb-btn" id="rb-add" aria-label="Add 30 seconds">+30 s</button><button class="rb-btn pri" id="rb-skip">Skip</button></div>
    <div class="rb-track"><i id="rb-fill"></i></div>${isIOS ? '<div class="rb-note">Keep this screen open for beeps</div>' : ''}`;
  document.body.appendChild(bar);
  flashEl = document.createElement('div'); flashEl.className = 'flash'; flashEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(flashEl);
  bar.querySelector('#rb-skip').onclick = () => cancel();
  bar.querySelector('#rb-add').onclick = () => { if (state) { state.endsAt += 30000; state.total += 30; persist(); paint(); } };
}
const persist = () => db.setSetting(KEY, state).catch(() => {});
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function show() { els(); clearTimeout(hideT); bar.hidden = false; document.body.classList.add('has-rest'); bar.classList.remove('over'); }
function hide() { if (bar) bar.hidden = true; document.body.classList.remove('has-rest'); }

function paint() {
  if (!state) return;
  const left = state.endsAt - Date.now();
  if (left <= 0) return finish(left);
  bar.querySelector('#rb-time').textContent = fmt(left);
  bar.querySelector('#rb-fill').style.width = Math.max(0, Math.min(100, 100 - (left / (state.total * 1000)) * 100)) + '%';
}
async function finish(left) {
  clearInterval(iv); iv = null;
  const late = -left, after = state.next || ''; state = null; await db.setSetting(KEY, null).catch(() => {});
  if (late < 5000) { // do not beep for a rest that ended long ago (phone was locked)
    const p = await getPrefs();
    if (p.sound) beep();
    if (p.voice) setTimeout(() => speak('Rest is over.' + (after ? ' Next: ' + after : '')), p.sound ? 600 : 0);   // after the beep
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]); else flash();
    bar.classList.add('over'); bar.querySelector('#rb-time').textContent = 'Go';
    hideT = setTimeout(hide, 2500);
  } else hide();
}

// beep + vibrate (Android) or full-screen flash (iPhone); used by the timers
export function signal(sound = true) {
  els();
  if (sound) beep();
  if (navigator.vibrate) navigator.vibrate([200, 100, 200]); else flash();
}

export async function start(seconds) {
  const p = await getPrefs();
  const sec = seconds || p.seconds;
  els(); unlock();
  state = { endsAt: Date.now() + sec * 1000, total: sec, next: nextUp };
  persist(); show(); paint();
  clearInterval(iv); iv = setInterval(paint, 250);
}
export function cancel() {
  clearInterval(iv); iv = null; state = null; clearTimeout(hideT);
  db.setSetting(KEY, null).catch(() => {}); hide();
}
export async function init() {
  els();
  getPrefs().then(p => { voiceOn = p.voice; });
  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && state) paint(); });
  const s = await db.getSetting(KEY, null);
  if (s && s.endsAt) {
    state = s; show(); paint();
    if (state) { clearInterval(iv); iv = setInterval(paint, 250); }
  }
}
