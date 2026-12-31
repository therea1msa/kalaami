// Bulk Add: rows of split boxes. Type one language all the way down, then the other.
import { state, change, set, newWord, topOrder } from './store.js';
import { clean, esc, isComplete, pairKey } from './logic.js';
import { icon } from './art.js';
import { $, $$, screen, layer, actions, show, nav, toast, openLayer, closeLayer, dragClose } from './ui.js';
import { splitBox } from './words.js';
import { nameOf, withSet } from './subsets.js';
import { t, ui, num, wordCount, apart } from './lang.js';

const NAMES = { en: 'English', ar: 'Arabic' };
let rows, column, into;

/** With a subset, the new words go in it too. */
export function bulk(s) {
  into = s;
  rows = (state.settings.bulk || []).filter(r => r.en || r.ar);
  rows.push({ en: '', ar: '' });
  column = 'en';
  show(`<div class="bulk"><div class="bar-top"><button data-do="cancel">${t('Cancel')}</button><h2>${into ? t('Add to {name}', { name: apart(esc(nameOf(into))) }) : t('Bulk Add')}</h2><span></span></div>
    <div class="cols"><button data-do="col" data-side="en">${t('English')}<i></i></button><button data-do="col" data-side="ar">${t('Arabic')}<i></i></button></div>
    <div class="scroll rows"></div>
    <footer><div class="b-typing"><button class="quiet" data-do="cross">${icon('up', 20)}<span></span></button><button class="main" data-do="done">${t('Done')}</button></div>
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
  const keys = new Map(state.words.map(w => [pairKey(w), w])), out = { full: [], half: [], skipped: [], join: new Map() };
  for (const r of rows) {
    const w = { en: clean(r.en), ar: clean(r.ar) };
    if (!filled(w)) continue;
    const k = pairKey(w);
    const twin = keys.get(k);
    if (twin?.id && into && !twin.sets?.includes(into.id)) out.join.set(r, twin);
    else if (keys.has(k)) out.skipped.push(r);
    else (isComplete(w) ? out.full : out.half).push(r);
    if (!twin?.id || out.join.has(r)) keys.set(k, r);
  }
  return out;
}

const tally = parts => parts.filter(p => p[1]).map(([text, n]) => t(text, { n })).join(ui === 'ar' ? '، ' : ', ');

let saving;
function refresh() {
  const { full, half, skipped, join } = sortOut(), typing = document.activeElement?.closest?.('.b-row');
  const here = typing && rows[index(typing)];
  els().forEach((el, i) => {
    const r = rows[i], isHalf = half.includes(r) && r !== here && !typing;
    el.classList.toggle('half-done', isHalf);
    $('p', el).textContent = r === here ? '' : skipped.includes(r) ? t('Already on your list, so it will be skipped')
      : join.has(r) ? t('Already on your list, so it will just join {name}', { name: apart(nameOf(into)) })
      : isHalf ? t(clean(r.en) ? 'No Arabic yet, so it will go to Incomplete' : 'No English yet, so it will go to Incomplete') : '';
  });
  $$('.cols button', screen).forEach(b => {
    $('i', b).textContent = num(rows.filter(r => clean(r[b.dataset.side])).length);
    b.classList.toggle('on', !!typing && b.dataset.side === column);
  });
  $('.b-typing span', screen).textContent = t('Go to ' + NAMES[column === 'en' ? 'ar' : 'en']);
  const n = full.length + half.length + join.size, count = tally([['{n} complete', full.length], ['{n} incomplete', half.length], ['{n} joining', join.size], ['{n} skipped', skipped.length]]);
  $('.b-look p', screen).textContent = count || t('Fill one side all the way down, then the other.');
  const btn = $('.b-look .main', screen);
  btn.textContent = n ? t('Add {words}', { words: wordCount(n) }) : t('Add words');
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
  openLayer(`<div class="scrim" data-do="stay"></div><section class="sheet"><h2>${t('Leave Bulk Add?')}</h2><p class="soft">${t('What you typed is not on your list yet.')}</p><button class="main" data-do="stay">${t('Keep typing')}</button><button class="danger" data-do="drop">${t('Throw it away')}</button></section>`,
    { stay: closeLayer, drop: () => leave() });
  dragClose($('.sheet', layer), 'y', closeLayer);
}

function add() {
  const { full, half, skipped, join } = sortOut(), all = [...full, ...half], top = topOrder() + all.length;
  const put = all.map((r, i) => newWord(clean(r.en), clean(r.ar), top - i)).map(w => (into ? withSet(w, into.id) : w)); // the first row ends up at the top
  const undo = change({ put: [...put, ...[...join.values()].map(w => withSet(w, into.id))] });
  leave(put.map(w => w.id));
  const text = tally([['{n} added', full.length], ['{n} incomplete', half.length], ['{n} joined', join.size], ['{n} skipped', skipped.length]]);
  toast(text, t('Undo'), () => { undo(); nav.go('words'); });
}
