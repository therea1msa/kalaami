// The rules of the Calligraphy game.
import { shuffle } from './logic.js';

// Letters that look alike, so a choice takes a real look at the stroke.
const ALIKE = ['بتثن', 'جحخ', 'دذرزو', 'سشصض', 'طظكل', 'عغحء', 'فقوم', 'اأإل', 'هةمو', 'يىنب', 'كلاد'];
// Never offered together: on a calligraphy piece either one could be right.
const SAME = ['اأإ', 'يى', 'هة'];
const ALL = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];

/** The right letter and three others, the look-alikes first. */
export function letterChoices(right, rand = Math.random) {
  const same = c => c === right || SAME.some(g => g.includes(c) && g.includes(right));
  const near = shuffle([...new Set(ALIKE.filter(g => g.includes(right)).join(''))].filter(c => !same(c)), rand);
  const out = [];
  for (const c of [...near, ...shuffle(ALL, rand)]) {
    if (out.length === 3) break;
    if (!same(c) && !out.includes(c) && !out.some(o => SAME.some(g => g.includes(c) && g.includes(o)))) out.push(c);
  }
  return shuffle([right, ...out], rand);
}

/** In the first half you name each letter. After that, every other letter is one you find in the piece. */
export const isFind = (i, total) => i >= total / 2 && (i - Math.ceil(total / 2)) % 2 === 1;

export const readPieces = v => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, n]) => /^[a-z][a-z-]*$/.test(k) && Number.isFinite(n)));
