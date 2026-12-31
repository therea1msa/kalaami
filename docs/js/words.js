import { state, set, change, update, get, newWord, topOrder } from './store.js';
import { clean, esc, breakable, isComplete, isTricky, isReady, findIn, findDuplicate, pairKey, script, wrapParts } from './logic.js';
import { star, gem, icon, starPath, card } from './art.js';
import { $, $$, screen, layer, app, actions, show, nav, attrs, toast, hideToast, openLayer, closeLayer, fitCard, swipe, pick, picked, dragClose } from './ui.js';
import { GROUPS, signOf, subset, nameOf, wordsIn, drawChips, toggles, nameSheet, withSet } from './subsets.js';
import { t, ui, num, wordCount, quoted, apart } from './lang.js';

const view = { query: '', group: 'all', hide: '', shown: new Set(), fresh: new Set(), editing: null, scroll: 0, popped: null };
const NAMES = { en: 'English', ar: 'Arabic' };
const other = side => (side === 'en' ? 'ar' : 'en');

const field = (side, value = '', key = 'next', hint = t(NAMES[side])) =>
  `<label class="l-${side}"><input data-side="${side}" ${attrs(side)} value="${esc(value)}" placeholder="${hint}" aria-label="${t(NAMES[side])}" enterkeyhint="${key}" autocapitalize="off" autocomplete="off" spellcheck="false"></label>`;
export const splitBox = (cls, w, key, hints = {}) => `<div class="split ${cls}">${field('en', w.en, key, hints.en)}${field('ar', w.ar, key, hints.ar)}</div>`;
const val = (root, side) => clean($(`input[data-side=${side}]`, root).value);

/** `fresh` words are highlighted. `group` picks a chip; without it, the last one stays. */
export function words(fresh = [], group = view.group) {
  view.fresh = new Set(fresh);
  view.editing = null;
  view.group = GROUPS.includes(group) || subset(group) ? group : 'all';
  if (fresh.length) { view.query = ''; if (!fresh.every(id => get(id)?.sets?.includes(view.group))) view.group = 'all'; }
  show(`<div class="words-top"><div class="find"><label>${icon('search', 22)}<input type="text" inputmode="search" enterkeyhint="search" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" dir="auto" aria-label="${t('Search')}" value="${esc(view.query)}"><button class="clear" data-do="clear" aria-label="${t('Clear search')}">${icon('x', 22)}</button></label></div>
    <div class="chip-slot"></div>
    ${splitBox('add', {}, 'next').replace(/<\/div>$/, `<button class="plus" data-do="add" aria-label="${t('Add word')}"><svg width="42" height="42" viewBox="0 0 50 50"><path class="body" d="${starPath(25, 25, 24)}"/><path class="cross" d="M25 17v16M17 25h16"/></svg></button></div>`)}
    <div class="set-slot"></div><div class="links"><button data-do="bulk">${icon('bulk', 18)}<span>${t('Bulk Add')}</span></button>${gem(8, 12)}<button data-do="backup">${icon('down', 18)}<span>${t('Backup')}</span></button></div>
    ${pick(t('Hide a language'), 'hide', [['', t('Show both')], ['ar', t('Hide Arabic')], ['en', t('Hide English')]], view.hide)}<div class="topfade"></div></div>
    <div class="scroll words-list"></div><div class="fade"></div><div class="inc-slot"></div>`, { tabs: true });
  drawChips($('.chip-slot', screen), view.group, true);
  draw();
  const list = $('.words-list', screen);
  list.scrollTop = fresh.length ? 0 : view.scroll;
  let last = list.scrollTop;
  const scrolled = () => {
    view.scroll = list.scrollTop;
    screen.classList.toggle('scrolled', list.scrollTop > 4);
    if (Math.abs(list.scrollTop - last) > 6) { last = list.scrollTop; tuck(); }
  };
  list.onscroll = scrolled;
  screen.classList.toggle('scrolled', list.scrollTop > 4);
  screen.classList.remove('tucked');
  clearTimeout(tucking);
  tucking = setTimeout(tuck, 2500);

  actions(screen, {
    group: el => { finishEdit(); toGroup(el.dataset.v); },
    choose: () => { finishEdit(); nav.choose(subset(view.group)); },
    inset: el => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
    newset: () => {
      hideToast();
      const id = view.editing;
      if (!id) return nameSheet({ title: 'New subset', button: 'Create, then choose words' }, s => nav.choose(s));
      finishEdit();
      nameSheet({ title: 'New subset', button: 'Create' }, s => { set({ sets: [...state.settings.sets, s] }); if (get(id)) { change({ put: [withSet(get(id), s.id)] }); startEdit(id, 'en'); } });
    },
    clear: () => { finishEdit(); view.query = $('.find input').value = ''; $('.find input').focus(); draw(true); },
    hide: el => { finishEdit(); view.hide = el.dataset.v; view.shown.clear(); view.fresh.clear(); picked(el); draw(); },
    add: () => add(document.activeElement?.dataset?.side),
    bulk: () => { finishEdit(); nav.bulk(subset(view.group)); },
    backup: () => { finishEdit(); nav.backup(); },
    mark: el => { finishEdit(); const w = get(rowId(el)); if (w) { update(w.id, { marked: !w.marked }); view.popped = w.id; draw(); view.popped = null; } },
    unmark: () => {
      finishEdit();
      const list = wordsIn('marked').filter(isReady), undo = change({ put: list.map(w => ({ ...w, marked: false })) });
      draw();
      toast(t(list.length === 1 ? 'Star taken off' : 'Stars taken off'), t('Undo'), () => { undo(); draw(); });
    },
    reveal: el => { finishEdit(); view.shown.add(rowId(el)); draw(); },
    edit: el => { const id = rowId(el), side = el.lang; finishEdit(); if (get(id)) startEdit(id, side); },
    row: el => { const id = rowId(el); finishEdit(); if (get(id)) popCard(id); },
    save: () => finishEdit(), del: () => remove(view.editing),
    incomplete: () => { finishEdit(); incomplete(); },
  });
  screen.oninput = e => {
    const el = e.target;
    if (el.closest('.find')) { view.query = el.value; finishEdit(); draw(true); }
    else if (el.closest('.add')) { moveIfOtherScript(el); ready(); }
  };
  screen.onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    const el = e.target;
    if (el.closest('.find')) el.blur();
    else if (el.closest('.add')) next(el.dataset.side);
    else if (el.closest('.edit') && el.tagName === 'INPUT') finishEdit();
    else el.click?.();
  };
}
function toGroup(group) {
  view.group = group;
  view.fresh.clear();
  draw(true, true);
}
let tucking;
const tuck = () => { clearTimeout(tucking); screen.classList.add('tucked'); };
const rowId = el => el.closest('[data-id]').dataset.id;

// ---------- Adding ----------

const box = () => $('.add', screen);
function ready() {
  const full = !!(val(box(), 'en') && val(box(), 'ar'));
  $('.plus', screen).classList.toggle('ready', full);
  $$('input', box()).forEach(i => { i.enterKeyHint = val(box(), other(i.dataset.side)) ? 'done' : 'next'; });
}

/**
 * A web app can't switch the iPhone keyboard. So whichever half is tapped, the first letter decides:
 * Arabic letters go to the Arabic half and English letters to the English half.
 */
function moveIfOtherScript(input) {
  const side = input.dataset.side, to = $(`input[data-side=${other(side)}]`, box());
  if (script(input.value) !== other(side) || to.value) return;
  to.value = input.value;
  input.value = '';
  to.focus();
  to.setSelectionRange(to.value.length, to.value.length);
}

function next(side) {
  if (val(box(), side) && !val(box(), other(side))) $(`input[data-side=${other(side)}]`, box()).focus();
  else add(side);
}

function add(side, sure = false) {
  finishEdit();
  const en = val(box(), 'en'), ar = val(box(), 'ar');
  if (!en && !ar) return $(`input[data-side=${side || 'en'}]`, box()).focus();
  const into = subset(view.group), twin = !sure && findDuplicate(state.words, en, ar);
  if (twin) {
    const word = twin.en && twin.ar ? t('{en} with {ar}', { en: quoted(twin.en), ar: apart(twin.ar) }) : quoted(twin.en || twin.ar);
    const join = into && !twin.sets?.includes(into.id) && pairKey(twin) === pairKey({ en, ar });
    return join ? toast(t('{word} is already on your list', { word }), t('Add to {name}', { name: apart(nameOf(into)) }), () => {
      change({ put: [withSet(get(twin.id), into.id)] });
      $$('input', box()).forEach(i => { i.value = ''; });
      ready(); draw(true); toast(t('Added to {name}', { name: apart(nameOf(into)) }));
    }) : toast(t('{word} is already on your list', { word }), t('Add anyway'), () => add(side, true));
  }
  const w = into ? withSet(newWord(en, ar), into.id) : newWord(en, ar), undo = change({ put: [w] });
  $$('input', box()).forEach(i => { i.value = ''; });
  ready();
  view.query = $('.find input').value = '';
  if (!into) view.group = 'all';
  view.fresh = new Set([w.id]);
  view.shown.add(w.id);
  draw(true);
  // Stay in the half that was typed last: its keyboard is already open, so the next word can start there.
  if (side) $(`input[data-side=${side}]`, box()).focus();
  if (!isComplete(w)) toast(t('Saved to Incomplete'), t('Undo'), () => { undo(); draw(); });
}

// ---------- The list ----------

const hit = (w, q) => findIn(w.en, q) || findIn(w.ar, q);
function visible() {
  const q = clean(view.query);
  const list = wordsIn(view.group).filter(w => !q || hit(w, q));
  // Under Marked, mastered words come first, because their stars can go.
  return view.group === 'marked' ? [...list.filter(isReady), ...list.filter(w => !isReady(w))] : list;
}

const NONE = {
  all: 'Your words will show here.', marked: 'No marked words yet. Tap the red diamond on a word to mark it for more practice.',
  tricky: 'No tricky words yet. Words you keep missing will show here.',
  mastered: 'No mastered words yet. Get a word right 5 times in a row, over 3 different days.',
};
function draw(top = false, see = top) {
  const all = wordsIn('all').length, total = wordsIn(view.group).length, into = subset(view.group), list = visible(), ready = view.group === 'marked' ? wordsIn('marked').filter(isReady).length : 0, q = clean(view.query), out = $('.words-list', screen);
  $('.find input').placeholder = t('Search {words}', { words: wordCount(total) });
  drawChips($('.chip-slot', screen), view.group, true, see);
  $('.set-slot', screen).innerHTML = into ? `<div class="note-in"><span>${t('New words go in {name}', { name: apart(esc(nameOf(into))) })}</span><button data-do="choose">${t('Choose words')}</button></div>`
    : ready ? `<div class="note-in"><span>${t(ready === 1 ? '1 mastered word is ready to unmark' : '{n} mastered words are ready to unmark', { n: ready })}</span><button data-do="unmark">${t(ready === 1 ? 'Unmark it' : ready === 2 ? 'Unmark both' : 'Unmark all')}</button></div>` : '';
  $('.clear').hidden = !view.query;
  const text = (w, side) => {
    if (view.hide === side && !view.shown.has(w.id)) return `<button class="bar" data-do="reveal" aria-label="${t('Show the ' + NAMES[side])}">${star(15)}</button>`;
    const at = q && findIn(w[side], q);
    return `<button class="t" ${attrs(side)} data-do="edit">${at ? wrapParts(w[side], i => i >= at[0] && i < at[1], 'gold') : breakable(w[side])}</button>`;
  };
  out.innerHTML = list.map(w => (w.id === view.editing ? editBox(w, toggles(w))
    : `<div class="row${view.fresh.has(w.id) || (view.hide && view.shown.has(w.id)) ? ' new' : ''}${w.en.length > 17 || w.ar.length > 15 ? ' long' : ''}${isTricky(w) ? ' tricky' : ''}" data-id="${w.id}"><button class="open" data-do="row" aria-label="${t('Show the card')}"></button><div class="s-en">${text(w, 'en')}</div><div class="s-ar">${text(w, 'ar')}</div><button class="mark${view.popped === w.id ? ' pop-mark' : ''}" data-do="mark" aria-label="${t(isReady(w) ? 'Mastered. Tap to take the star off' : 'Mark for more practice')}" aria-pressed="${w.marked}">${signOf(w, view.fresh.has(w.id) ? '#DBA84F' : undefined)}</button></div>`)).join('')
    || `<div class="none soft">${t(!all ? 'Your words will show here.' : q && total ? 'No words match your search.' : NONE[view.group] || 'No words here yet. Tap Choose words to fill it from your list.')}</div>`;
  if (top) out.scrollTop = 0;
  const n = state.words.length - all;
  $('.inc-slot', screen).innerHTML = n ? `<button class="inc-tab" data-do="incomplete"><span>${t('Incomplete')}</span><span class="count">${num(n)}</span><span class="slim" aria-hidden="true">${num(n)}</span></button>` : '';
}

const editBox = (w, sets = '') => `<div class="edit" data-id="${w.id}">${splitBox('', w, 'done', { en: t('Add the English'), ar: t('Add the Arabic') })}${sets}<div class="edit-acts"><button class="danger" data-do="del">${t('Delete')}</button><button class="main" data-do="save">${t('Save')}</button></div></div>`;

function focusEnd(input) {
  input.focus({ preventScroll: true });
  input.setSelectionRange(input.value.length, input.value.length);
  // Once the keyboard is up, bring the box into view.
  const see = () => input.isConnected && input.closest('.edit')?.scrollIntoView({ block: 'nearest' });
  see(); setTimeout(see, 350);
}

function startEdit(id, side) {
  view.editing = id;
  draw();
  focusEnd($(`.edit input[data-side=${side}]`, screen));
}

/** Save what is in the open edit box, if there is one. */
export function finishEdit() {
  const el = view.editing && $('.edit', screen);
  if (!el) return;
  const w = get(view.editing), en = val(el, 'en'), ar = val(el, 'ar');
  const sets = $$('[data-do=inset][aria-pressed=true]', el).map(b => b.dataset.v), moved = w && [...sets].sort().join() !== [...(w.sets || [])].sort().join();
  view.editing = null;
  if (w && !en && !ar) toast(t('Kept as it was. To remove a word, tap Delete.'));
  else if (w && (en !== w.en || ar !== w.ar || moved)) {
    const undo = update(w.id, { en, ar, sets });
    if (!en || !ar) toast(t('Moved to Incomplete'), t('Undo'), () => { undo(); draw(); });
  }
  if (el.contains(document.activeElement)) document.activeElement.blur();
  draw();
}

function remove(id, after = draw) {
  const w = get(id);
  view.editing = null;
  document.activeElement.blur();
  const undo = change({ del: [id] });
  after();
  toast(t('Deleted {word}', { word: quoted(w.en || w.ar) }), t('Undo'), () => { undo(); after(); });
}

// ---------- The card from a line ----------

function popCard(id) {
  document.activeElement.blur();
  const list = visible().map(w => w.id), front = view.hide === 'en' ? 'ar' : 'en';
  let i = list.indexOf(id);
  const face = (w, side) => `<div class="card-box">${card(side, num(i + 1), `<div class="word" ${attrs(side)}>${breakable(w[side])}</div>`)}</div>`;
  const s = Math.min(1, (app.clientWidth - 60) / 350, (app.clientHeight - 200) / 500);
  const paint = () => {
    const w = get(list[i]);
    $('.stage', layer).innerHTML = `<div class="flip card-box">${face(w, front)}${face(w, other(front))}</div>`;
    $$('.word', layer).forEach(fitCard);
  };
  openLayer(`<div class="pop" data-do="close" style="--s:${s}"><div class="stage" data-do="none"></div><div>${t('Tap to flip, swipe for the next word')}</div></div>`, { close: closeLayer });
  paint();
  const step = d => { i = (i + d + list.length) % list.length; paint(); };
  swipe($('.stage', layer), { tap: () => $('.flip', layer).classList.toggle('over'), left: () => step(ui === 'ar' ? -1 : 1), right: () => step(ui === 'ar' ? 1 : -1) });
}

// ---------- Incomplete ----------

function incomplete(editing = null) {
  const list = state.words.filter(w => !isComplete(w));
  const redraw = (id = null) => { draw(); state.words.some(w => !isComplete(w)) ? incomplete(id) : closeLayer(); };
  if (!list.length) return closeLayer();
  const part = (w, side) => `<div>${w[side] ? `<button class="t" ${attrs(side)} data-do="open">${breakable(w[side])}</button>` : `<button class="fill-in" data-do="open">${t('Add ' + NAMES[side])}</button>`}</div>`;
  const still = $('.panel', layer) ? ' style="animation:none"' : '';
  const y = $('.panel .scroll', layer)?.scrollTop || 0;
  const save = () => {
    const el = $('.edit', layer), w = get(editing);
    if (!el || !w) return;
    const en = val(el, 'en'), ar = val(el, 'ar');
    document.activeElement.blur();
    if (en && ar) {
      const twin = findDuplicate(state.words.filter(x => x.id !== w.id && isComplete(x)), en, ar);
      if (twin && pairKey(twin) === pairKey({ en, ar })) { toast(t('That pair is already on your list')); return redraw(); }
      update(w.id, { en, ar, order: topOrder() });
      closeLayer();
      words([w.id]);
      return toast(t('Complete, and moved to your words'));
    }
    if ((en || ar) && (en !== w.en || ar !== w.ar)) update(w.id, { en, ar });
    redraw();
  };
  openLayer(`<div class="scrim" data-do="close"${still}></div><section class="panel"${still} aria-label="${t('Incomplete words')}"><header>${star(20)}<span>${t('Incomplete')}</span><span class="count">${num(list.length)}</span><button data-do="close" aria-label="${t('Close')}">${icon('x', 26)}</button></header>
    <p class="soft">${t('These stay out of flashcards and games until both sides are filled in.')}</p><div class="scroll">${list.map(w => (w.id === editing ? editBox(w)
      : `<div class="half" data-id="${w.id}">${part(w, 'en')}${part(w, 'ar')}</div>`)).join('')}</div></section>`, {
    close: () => { document.activeElement.blur(); closeLayer(); },
    open: el => redraw(rowId(el)), save, del: () => remove(editing, () => redraw()),
  });
  $('.panel .scroll', layer).scrollTop = y;
  dragClose($('.panel', layer), 'x', () => { document.activeElement.blur(); closeLayer(); });
  layer.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && e.target.closest('.edit')) { e.preventDefault(); save(); } };
  if (editing) focusEnd($$('.edit input', layer).find(i => !i.value) || $('.edit input', layer));
}
