// The rules of the word patterns game, with no screen or storage code, so they can be tested with node.
// Words and patterns come from data/roots.json. Progress is kept by their ids, so the same progress keeps
// working when roots are added, or when they come from somewhere else than the app itself.
import { shuffle } from './logic.js';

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
/** Words that can grow now. Rare ones wait until every common word of the root is on the tree. */
export function ready(root, b, got) {
  const left = onBranch(root, b).filter(w => !got[w.id]);
  return root.words.some(w => !w.rare && !got[w.id]) ? left.filter(w => !w.rare) : left;
}
export const nextBranch = (root, got) => BRANCHES.find(b => ready(root, b, got).length);
/** A few words at a time, without leaving one or two for the end. */
export function sitting(root, b, got) {
  const all = ready(root, b, got);
  return all.slice(0, all.length > 5 && all.length < 8 ? Math.ceil(all.length / 2) : 5);
}

const alike = (a, b) => a.en === b.en || (a.alike && a.alike === b.alike);
/** The right word among others from the same root, never two that mean almost the same. */
export function choices(root, word, n, rand = Math.random) {
  const out = [word];
  for (const w of shuffle(root.words, rand)) if (out.length < n && !out.some(o => o.id === w.id || alike(o, w))) out.push(w);
  return shuffle(out, rand);
}

const STARTS = { actions: ['تَ', 'اِنْ', 'اِسْتَ', 'أَ'], other: ['مَ', 'مِ', 'مُ', 'تَ', 'إِ', 'اِسْتِ', 'مُسْتَ'] };
/** "Finish the word": its first piece is missing. Null when the word doesn't start with a piece we ask about. */
export function missingPiece(root, word, rand = Math.random) {
  const all = letters(word.ar, root.letters), at = all.findIndex(p => p.root);
  const start = all.slice(0, at).map(p => p.text).join(''), rest = word.ar.slice(start.length);
  const list = STARTS[word.branch === 'actions' ? 'actions' : 'other'];
  if (!list.includes(start)) return null;
  const real = new Set(root.words.map(w => w.ar));
  const wrong = shuffle(list.filter(s => s !== start && !real.has(s + rest)), rand).slice(0, 2);
  if (wrong.length < 2) return null;
  return { right: stretch(start), options: shuffle([start, ...wrong], rand).map(stretch), rest: pieces(word.ar, root.letters).slice(1) };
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
/** Words not met yet whose pattern gives them away, each with a word that shows the same pattern. */
export function guesses(d, got, n = 5, rand = Math.random) {
  const out = [];
  for (const root of shuffle(d.roots, rand)) {
    if (out.length === n) break;
    const word = shuffle(root.words.filter(w => !got[w.id] && !w.rare && w.branch !== 'actions' && patternOf(d, w)), rand)
      .find(w => !out.some(o => o.word.pattern === w.pattern) && patternOf(d, w).examples?.some(e => e.en !== w.en));
    if (!word) continue;
    const known = d.roots.filter(r => r.id !== root.id).flatMap(r => r.words.filter(w => got[w.id] && w.pattern === word.pattern && w.en !== word.en && patternOf(d, w)).map(w => ({ ...w, letters: r.letters })));
    out.push({ root, word, known: shuffle(known, rand)[0] || patternOf(d, word).examples.find(e => e.en !== word.en), options: choices(root, word, 3, rand) });
  }
  return out;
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

export const NOTHING = { words: {}, patterns: {} };
/** Progress from a backup file, without anything that isn't progress. */
export function readTrees(x) {
  const time = v => Number.isFinite(v) && v > 0;
  const keep = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => ok(v)));
  return { words: keep(x?.words, time), patterns: keep(x?.patterns, v => Array.isArray(v) && v.length === 2 && [1, 2, 3].includes(v[0]) && time(v[1])) };
}
/** Both together. Nothing that has grown is lost. */
export function joinTrees(a, b) {
  const patterns = { ...a.patterns };
  for (const [id, p] of Object.entries(b.patterns)) if (!patterns[id] || p[1] > patterns[id][1]) patterns[id] = p;
  return { words: { ...b.words, ...a.words }, patterns };
}
export const hasTrees = x => !!(Object.keys(x.words).length || Object.keys(x.patterns).length);
