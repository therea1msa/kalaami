// Level up, the rules: which words can be asked about, and the questions for one round. No screen code here.
import { shuffle } from './logic.js';

export const DIALECTS = ['sudanese', 'egyptian', 'levantine', 'gulf', 'iraqi'];
export const FORMAL = ['standard', 'news', 'official'];
export const isDialect = w => DIALECTS.includes(w.place);

/** Words said in only one of the places. The others have no single right answer. */
const single = words => words.filter(w => words.filter(x => x.ar === w.ar).length === 1);

/** Which dialect says it this way? Up to four places, and only one of them is right. */
export function who(set, w) {
  const others = set.words.filter(x => isDialect(x) && x.ar !== w.ar).map(x => x.place);
  return { kind: 'who', id: `${set.id}.${w.place}`, show: w.ar, right: w.place, options: shuffle([w.place, ...shuffle(others).slice(0, 3)]) };
}

/** How is it said there? The right word, with two words from dialects. */
export function formal(set, w) {
  const casual = [...new Set(set.words.filter(x => isDialect(x) && x.ar !== w.ar).map(x => x.ar))];
  const from = set.words.find(x => isDialect(x) && x.ar !== w.ar);
  const wrong = shuffle(casual.filter(a => a !== from?.ar)).slice(0, 2);
  return from && wrong.length ? { kind: 'formal', id: `${set.id}.${w.place}`, place: w.place, from, right: w.ar, options: shuffle([w.ar, ...wrong]) } : null;
}

/** Three words and the places they belong to. */
export function pairs(set) {
  const all = single(set.words), some = shuffle(all.filter(isDialect)).slice(0, 2), one = shuffle(all.filter(w => !isDialect(w))).slice(0, 1);
  const list = [...some, ...one];
  return list.length === 3 ? list : null;
}

/** One round: dialects first, then the formal words, then the matching game. */
export function round(set) {
  const one = single(set.words), asks = shuffle(one.filter(isDialect)).slice(0, 3).map(w => who(set, w)).filter(q => q.options.length > 1);
  const rest = one.filter(w => !isDialect(w)).map(w => formal(set, w)).filter(Boolean);
  const match = pairs(set);
  return [...asks, ...rest, ...(match ? [{ kind: 'match', pairs: match }] : [])];
}

export const canPlay = set => round(set).length > 1;
/** Every question a set can ask, by id, so progress means the same thing each time. */
export const goals = set => single(set.words).filter(w => isDialect(w) ? who(set, w).options.length > 1 : formal(set, w)).map(w => `${set.id}.${w.place}`);

const PLACE = /^[a-z-]+\.[a-z]+$/;
export const readLevel = v => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, n]) => PLACE.test(k) && Number.isFinite(n)));
export const joinLevel = (a = {}, b = {}) => ({ ...b, ...a });
