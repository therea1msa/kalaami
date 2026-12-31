// Level up, the rules: which words can be asked about, and the questions for one round. No screen code here.
import { shuffle } from './logic.js';

export const DIALECTS = ['sudanese', 'egyptian', 'levantine', 'gulf'];
export const FORMAL = ['standard', 'news', 'official'];
export const isDialect = w => DIALECTS.includes(w.place);

/** Sudanese is the side the player already knows. Questions start from it and never ask for it. */
export const HOME = 'sudanese';
export const known = set => set.words.find(w => w.place === HOME);

/** How is it said there? The right word, with up to two from other dialects. Nothing to ask when it's the same word at home. */
export function ask(set, w) {
  if (w.place === HOME || w.ar === known(set)?.ar) return null;
  const others = [...new Set(set.words.filter(x => isDialect(x) && x.place !== HOME && x.ar !== w.ar && !w.also?.includes(x.ar)).map(x => x.ar))];
  const wrong = shuffle(others).slice(0, 2);
  return wrong.length ? { kind: 'ask', id: `${set.id}.${w.place}`, place: w.place, right: w.ar, options: shuffle([w.ar, ...wrong]) } : null;
}

/** Three words and the places they belong to, each said in one place only. */
export function pairs(set) {
  const all = set.words.filter(w => w.place !== HOME && set.words.filter(x => x.ar === w.ar || x.also?.includes(w.ar)).length === 1);
  const list = [...shuffle(all.filter(isDialect)).slice(0, 2), ...shuffle(all.filter(w => !isDialect(w))).slice(0, 1)];
  return list.length === 3 ? list : null;
}

const asks = set => set.words.map(w => ask(set, w)).filter(Boolean);
/** One round: the dialects first, then the formal words, then the matching game. */
export function round(set) {
  const all = asks(set), here = q => DIALECTS.includes(q.place), match = pairs(set);
  return [...shuffle(all.filter(here)), ...all.filter(q => !here(q)), ...(match ? [{ kind: 'match', pairs: match }] : [])];
}

export const canPlay = set => round(set).length > 1;
/** Every question a set can ask, by id, so progress means the same thing each time. */
export const goals = set => asks(set).map(q => q.id);

const PLACE = /^[a-z-]+\.[a-z]+$/;
export const readLevel = v => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, n]) => PLACE.test(k) && Number.isFinite(n)));
export const joinLevel = (a = {}, b = {}) => ({ ...b, ...a });
