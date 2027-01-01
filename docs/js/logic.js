// Pure rules with no screen or storage code, so they can be tested with node.
import { NOTHING, readTrees } from './trees.js';
import { readLevel } from './levels.js';
import { readPieces } from './letters.js';

// Arabic vowel marks, the stretching line, and invisible direction characters.
const MARK = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/;
const MARKS = new RegExp(MARK.source, 'g');
const AR = /[\u0621-\u064A\u066E-\u06D3]/;
const LATIN = /[A-Za-z\u00C0-\u024F]/;

export const clean = s => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
export const isComplete = w => !!(w.en && w.ar);
export const script = s => (AR.test(s) ? (LATIN.test(s) ? 'mixed' : 'ar') : LATIN.test(s) ? 'en' : '');

/** Loose form of one character: no marks, no hamza, no capitals. */
function foldChar(c) {
  if (MARK.test(c)) return '';
  const d = (c.normalize('NFD')[0] || '').toLowerCase()[0] || '';
  return d === 'ى' ? 'ي' : d === 'ة' ? 'ه' : d === '’' || d === '‘' ? "'" : d;
}
export const fold = s => Array.from({ length: s.length }, (_, i) => foldChar(s[i])).join('');

/** Where `query` sits inside `text`, as [start, end], ignoring marks and capitals. Null if absent. */
export function findIn(text, query) {
  const q = fold(clean(query));
  if (!q) return null;
  let folded = '';
  const at = [];
  for (let i = 0; i < text.length; i++) {
    const f = foldChar(text[i]);
    if (f) { folded += f; at.push(i); }
  }
  const s = folded.indexOf(q);
  if (s < 0) return null;
  let end = at[s + q.length - 1] + 1;
  while (end < text.length && MARK.test(text[end])) end++;
  return [at[s], end];
}

export const pairKey = w => fold(clean(w.en)) + '\n' + fold(clean(w.ar));

/** The word already on the list that a new entry would repeat, if any. */
export function findDuplicate(words, en, ar) {
  const e = fold(clean(en)), a = fold(clean(ar));
  // The same English with different Arabic is normal (two words, one meaning), so Arabic decides.
  return words.find(w => (a ? fold(clean(w.ar)) === a : fold(clean(w.en)) === e)) || null;
}

// ---------- Type it ----------

/** Lower case, no marks, flags or punctuation. Keeps hamza, so small differences can be pointed out. */
const norm = s => s.normalize('NFC').replace(MARKS, '').replace(/['’‘]/g, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const noArticle = s => s.replace(/^(to|an?|the) (?=.)/, '');

/** Every answer that counts for a word: brackets are optional, and either side of a slash is enough. */
export function answers(text) {
  let without = text, prev;
  do { prev = without; without = without.replace(/\([^()]*\)/g, ' '); } while (without !== prev);
  const out = new Set();
  const add = s => { const n = norm(s); if (n) out.add(n); };
  for (const v of [without, text.replace(/[()]/g, '')]) {
    const parts = v.split('/').map(p => p.trim());
    parts.forEach((p, i) => {
      const letters = norm(p);
      // "رصاصة/ات" means the ending changes, so the ending is not an answer by itself.
      if (i && /^(ة|ات|ي|ين|ون)$/.test(letters)) add(norm(parts[0]).replace(/ة$/, '') + letters);
      else add(p);
    });
    if (parts.length > 1) add(v);
  }
  if (!out.size) out.add(norm(text) || clean(text));
  return [...out];
}

/** Compare letter by letter: which typed letters are wrong, and which answer letters are missing. */
function align(typed, answer) {
  const t = [];
  for (let i = 0; i < typed.length; i++) if (!MARK.test(typed[i])) t.push([typed[i].toLowerCase(), i]);
  const n = t.length, m = answer.length;
  const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    d[i][j] = Math.min(d[i - 1][j - 1] + (t[i - 1][0] === answer[j - 1] ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
  const wrong = [], missing = [];
  let i = n, j = m;
  while (i || j) {
    const same = i && j && t[i - 1][0] === answer[j - 1];
    if (i && j && d[i][j] === d[i - 1][j - 1] + (same ? 0 : 1)) { if (!same) wrong.unshift(t[i - 1][1]); i--; j--; }
    else if (i && d[i][j] === d[i - 1][j] + 1) wrong.unshift(t[--i][1]);
    else missing.unshift(--j);
  }
  return { distance: d[n][m], wrong, missing };
}

/**
 * Check what was typed against the word, plus other words that share the same prompt.
 * result: 'correct', 'close' (right, but hamza or a similar letter differs) or 'miss'.
 */
export function checkAnswer(typed, target, alsoRight = []) {
  const raw = clean(typed), t = noArticle(norm(raw));
  let close = null;
  for (const text of [target, ...alsoRight]) for (const a of answers(text)) {
    if (noArticle(a) === t) return { result: 'correct', text, wrong: [], missing: [] };
    if (!close && fold(noArticle(a)) === fold(t)) close = { result: 'close', text, a };
  }
  const options = close ? [close.a] : answers(target);
  const best = options.map(a => ({ a, ...align(raw, a) })).sort((x, y) => x.distance - y.distance)[0];
  const text = close ? close.text : target;
  // Missing letters can only be shown when the answer on screen is letter for letter the one compared.
  const shown = text.toLowerCase() === best.a;
  return { result: close ? 'close' : 'miss', text, wrong: best.wrong, missing: shown ? best.missing : [] };
}

// ---------- Rounds ----------

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Words for one round. The ones practiced longest ago come up first, so the whole list gets a turn. */
export function pickRound(words, size, rand = Math.random) {
  const pool = shuffle(words, rand).sort((a, b) => (a.seen || 0) - (b.seen || 0));
  return shuffle(pool.slice(0, size), rand);
}

/** True when a card of one word could also be a right match for the other. */
export function clash(a, b) {
  const hit = k => {
    const set = new Set(answers(a[k]).map(x => fold(noArticle(x))));
    return answers(b[k]).some(x => set.has(fold(noArticle(x))));
  };
  return hit('en') || hit('ar');
}

export function makeBoards(words, size = 6) {
  const boards = [];
  for (const w of words) {
    const board = boards.find(b => b.length < size && !b.some(x => clash(x, w)));
    if (board) board.push(w); else boards.push([w]);
  }
  return boards;
}

// ---------- Tricky words ----------

const TRIES = 6;
export const misses = w => (w.tries || '').split('0').length - 1;
/** Missed at least twice, and at least half the time, over the last few tries. Right answers bring a word back off. */
export const isTricky = w => misses(w) >= 2 && misses(w) * 2 >= w.tries.length;

/** The word after one more try. Becoming tricky also marks it; the mark then stays until it is tapped off. */
export function tried(w, ok, today = dayKey()) {
  const next = { ...w, tries: ((w.tries || '') + (ok ? 1 : 0)).slice(-TRIES), ...climb(w, ok, today) };
  if (isTricky(next) && !isTricky(w)) next.marked = true;
  return next;
}

// ---------- Mastered words ----------

const STREAK = 5, DAYS = 3;
/** The date on this phone, such as 2026-12-31. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Right answers in a row, and on how many different days. One miss starts both over. */
const climb = (w, ok, today) => (ok ? { streak: Math.min(STREAK, (w.streak || 0) + 1), days: Math.min(DAYS, (w.days || 0) + (w.day === today ? 0 : 1)), day: today } : { streak: 0, days: 0, day: '' });
/** Right 5 times in a row, over at least 3 different days. */
export const isMastered = w => w.streak >= STREAK && w.days >= DAYS;

/** Marked for more practice, but mastered since. The star waits for you to take it off. */
export const isReady = w => !!w.marked && isMastered(w);

export const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ---------- Backup ----------

/** The app's first name marks every backup file. It stays, so backups from any version open in any other. */
const MADE_BY = 'kalaaMi';
export function makeBackup(words, best = {}, now = new Date(), sets = [], trees = NOTHING, level = {}, pieces = {}) {
  return JSON.stringify({
    app: MADE_BY, format: 1, savedAt: now.toISOString(), best, sets, trees, level, pieces,
    words: words.map(({ order, ...w }) => w), // newest first, so the order is the order in the file
  }, null, 1);
}

/** Read a backup file. Throws if it is something else. */
export function readBackup(text) {
  const d = JSON.parse(String(text).replace(/^\uFEFF/, ''));
  if (d?.app !== MADE_BY || !Array.isArray(d.words)) throw new Error('Not a kalaaMayn backup');
  if (d.format > 1) throw new Error('Made by a newer kalaaMayn');
  const sets = (Array.isArray(d.sets) ? d.sets : []).filter(s => typeof s?.id === 'string' && s.id && clean(s.name))
    .map(s => ({ id: s.id, name: clean(s.name), ...(typeof s.idea === 'string' && { idea: s.idea }) }));
  const known = new Set(sets.map(s => s.id));
  const words = d.words.filter(w => w && typeof w === 'object')
    .map(({ sets: inSets, tries, streak, days, day, ...w }) => ({
      ...w, id: typeof w.id === 'string' ? w.id : '', en: clean(w.en), ar: clean(w.ar), marked: !!w.marked,
      ...(/^[01]{1,6}$/.test(tries) && { tries }),
      ...(streak >= 1 && days >= 1 && /^\d{4}-\d\d-\d\d$/.test(day) && { streak: Math.min(STREAK, Math.floor(streak)), days: Math.min(DAYS, Math.floor(days)), day }), ...(Array.isArray(inSets) && { sets: inSets.filter(id => known.has(id)) }),
    }))
    .filter(w => w.en || w.ar);
  const best = {};
  for (const [k, v] of Object.entries(d.best || {})) if (/^\d+$/.test(k) && v > 0) best[k] = v;
  return { words, best, sets, trees: readTrees(d.trees), level: readLevel(d.level), pieces: readPieces(d.pieces), savedAt: isNaN(Date.parse(d.savedAt)) ? null : new Date(d.savedAt) };
}

/** Words in the backup that are not on the list, by id or by both sides being the same. */
export function missingFrom(current, backup) {
  const ids = new Set(current.map(w => w.id)), keys = new Set(current.map(pairKey));
  return backup.filter(w => {
    const k = pairKey(w);
    if ((w.id && ids.has(w.id)) || keys.has(k)) return false;
    keys.add(k);
    return true;
  });
}

/** Bring subsets from a backup next to the ones here. The same name means the same subset. */
export function joinSets(mine, theirs) {
  const sets = [...mine], to = {};
  for (const s of theirs) {
    const same = sets.find(x => x.id === s.id || (x.idea && x.idea === s.idea) || fold(x.name) === fold(s.name));
    if (!same) sets.push(s);
    to[s.id] = (same || s).id;
  }
  return { sets, to };
}

// ---------- Text on screen ----------

export const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/** Text that may wrap between words, or after a slash, but never inside a word, a hyphenated one included. */
export const breakable = s => s.split(' ').map(word => word.split(/(?<=\/)(?=.)/).map(p => `<span class="nb">${esc(p)}</span>`).join('<wbr>')).join(' ');

const JOINS_NEXT = /[ئبتثجحخسشصضطظعغفقكلمنهيـ]/;
/** Wrap parts of a word in a tag. Safari can break joined Arabic letters at a tag, so joiners keep them connected. */
export function wrapParts(text, isMarked, cls) {
  let out = '', open = false;
  for (let i = 0; i < text.length; i++) {
    const on = !!isMarked(i);
    if (on !== open) {
      let p = i - 1;
      while (p >= 0 && MARK.test(text[p])) p--;
      const j = p >= 0 && JOINS_NEXT.test(text[p]) && AR.test(text[i]) && text[i] !== 'ء' ? '\u200D' : '';
      out += j + (on ? `<span class="${cls}">` : '</span>') + j;
      open = on;
    }
    out += esc(text[i]);
  }
  return out + (open ? '</span>' : '');
}
