// Loads the exercise list once and answers search / filter questions. No DOM here.
import * as db from './db.js';
import { recheck } from './persian.js';
let loaded;
// call after exercises of your own were added or removed, so the list is read again
export function reload() { loaded = null; }

/* ---------- exercise language ----------
   Exercise names and guides are translated here (data/i18n/<lang>.json for names, muscles, equipment, search words;
   data/i18n/<lang>-text.json for steps, cues, mistakes, safety, setup). The menus: js/persian.js.
   Search always works in all three languages. A missing translation falls back to English. */
export const LANGS = [['en', 'EN', 'English'], ['fa', 'فا', 'فارسی'], ['it', 'IT', 'Italiano']];
let LANG = 'en', TR = null;   // TR = the chosen language's terms (muscles, equipment, labels)
export const lang = () => LANG;
export async function setLang(l) {
  if (!LANGS.some(x => x[0] === l)) l = 'en';
  await db.setSetting('exLang', l); LANG = l; reload();
  await recheck();   // Persian menus follow the exercise language
}
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const faDigits = s => String(s).replace(/[0-9]/g, d => FA_DIGITS[d]);
const local = s => (LANG === 'fa' && typeof s === 'string' ? faDigits(s) : s);
// a label on the exercise page ("Steps", "Main", "Easier to learn"…) in the chosen language
export const ui = s => local((TR && TR.ui && TR.ui[s]) || s);
export const term = (kind, s) => local((TR && TR[kind] && TR[kind][s]) || s);
// attributes for an element that holds translated text (Farsi reads right to left)
export const langAttr = () => LANG === 'fa' ? ' lang="fa" dir="rtl"' : LANG === 'it' ? ' lang="it"' : '';
// the English name, small and grey, under a translated name ('' in English)
export const enName = (x, tag = 'small') => LANG !== 'en' && x && x.nameEn && x.nameEn !== x.name ? `<${tag} class="en-name${LANG === 'fa' ? ' r' : ''}" lang="en" dir="ltr">${String(x.nameEn).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</${tag}>` : '';
// an example plan in the chosen language (name, note, day names, item notes); plans people make stay as typed.
// Each day keeps its English name in nameEn: workouts are saved under it, so the next-day choice and the calendar keep working.
const PER_SIDE = n => /\bper (side|leg|arm)\b/i.test(n) && !/\bsets? per side\b/i.test(n);
export function trPlan(p) {
  const t = p && p.example && TR && TR.plans && TR.plans[p.id];
  if (!t) return p;
  const notes = TR.planNotes || {};
  return { ...p, name: local(t.name || p.name), note: local(t.note || p.note || ''), tr: 1,
    days: p.days.map((d, i) => ({ ...d, nameEn: d.name, name: local((t.days || [])[i] || d.name), title: (t.titles || [])[i] ? local(t.titles[i]) : '',
      // side: 1 keeps "per side" known after the note is translated (the set countdown then runs both sides)
      items: d.items.map(it => (it.note && notes[it.note] ? { ...it, note: local(notes[it.note]), ...(PER_SIDE(it.note) ? { side: 1 } : {}) } : it)),
      // a circuit day: the amounts of start and finish, and the notes of the moves
      ...(d.circuit ? { circuit: { ...d.circuit, moves: d.circuit.moves.map(m => (m.note && notes[m.note] ? { ...m, note: local(notes[m.note]) } : m)),
        ...Object.fromEntries(['start', 'finish'].filter(k => d.circuit[k]).map(k => { const r = d.circuit[k]; return [k, { ...r, amount: local(notes[r.amount] || r.amount) }]; })) } } : {}),
      ...(d.warmup ? { warmup: d.warmup.map(w => { const o = { ...w }; for (const k of ['name', 'amount', 'cue']) if (o[k] && notes[o[k]]) o[k] = local(notes[o[k]]); return o; }) } : {}),
      // timer blocks: name, moves and note (trMoves: the timer's voice then reads the moves in this language)
      ...(d.timers ? { timers: d.timers.map(t => { const n = x => (x && notes[x] ? local(notes[x]) : x), c = t.cfg || {};
        return { ...t, name: n(t.name), trMoves: 1, cfg: { ...c, ...(c.moves ? { moves: c.moves.map(n) } : {}), ...(c.note ? { note: n(c.note) } : {}) } }; }) } : {}) })) };
}
// the day name of a workout started from an example plan, in the chosen language ('' if there is none)
export const planDayName = n => (TR && TR.planDays && TR.planDays[n] ? local(TR.planDays[n]) : '');
// "Burpee" (a move typed in English, e.g. in the suggested Tabata) -> the name in the chosen language, if it is an exercise
let moveMap = new Map();
export const moveName = s => moveMap.get(norm(s)) || s;

// search text: lower case, no accents, Arabic letters as Persian, Persian digits as 0-9, only letters and digits
export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[۰-۹]/g, d => FA_DIGITS.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const getJSON = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);

export function load() {
  if (!loaded) loaded = db.getSetting('exLang', 'en').catch(() => 'en').then(l => { LANG = LANGS.some(x => x[0] === l) ? l : 'en'; }).then(() => Promise.all([
    fetch('./data/exercises.json').then(r => r.json()),
    fetch('./data/synonyms.json').then(r => r.json()),
    db.getSetting('customExercises', []).catch(() => []),   // exercises made by an import (see js/screens/importapp.js)
    getJSON('./data/i18n/fa.json'), getJSON('./data/i18n/it.json'),   // names in both languages, for search
    LANG === 'en' ? null : getJSON('./data/i18n/' + LANG + '-text.json'),
  ])).then(([list, syn, custom, fa, it, text]) => {
    for (const c of custom || []) list.push({ photos: 0, steps: [], muscles: [], alt: [], level: '', cat: '', mech: '', eq: 'Other', ...c, custom: 1 });
    const tr = { fa, it };
    TR = LANG === 'en' ? null : tr[LANG];
    const byId = new Map();
    moveMap = new Map();
    for (const x of list) {
      x.nameEn = x.name;
      const other = [fa, it].map(t => t && t.names && t.names[x.id]).filter(Boolean);
      const otherSyn = [fa, it].flatMap(t => (t && t.syn && t.syn[x.id]) || []);
      x.mainEn = (x.muscles.find(m => m[1] === 'M') || x.muscles[0] || [''])[0];   // first main muscle in English, for the swaps without a gym
      if (TR) {
        if (TR.names && TR.names[x.id]) x.name = local(TR.names[x.id]);
        const t = text && text[x.id];
        x.trf = new Set();   // which guide parts are in the chosen language (the rest stays English)
        if (t) for (const k of ['steps', 'cues', 'mistakes', 'safety', 'setup', 'does', 'feel']) if (Array.isArray(t[k]) && t[k].length && x[k]) { x[k] = t[k].map(local); x.trf.add(k); }
        if (t || (TR.names && TR.names[x.id])) x.tr = 1;   // has text in the chosen language
        x.muscles = x.muscles.map(m => [term('muscles', m[0]), m[1], m[2]]);
      }
      x.main = x.muscles.filter(m => m[1] === 'M');
      x.nm = ' ' + norm([x.nameEn, ...other].join(' ')) + ' ';
      x.hay = ' ' + norm([x.nameEn, ...other, x.eq, (x.gear || []).join(' '), (x.syn || []).join(' '), ...otherSyn].join(' '));
      x.groupsMain = new Set(x.main.map(m => m[2]));
      x.groupsAll = new Set(x.muscles.map(m => m[2]));
      byId.set(x.id, x);
      if (x.name !== x.nameEn) moveMap.set(norm(x.nameEn), x.name);
    }
    // everyday names of moves used in timers ("Push-up", "Mountain climbers") -> translated name
    if (TR && TR.moves) for (const [en, name] of Object.entries(TR.moves)) moveMap.set(norm(en), local(name));
    const words = {};
    const addWords = groups => { for (const [g, ws] of Object.entries(groups || {})) for (const w of ws) (words[norm(w)] ||= new Set()).add(g); };
    addWords(syn.groups); addWords(fa && fa.groups); addWords(it && it.groups);
    const phrases = {};
    for (const [p, ids] of Object.entries(syn.phrases || {})) phrases[norm(p)] = ids;
    return { list, byId, words, phrases };
  });
  return loaded;
}

export const EQUIPMENT = ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Other'];
export const GROUPS = {
  chest: 'Chest', shoulders: 'Shoulders', back: 'Back', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms',
  abs: 'Abs', glutes: 'Glutes', quads: 'Quads', hamstrings: 'Hamstrings', calves: 'Calves', inner: 'Inner thigh', hips: 'Hips', neck: 'Neck',
};

const forms = t => (t.length > 3 && t.endsWith('s')) ? [t, t.slice(0, -1)] : [t];

// opts: {q, group, eq (array or null), mine (Set of equipment or null)}
export function search(data, opts) {
  const q = norm(opts.q);
  const tokens = q ? q.split(' ') : [];
  const phraseIds = new Set();
  for (const [p, ids] of Object.entries(data.phrases)) if (q && q.includes(p)) ids.forEach(i => phraseIds.add(i));
  // multi-word everyday words ("back of arm", "پشت بازو") count as one word
  const multi = Object.keys(data.words).filter(w => w.includes(' ') && (' ' + q + ' ').includes(' ' + w + ' '));
  const out = [];
  for (const x of data.list) {
    if (opts.group && !x.groupsAll.has(opts.group)) continue;
    if (opts.eq && opts.eq.length && !opts.eq.includes(x.eq)) continue;
    let score = 0;
    if (q) {
      if (phraseIds.has(x.id)) score = 50;
      else {
        let ok = true;
        for (const w of multi) if (![...data.words[w]].some(g => x.groupsMain.has(g)) && !x.hay.includes(' ' + w)) { ok = false; break; }
        const rest = multi.length ? norm(multi.reduce((s, w) => (' ' + s + ' ').replace(' ' + w + ' ', ' '), q)).split(' ').filter(Boolean) : tokens;
        if (ok) for (const t of rest) {
          const fs = forms(t);
          const isGroupWord = fs.some(f => data.words[f]);
          // everyday muscle words ("butt", "abs", "arms") match the MAIN muscle only; other words match name, equipment and search words at the start of a word
          // in a longer search ("hip thrust", "leg raise") the word may also be part of the name
          const byName = fs.some(f => x.hay.includes(' ' + f));
          const hit = isGroupWord
            ? fs.some(f => data.words[f] && [...data.words[f]].some(g => x.groupsMain.has(g))) || (tokens.length > 1 && byName)
            : byName;
          if (!hit) { ok = false; break; }
          score += x.nm.includes(fs[fs.length - 1]) ? 3 : 1;
        }
        if (!ok) continue;
        if (x.nm.includes(' ' + q)) score += 5;
        if (tokens.length > 1 && tokens.every(tk => forms(tk).some(f => x.nm.includes(f)))) score += 20;
      }
    }
    if (opts.group && x.groupsMain.has(opts.group)) score += 2;
    if (x.curated) score += 10;
    out.push({ x, score });
  }
  out.sort((a, b) => b.score - a.score || a.x.name.localeCompare(b.x.name));
  const list = out.map(o => o.x);
  if (!opts.mine) return { list, rest: [] };
  const inMine = x => opts.mine.has(x.eq);
  return { list: list.filter(inMine), rest: list.filter(x => !inMine(x)) };
}

export const mainLine = x => (x.main.length ? x.main : x.muscles.slice(0, 2)).map(m => m[0]).join(LANG === 'fa' ? '، ' : ', ');
// attributes for one part of a guide: the chosen language if that part is translated, else English (left to right)
export const partAttr = (x, k) => LANG === 'en' ? '' : (x.trf && x.trf.has(k)) ? langAttr() : ' lang="en" dir="ltr"';
