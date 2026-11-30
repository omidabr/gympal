// Loads the exercise list once and answers search / filter questions. No DOM here.
import * as db from './db.js';
let loaded;
// call after exercises of your own were added or removed, so the list is read again
export function reload() { loaded = null; }
export function load() {
  if (!loaded) loaded = Promise.all([
    fetch('./data/exercises.json').then(r => r.json()),
    fetch('./data/synonyms.json').then(r => r.json()),
    db.getSetting('customExercises', []).catch(() => []),   // exercises made by an import (see js/screens/importapp.js)
  ]).then(([list, syn, custom]) => {
    for (const c of custom || []) list.push({ photos: 0, steps: [], muscles: [], alt: [], level: '', cat: '', mech: '', eq: 'Other', ...c, custom: 1 });
    const byId = new Map();
    for (const x of list) {
      x.main = x.muscles.filter(m => m[1] === 'M');
      x.hay = ' ' + [x.name, x.eq, (x.gear || []).join(' '), (x.syn || []).join(' ')].join(' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
      x.groupsMain = new Set(x.main.map(m => m[2]));
      x.groupsAll = new Set(x.muscles.map(m => m[2]));
      byId.set(x.id, x);
    }
    const words = {};
    for (const [g, ws] of Object.entries(syn.groups)) for (const w of ws) (words[w] ||= new Set()).add(g);
    return { list, byId, words, phrases: syn.phrases || {} };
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
  const q = (opts.q || '').toLowerCase().trim().replace(/\s+/g, ' ');
  const tokens = q ? q.split(' ') : [];
  const phraseIds = new Set();
  for (const [p, ids] of Object.entries(data.phrases)) if (q && q.includes(p)) ids.forEach(i => phraseIds.add(i));
  const out = [];
  for (const x of data.list) {
    if (opts.group && !x.groupsAll.has(opts.group)) continue;
    if (opts.eq && opts.eq.length && !opts.eq.includes(x.eq)) continue;
    let score = 0;
    if (q) {
      if (phraseIds.has(x.id)) score = 50;
      else {
        let ok = true;
        for (const t of tokens) {
          const fs = forms(t);
          const isGroupWord = fs.some(f => data.words[f]);
          // everyday muscle words ("butt", "abs", "arms") match the MAIN muscle only; other words match name, equipment and search words at the start of a word
          // in a longer search ("hip thrust", "leg raise") the word may also be part of the name
          const byName = fs.some(f => x.hay.includes(' ' + f));
          const hit = isGroupWord
            ? fs.some(f => data.words[f] && [...data.words[f]].some(g => x.groupsMain.has(g))) || (tokens.length > 1 && byName)
            : byName;
          if (!hit) { ok = false; break; }
          score += x.name.toLowerCase().includes(fs[fs.length - 1]) ? 3 : 1;
        }
        if (!ok) continue;
        if (x.name.toLowerCase().startsWith(q)) score += 5;
        if (tokens.length > 1 && tokens.every(tk => forms(tk).some(f => x.name.toLowerCase().includes(f)))) score += 20;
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

export const mainLine = x => x.main.length ? x.main.map(m => m[0]).join(', ') : x.muscles.slice(0, 2).map(m => m[0]).join(', ');
