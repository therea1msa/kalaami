// Where the word patterns game gets its roots and patterns. Today that is a file inside the app, which also works
// offline. A server could take its place here: the rest of the game only sees the result, and progress is kept by id.
import { index } from './trees.js';

let data;
export function loadRoots() {
  data ??= fetch('data/roots.json').then(r => { if (!r.ok) throw new Error('No roots'); return r.json(); }).then(index);
  data.catch(() => { data = null; }); // try again next time
  return data;
}
