// The rules of the word patterns game, with no screen or storage code, so they can be tested with node.
// Words and patterns come from data/roots.json. Progress is kept by their ids, so the same progress keeps
// working when roots are added, or when they come from somewhere else than the app itself.
import { shuffle, clean, fold } from './logic.js';

export const BRANCHES = ['people', 'places', 'things', 'actions', 'ideas'];
const MARK = /[\u064B-\u0652]/, SHADDA = '\u0651', JOINS_NEXT = /[ئبتثجحخسشصضطظعغفقكلمنهي]/;

// ---------- Letters ----------

/** A word cut into its letters, each with its vowel marks. `root` tells which belong to the root. */
export function letters(ar, root) {
  const parts = [];
  for (const c of ar) if (MARK.test(c) && parts.length) parts.at(-1).text += c; else parts.push({ text: c, root: false });
  // Matched from the end, so an added letter that looks like a root letter is not taken for one.
  let k = root.length - 1;
  for (let i = parts.length - 1; i >= 0 && k >= 0; i--) if (parts[i].text[0] === root[k]) { parts[i].root = true; k--; }
  return parts;
}
/** True for the characters of a word that belong to its root. */
export function rootChars(ar, root) {
  const on = letters(ar, root).flatMap(p => Array(p.text.length).fill(p.root));
  return i => on[i];
}
/** The pieces a word is built from. Added letters next to each other are one piece. A doubled root letter counts as added. */
export function pieces(ar, root) {
  const out = [];
  letters(ar, root).forEach(p => {
    const added = !p.root || p.text.includes(SHADDA);
    if (!p.root && out.at(-1)?.extra) out.at(-1).text += p.text; else out.push({ text: p.text, added, extra: !p.root });
  });
  return out.map(({ text, added, extra }, i) => ({ text: extra && i < out.length - 1 ? stretch(text) : text, added }));
}
/** A piece that joins the next letter ends in a line, like مَـ. */
const stretch = s => (JOINS_NEXT.test([...s].filter(c => !MARK.test(c)).at(-1)) ? s + 'ـ' : s);

// ---------- The data ----------

/** Look-ups for the file as it was read. */
export function index(data) {
  const patterns = data.patterns.filter(p => !p.extra), byShape = new Map(data.patterns.map(p => [p.ar, p]));
  return { roots: data.roots, patterns, byId: new Map(patterns.map(p => [p.id, p])), byShape };
}
/** The pattern that explains a word, if its meaning really follows from one. */
export function patternOf(d, w) {
  const p = w.pattern && !w.odd && d.byShape.get(w.pattern);
  return p && p.branch === w.branch ? p : null;
}

// ---------- Growing a tree ----------

export const onBranch = (root, b) => root.words.filter(w => w.branch === b);
export const grownOf = (words, got) => words.filter(w => got[w.id]);
export const isComplete = (root, got) => root.words.every(w => got[w.id]);
/** A root counts as learned once all its common words are on the tree. Rare ones don't hold it back. */
export const isLearned = (root, got) => root.words.every(w => w.rare || got[w.id]);
/** Words that can grow now. Rare ones wait until the root is learned. */
export const ready = (root, got) => root.words.filter(w => !got[w.id] && (!w.rare || isLearned(root, got)));

const alike = (a, b) => a.en === b.en || (a.alike && a.alike === b.alike);
/** The right word among others from the same root, never two that mean almost the same. */
export function choices(root, word, n, rand = Math.random) {
  const out = [word];
  for (const w of shuffle(root.words, rand)) if (out.length < n && !out.some(o => o.id === w.id || alike(o, w))) out.push(w);
  return shuffle(out, rand);
}

const NAME_OF = { 'فَعَّلَ': 'تَفْعيل', 'فاعَلَ': 'مُفاعَلة', 'أَفْعَلَ': 'إِفْعال', 'تَفَعَّلَ': 'تَفَعُّل', 'تَفاعَلَ': 'تَفاعُل', 'اِنْفَعَلَ': 'اِنْفِعال', 'اِفْتَعَلَ': 'اِفْتِعال', 'اِسْتَفْعَلَ': 'اِسْتِفْعال' };
/** Three actions with their names, such as to learn and learning, from words already grown. This root's come first. */
export function actionPairs(d, root, got, rand = Math.random) {
  const all = r => r.words.filter(w => got[w.id] && w.branch === 'actions' && NAME_OF[w.pattern])
    .map(v => [v, r.words.find(w => got[w.id] && w.branch === 'ideas' && w.pattern === NAME_OF[v.pattern])]).filter(p => p[1]);
  const pairs = [...shuffle(all(root), rand), ...shuffle(d.roots.filter(r => r.id !== root.id).flatMap(all), rand)].slice(0, 3);
  return pairs.length === 3 ? pairs : null;
}
/** Two grown words from this branch and two from another, to sort. */
export function sorting(d, root, b, got, rand = Math.random) {
  const pool = [root, ...shuffle(d.roots.filter(r => r.id !== root.id), rand)].map(r => shuffle(grownOf(r.words, got), rand)).flat();
  const two = x => pool.filter(w => w.branch === x).slice(0, 2);
  const other = shuffle(BRANCHES.filter(x => x !== b), rand).find(x => two(x).length === 2);
  return other && two(b).length === 2 ? { branches: BRANCHES.filter(x => x === b || x === other), words: shuffle([...two(b), ...two(other)], rand) } : null;
}

// ---------- Working a word out ----------

/** The letters of a word as they look inside it, with the lines that join them. */
export function joined(ar, root) {
  let before = false;
  return letters(ar, root).map((p, i, all) => {
    const next = i < all.length - 1 && JOINS_NEXT.test(p.text[0]) && all[i + 1].text[0] !== 'ء';
    const text = (before && p.text[0] !== 'ء' ? 'ـ' : '') + p.text + (next ? 'ـ' : '');
    before = next;
    return { ...p, text };
  });
}
/** What was added to the root, and where: [[0, 'مَ'], [2, 'و']] for مَكْتوب. Place 0 is before the first root letter, 3 is after the last. */
export function added(ar, root) {
  const out = [];
  let at = 0, open = false;
  for (const p of letters(ar, root)) {
    if (p.root) { at++; open = false; } else if (open) out.at(-1)[1] += p.text; else { out.push([at, p.text]); open = true; }
  }
  return out;
}
const same = (a, b) => a.length === b.length && a.every(([at, s]) => b.some(x => x[0] === at && x[1] === s));
/** The word of this root that has exactly these pieces, if there is one. */
export const madeWith = (root, list) => root.words.find(w => !hasDouble(w, root) && same(added(w.ar, root.letters), list));
const hasDouble = (w, root) => letters(w.ar, root.letters).some(p => p.root && p.text.includes(SHADDA));

/** Two words that show the same pattern in other roots, ones already solved first. */
export function alikeIn(d, root, w, got = {}, rand = Math.random) {
  const all = d.roots.filter(r => r.id !== root.id).flatMap(r => r.words.filter(x => x.pattern === w.pattern && x.en !== w.en && !x.rare && patternOf(d, x)).map(x => ({ ar: x.ar, en: x.en, letters: r.letters, known: !!got[x.id] })));
  for (const e of patternOf(d, w)?.examples || []) if (e.en !== w.en && e.letters.join() !== root.letters.join() && !all.some(x => x.ar === e.ar)) all.push(e);
  const out = [];
  for (const x of shuffle(all, rand).sort((a, b) => !!b.known - !!a.known)) if (out.length < 2 && !out.some(o => o.en === x.en)) out.push(x);
  return out;
}
/** Can be worked out: something was added to the root, and what it means follows from that. */
export const canSolve = (d, root, w) => !!patternOf(d, w) && added(w.ar, root.letters).length > 0 && alikeIn(d, root, w).length === 2;
/** Can be built from pieces: all that was added is a piece, and no other word is made with the same ones. */
export function canBuild(root, w) {
  const list = added(w.ar, root.letters);
  return list.length > 0 && list.length < 3 && !hasDouble(w, root) && root.words.every(x => x.id === w.id || hasDouble(x, root) || !same(added(x.ar, root.letters), list));
}
/** Can be asked with the root missing: two more roots to choose from, best ones that also follow the pattern. */
export function rootChoices(d, root, w, got = {}, rand = Math.random) {
  const follows = r => r.words.find(x => x.pattern === w.pattern && patternOf(d, x));
  const others = shuffle(d.roots.filter(r => r.id !== root.id && !r.words.some(x => x.en === w.en)), rand).sort((a, b) => rank(b) - rank(a));
  function rank(r) { const x = follows(r); return x ? (got[x.id] ? 2 : 1) : 0; }
  return shuffle([root, ...others.slice(0, 2)], rand).map(r => ({ root: r, word: follows(r) || null }));
}

const PIECES = ['ا', 'مَ', 'مُ', 'و', 'ي', 'ة', 'تَ', 'اِنْ', 'اِسْتَ'], bare = s => [...s].filter(c => !MARK.test(c)).join('');
/** The pieces to choose from: the right ones and others, up to four. */
export function tray(root, w, rand = Math.random) {
  const right = added(w.ar, root.letters).map(x => x[1]);
  const wrong = shuffle(PIECES.filter(p => !right.some(r => bare(r) === bare(p))), rand);
  return shuffle([...right, ...wrong.slice(0, 4 - right.length)], rand);
}
/** How a piece looks when it is not in a word yet. */
export const loose = s => stretch(s);

const SHORT = { maf3uul: ['what it’s done to', 'ما يقع عليه الفعل'], x6: ['what it’s done to', 'ما يقع عليه الفعل'], mif3aal: ['a tool', 'أداة'], fa33aala: ['a machine or device', 'آلة أو جهاز'], fi3aala: ['a craft or a skill', 'حرفة أو مهارة'], fa3iil: ['a quality', 'صفة'], people: ['a person', 'شخص'], places: ['a place', 'مكان'], ideas: ['the name of the action', 'اسم الفعل'] };
/** What a pattern makes, in a few words, in English and Arabic. */
export const shortOf = p => SHORT[p.id] || SHORT[p.branch] || [p.en, p.arMeaning];
// Actions whose meanings are close, so they are never offered together.
const KIN = { fa33ala: 1, af3ala: 1, faa3ala: 2, tafaa3ala: 2, tafa33ala: 3, infa3ala: 3, ifta3ala: 3, istaf3ala: 4 };
/** What the pattern makes, among two other answers that are clearly something else. */
export function clueChoices(d, p, rand = Math.random) {
  const out = [p], used = x => out.some(o => shortOf(o)[0] === shortOf(x)[0]);
  const verb = p.branch === 'actions' && shuffle(d.patterns.filter(x => KIN[x.id] && KIN[x.id] !== KIN[p.id]), rand)[0];
  if (verb) out.push(verb);
  for (const x of shuffle(d.patterns, rand)) if (out.length < 3 && x.branch !== 'actions' && !out.some(o => o.branch === x.branch) && !used(x)) out.push(x);
  return shuffle(out, rand);
}

// ---------- Rounds ----------

export const ROUND = 5, OPEN_MIXED = 3, AGAIN_DAYS = 3;
/** The day a missed word comes back. */
export const backOn = time => { const d = new Date(time); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + AGAIN_DAYS); };
const find = (d, id) => { for (const root of d.roots) for (const w of root.words) if (w.id === id) return { root, w }; return null; };
/** Missed words whose day has come, the oldest first. */
export const dueWords = (d, misses, now = Date.now()) => Object.entries(misses).filter(([, time]) => backOn(time) <= now).sort((a, b) => a[1] - b[1]).map(([id]) => find(d, id)).filter(Boolean);

/** The ways a word can be asked. Those with nothing added, or whose meaning has moved, are picked from a few words. */
const ways = (d, { root, w }, mixed) => {
  const list = [canSolve(d, root, w) && 'solve', canBuild(root, w) && 'build', mixed && patternOf(d, w) && added(w.ar, root.letters).length && 'pick'].filter(Boolean);
  return list.length ? list : ['choose'];
};
/** Give each word a way to be asked, so a round has some of each. */
function plan(d, list, mixed) {
  const n = { solve: 0, build: 0, pick: 0, choose: 0 };
  return list.map(x => { const kind = ways(d, x, mixed).sort((a, b) => n[a] - n[b])[0]; n[kind]++; return { ...x, kind }; });
}
/** Five words of one root, with up to two missed ones first. Solved words fill the round when few are left. */
export function oneRoot(d, root, { words: got, misses = {} }, now = Date.now(), rand = Math.random) {
  const back = dueWords(d, misses, now).slice(0, 2).map(x => ({ ...x, back: true })), used = new Set(back.map(x => x.w.id));
  const free = list => shuffle(list.filter(w => !used.has(w.id)), rand);
  // Each branch starts with its most common words, so those come first
  const place = w => root.words.filter(x => x.branch === w.branch).indexOf(w), easy = list => list.sort((a, b) => place(a) - place(b));
  const left = ready(root, got), fresh = free(easy(free(left.filter(w => !misses[w.id]))).slice(0, ROUND - back.length)), later = free(left.filter(w => misses[w.id])), old = free(root.words.filter(w => got[w.id]));
  return plan(d, [...back, ...[...fresh, ...later, ...old].slice(0, ROUND - back.length).map(w => ({ root, w }))]);
}
/** Five words from roots already learned: different roots and different patterns, as far as they go. */
export function mixedRoots(d, { words: got, misses = {} }, now = Date.now(), rand = Math.random) {
  const out = dueWords(d, misses, now).slice(0, 2).map(x => ({ ...x, back: true }));
  const pool = shuffle(d.roots.filter(r => isLearned(r, got)).flatMap(root => root.words.filter(w => got[w.id] && !misses[w.id] && patternOf(d, w) && added(w.ar, root.letters).length).map(w => ({ root, w }))), rand);
  const clash = [x => out.some(o => o.root === x.root || o.w.pattern === x.w.pattern), x => out.some(o => o.w.pattern === x.w.pattern), () => false];
  for (const no of clash) for (const x of pool) if (out.length < ROUND && !out.some(o => o.w.id === x.w.id) && !no(x)) out.push(x);
  return plan(d, out, true);
}

const senses = s => clean(s).toLowerCase().replace(/\(.*?\)/g, '').split(/[,/;]/).map(x => x.trim().replace(/^(to|an?|the) /, '')).filter(Boolean);
/** Words of the trees that are already on the person's own list: the same Arabic and one meaning in common. */
export function ownWords(d, list) {
  const mine = new Map();
  for (const w of list) if (w.en && w.ar) for (const a of w.ar.split(/[,/،]/)) { const k = fold(clean(a)); if (k) mine.set(k, [...(mine.get(k) || []), ...senses(w.en)]); }
  return d.roots.flatMap(r => r.words).filter(w => mine.get(fold(w.ar))?.some(m => senses(w.en).includes(m)));
}

// ---------- Learning the patterns ----------

const DAY = 864e5, SPAN = [3, 7, 21];
/** A pattern fades when it hasn't been used for a while. Each good review makes it last longer. */
export const isFading = (p, now = Date.now()) => !!p && now - p[1] > SPAN[p[0] - 1] * DAY;
export const reviewed = (p, ok, now = Date.now()) => [ok ? Math.min(SPAN.length, (p?.[0] || 0) + 1) : 1, now];

/** A new root to try a pattern on: what to make, and two other words of the root. */
export function tryOut(d, p, rand = Math.random) {
  if (p.try) return { word: p.try, letters: p.try.letters, root: p.try.root, options: shuffle([p.try.ar, ...p.try.wrong], rand) };
  const shown = new Set(p.examples.map(e => e.ar));
  const all = d.roots.flatMap(root => root.words.filter(w => w.pattern === p.ar && !w.rare && !shown.has(w.ar) && patternOf(d, w)).map(word => ({ root, word })));
  const { root, word } = shuffle(all, rand)[0];
  return { word, letters: root.letters, root, options: choices(root, word, 3, rand).map(w => w.ar) };
}
/** What a pattern makes, among two other meanings. */
export function meanings(d, p, rand = Math.random) {
  const out = [p];
  for (const x of shuffle(d.patterns, rand)) if (out.length < 3 && x.branch !== p.branch && !out.some(o => o.branch === x.branch)) out.push(x);
  return shuffle(out, rand);
}

// ---------- Saving ----------

export const NOTHING = { words: {}, patterns: {}, misses: {} };
/** Progress from a backup file, without anything that isn't progress. */
export function readTrees(x) {
  const time = v => Number.isFinite(v) && v > 0;
  const keep = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => ok(v)));
  return { words: keep(x?.words, time), misses: keep(x?.misses, time), patterns: keep(x?.patterns, v => Array.isArray(v) && v.length === 2 && [1, 2, 3].includes(v[0]) && time(v[1])) };
}
/** Both together. Nothing that has grown is lost. */
export function joinTrees(a, b) {
  const patterns = { ...a.patterns };
  for (const [id, p] of Object.entries(b.patterns)) if (!patterns[id] || p[1] > patterns[id][1]) patterns[id] = p;
  return { words: { ...b.words, ...a.words }, misses: { ...b.misses, ...a.misses }, patterns };
}
export const hasTrees = x => !!(Object.keys(x.words).length || Object.keys(x.patterns).length);
