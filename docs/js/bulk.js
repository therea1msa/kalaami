// Bulk Add: rows of split boxes. Type one language all the way down, then the other.
import { state, change, set, newWord, topOrder } from './store.js';
import { clean, isComplete, pairKey } from './logic.js';
import { icon } from './art.js';
import { $, $$, screen, layer, actions, show, nav, plural, toast, openLayer, closeLayer, dragClose } from './ui.js';
import { splitBox } from './words.js';

const NAMES = { en: 'English', ar: 'Arabic' };
let rows, column;

export function bulk() {
  rows = (state.settings.bulk || []).filter(r => r.en || r.ar);
  rows.push({ en: '', ar: '' });
  column = 'en';
  show(`<div class="bulk"><div class="bar-top"><button data-do="cancel">Cancel</button><h2>Bulk Add</h2><span></span></div>
    <div class="cols"><button data-do="col" data-side="en">English<i></i></button><button data-do="col" data-side="ar">Arabic<i></i></button></div>
    <div class="scroll rows"></div>
    <footer><div class="b-typing"><button class="quiet" data-do="cross">${icon('up', 20)}<span></span></button><button class="main" data-do="done">Done</button></div>
    <div class="b-look"><p class="soft"></p><button class="main" data-do="add"></button></div></footer></div>`);
  rows.forEach(addRow);
  refresh();

  actions(screen, {
    cancel, add,
    done: () => document.activeElement.blur(),
    col: el => goTo(el.dataset.side),
    cross: () => goTo(column === 'en' ? 'ar' : 'en'),
  });
  screen.oninput = e => {
    const el = e.target.closest('.b-row');
    rows[index(el)][e.target.dataset.side] = e.target.value;
    keepSpare();
    refresh();
  };
  screen.onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    const i = index(e.target.closest('.b-row')) + 1;
    if (i < rows.length) focus(i, column); else e.target.blur();
  };
}

screen.addEventListener('focusin', e => {
  if (!e.target.closest('.b-row')) return;
  column = e.target.dataset.side;
  refresh();
});

const els = () => $$('.b-row', screen);
const index = el => els().indexOf(el);
const filled = r => clean(r.en) || clean(r.ar);

function addRow(r) {
  $('.rows', screen).insertAdjacentHTML('beforeend', `<div class="b-row">${splitBox('', r, 'next')}<p></p></div>`);
}

/** Always one empty row at the bottom. */
function keepSpare() {
  if (filled(rows.at(-1))) { const r = { en: '', ar: '' }; rows.push(r); addRow(r); }
}

function focus(i, side) {
  const input = $(`input[data-side=${side}]`, els()[i]);
  input.focus({ preventScroll: true });
  const see = () => input.isConnected && input.closest('.b-row').scrollIntoView({ block: 'nearest' });
  see(); setTimeout(see, 350);
}
function goTo(side) {
  // The first gap beside a word already typed, or else the first empty box.
  const gap = rows.findIndex(r => filled(r) && !clean(r[side]));
  focus(gap >= 0 ? gap : rows.findIndex(r => !clean(r[side])), side);
}

function sortOut() {
  const keys = new Set(state.words.map(pairKey)), out = { full: [], half: [], skipped: [] };
  for (const r of rows) {
    const w = { en: clean(r.en), ar: clean(r.ar) };
    if (!filled(w)) continue;
    const k = pairKey(w);
    if (keys.has(k)) out.skipped.push(r); else (isComplete(w) ? out.full : out.half).push(r);
    keys.add(k);
  }
  return out;
}

let saving;
function refresh() {
  const { full, half, skipped } = sortOut(), typing = document.activeElement?.closest?.('.b-row');
  const here = typing && rows[index(typing)];
  els().forEach((el, i) => {
    const r = rows[i], isHalf = half.includes(r) && r !== here && !typing;
    el.classList.toggle('half-done', isHalf);
    $('p', el).textContent = skipped.includes(r) && r !== here ? 'Already on your list, so it will be skipped'
      : isHalf ? `No ${clean(r.en) ? 'Arabic' : 'English'} yet, so it will go to Incomplete` : '';
  });
  $$('.cols button', screen).forEach(b => {
    $('i', b).textContent = rows.filter(r => clean(r[b.dataset.side])).length;
    b.classList.toggle('on', !!typing && b.dataset.side === column);
  });
  $('.b-typing span', screen).textContent = 'Go to ' + NAMES[column === 'en' ? 'ar' : 'en'];
  const n = full.length + half.length, count = [full.length && `${full.length} complete`, half.length && `${half.length} incomplete`, skipped.length && `${skipped.length} skipped`].filter(Boolean);
  $('.b-look p', screen).textContent = count.join(', ') || 'Fill one side all the way down, then the other.';
  const btn = $('.b-look .main', screen);
  btn.textContent = n ? `Add ${plural(n, 'word')}` : 'Add words';
  btn.disabled = !n;
  clearTimeout(saving);
  saving = setTimeout(keep, 400);
}
/** Unfinished rows are kept if the app closes. */
function keep() { clearTimeout(saving); set({ bulk: rows.filter(filled).map(r => ({ ...r })) }); }
export const bulkBlurred = () => { if ($('.bulk', screen)) refresh(); };
export const bulkHidden = () => { if ($('.bulk', screen)) keep(); };

function leave(fresh) { clearTimeout(saving); rows = []; set({ bulk: [] }); nav.go('words', fresh); }

function cancel() {
  document.activeElement.blur();
  const n = rows.filter(filled).length;
  if (!n) return leave();
  openLayer(`<div class="scrim" data-do="stay"></div><section class="sheet"><h2>Leave Bulk Add?</h2><p class="soft">${n === 1 ? 'The row you typed is' : `The ${n} rows you typed are`} not on your list yet.</p><button class="main" data-do="stay">Keep typing</button><button class="danger" data-do="drop">Throw ${n === 1 ? 'it' : 'them'} away</button></section>`,
    { stay: closeLayer, drop: () => leave() });
  dragClose($('.sheet', layer), 'y', closeLayer);
}

function add() {
  const { full, half, skipped } = sortOut(), all = [...full, ...half], top = topOrder() + all.length;
  const put = all.map((r, i) => newWord(clean(r.en), clean(r.ar), top - i)); // the first row ends up at the top
  const undo = change({ put });
  leave(put.map(w => w.id));
  const text = [full.length && `${full.length} added`, half.length && `${half.length} incomplete`, skipped.length && `${skipped.length} skipped`].filter(Boolean).join(', ');
  toast(text, 'Undo', () => { undo(); nav.go('words'); });
}
