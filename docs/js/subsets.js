// Subsets: named groups of words, such as a dialect. A word can be in several, and is always in All.
import { state, change, set } from './store.js';
import { clean, esc, breakable, findIn, fold, isComplete, isTricky, isMastered, isReady } from './logic.js';
import { star, gem, tricky, crown, readyStar, icon } from './art.js';
import { $, $$, screen, layer, actions, show, nav, attrs, toast, openLayer, closeLayer, dragClose } from './ui.js';
import { t, num, wordCount, AR } from './lang.js';

const IDEAS = { Egyptian: '🇪🇬', Sudanese: '🇸🇩', Jordanian: '🇯🇴', Slang: '', Travel: '', Formal: '' };

export const subset = id => state.settings.sets.find(s => s.id === id);
/** A suggested name follows the app's language. A name you typed stays as you typed it. */
export const nameOf = s => (s.idea ? t(s.idea) : s.name);
const ideaFor = name => Object.keys(IDEAS).find(k => fold(k) === fold(name) || fold(AR[k]) === fold(name));

/** The complete words in All, Marked, Tricky, Mastered or one subset. */
export const wordsIn = group => state.words.filter(w => isComplete(w) && (group === 'all' || (group === 'marked' ? w.marked : group === 'tricky' ? isTricky(w) : group === 'mastered' ? isMastered(w) : w.sets?.includes(group))));
export const GROUPS = ['all', 'marked', 'tricky', 'mastered'];
/** The sign in the middle of a line: marked, mastered, both, or neither. */
export const signOf = (w, plain) => (isReady(w) ? readyStar(30) : isMastered(w) ? crown(26) : w.marked ? star(22) : gem(9, 15, plain));
/** What Home practices. Falls back to All if that subset is gone. */
export const pool = () => (GROUPS.includes(state.settings.pool) || subset(state.settings.pool) ? state.settings.pool : 'all');

const chip = (id, on, label, n, mark = '') => `<button class="chip" data-do="group" data-v="${id}" aria-pressed="${on === id}">${mark}<span>${label}</span><b>${num(n)}</b></button>`;
export const chips = (on, plus = false) => `<div class="chips" role="group" aria-label="${t('What to practice')}">${plus ? `<button class="chip dashed" data-do="newset"><span>+ ${t('New')}</span></button>` : ''}${chip('all', on, t('All'), wordsIn('all').length)}${chip('marked', on, t('Marked'), wordsIn('marked').length, star(14))}${chip('tricky', on, t('Tricky'), wordsIn('tricky').length, tricky())}${chip('mastered', on, t('Mastered'), wordsIn('mastered').length, crown(16))}${state.settings.sets
  .map(s => chip(s.id, on, esc(nameOf(s)), wordsIn(s.id).length)).join('')}</div>`;

/** Draw the row again without losing its place, and bring the chosen one into view. */
export function drawChips(slot, on, plus, see = false) {
  const old = $('.chips', slot), x = old?.scrollLeft;
  slot.innerHTML = chips(on, plus);
  const row = $('.chips', slot);
  if (old) row.scrollLeft = x;
  if (!old || see) {
    const el = $('[aria-pressed=true]', row), a = el.getBoundingClientRect(), b = row.getBoundingClientRect();
    if (a.left < b.left + 20 || a.right > b.right - 20) row.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: old ? 'smooth' : 'auto' });
  }
}

export const toggles = w => `<div class="chips wrap" role="group" aria-label="${t('Subsets')}">${state.settings.sets
  .map(s => `<button class="chip" data-do="inset" data-v="${s.id}" aria-pressed="${!!w.sets?.includes(s.id)}"><span>${esc(nameOf(s))}</span></button>`).join('')}<button class="chip dashed" data-do="newset"><span>+ ${t(state.settings.sets.length ? 'New' : 'New subset')}</span></button></div>`;

/** Ask for a name, then hand over { id, name, idea }. */
export function nameSheet({ title, button, now = null }, done) {
  const used = new Set(state.settings.sets.filter(s => s !== now).map(s => fold(nameOf(s)))), ideas = Object.keys(IDEAS).filter(k => !used.has(fold(t(k))));
  openLayer(`<div class="scrim" data-do="cancel"></div><section class="sheet naming"><h2>${t(title)}</h2><input class="name-box" dir="auto" maxlength="24" aria-label="${t('Name')}" placeholder="${t('Name')}" value="${now ? esc(nameOf(now)) : ''}" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false">
    <div class="chips wrap">${ideas.map(k => `<button class="chip" data-do="idea" aria-pressed="false"><span>${t(k)}</span></button>`).join('')}</div>
    <button class="main" data-do="ok">${t(button)}</button><button class="plain" data-do="cancel">${t('Cancel')}</button></section>`, {
    cancel: () => { document.activeElement.blur(); closeLayer(); },
    idea: el => { input.value = el.textContent; ready(); },
    ok: () => ok(),
  });
  const input = $('.name-box', layer);
  const ready = () => {
    const name = clean(input.value);
    $('.main', layer).disabled = !name;
    $$('[data-do=idea]', layer).forEach(b => b.setAttribute('aria-pressed', fold(b.textContent) === fold(name)));
  };
  const ok = () => {
    const name = clean(input.value);
    if (!name) return;
    if (used.has(fold(name))) return toast(t('You already have that subset'));
    document.activeElement.blur();
    closeLayer();
    done({ id: now?.id || crypto.randomUUID(), name, idea: ideaFor(name) });
  };
  input.oninput = ready;
  layer.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && e.target === input) { e.preventDefault(); ok(); } };
  dragClose($('.sheet', layer), 'y', () => { document.activeElement.blur(); closeLayer(); });
  ready();
  input.focus({ preventScroll: true });
}

/** Tick the words of a subset. Nothing is saved until Done. */
export function choose(s) {
  const isNew = !subset(s.id), flag = isNew && IDEAS[s.idea], list = wordsIn('all');
  const ticked = new Set(list.filter(w => (isNew ? flag && (w.en + w.ar).includes(flag) : w.sets?.includes(s.id))).map(w => w.id));
  const preset = ticked.size;
  let query = '';
  show(`<div class="bar-top"><button data-do="cancel">${t('Cancel')}</button><h2>${esc(nameOf(s))}</h2><button class="end-side" data-do="done">${t('Done')}</button></div>
    <div class="find"><label>${icon('search', 22)}<input type="text" inputmode="search" enterkeyhint="search" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" dir="auto" aria-label="${t('Search')}" placeholder="${t('Search {words}', { words: wordCount(list.length) })}"></label></div>
    <div class="note-in"><span class="chosen"></span>${isNew ? '' : `<span><button data-do="rename">${t('Rename')}</button><button data-do="drop">${t('Delete')}</button></span>`}</div>
    <div class="scroll words-list choose">${list.map(w => `<div class="row${w.en.length > 17 || w.ar.length > 15 ? ' long' : ''}" data-id="${w.id}"><button class="open" data-do="tick" aria-label="${esc(w.en)}" aria-pressed="${ticked.has(w.id)}"></button><div class="s-en"><span class="t" lang="en">${breakable(w.en)}</span></div><div class="s-ar"><span class="t" ${attrs('ar')}>${breakable(w.ar)}</span></div><span class="mark"><span class="tick">${icon('check', 15)}</span></span></div>`).join('') || `<div class="none soft">${t('Your words will show here.')}</div>`}</div>`);
  const count = () => { $('.chosen', screen).textContent = isNew && preset && ticked.size === preset ? t('Words with {flag} are already ticked', { flag }) : t('{n} chosen', { n: ticked.size }); };
  count();
  $('.find input', screen).oninput = e => {
    query = clean(e.target.value);
    list.forEach((w, i) => { $('.choose', screen).children[i].hidden = !!query && !findIn(w.en, query) && !findIn(w.ar, query); });
    $('.choose', screen).scrollTop = 0;
  };
  screen.onkeydown = e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); e.target.blur(); } };
  actions(screen, {
    tick: el => {
      const { id } = el.closest('.row').dataset;
      if (!ticked.delete(id)) ticked.add(id);
      el.setAttribute('aria-pressed', ticked.has(id));
      count();
    },
    cancel: () => nav.go('words'),
    done: () => {
      const put = list.filter(w => ticked.has(w.id) !== !!w.sets?.includes(s.id)).map(w => withSet(w, s.id, ticked.has(w.id)));
      if (isNew) set({ sets: [...state.settings.sets, s] });
      if (put.length) change({ put });
      nav.go('words', [], s.id);
    },
    rename: () => nameSheet({ title: 'Rename subset', button: 'Save', now: s }, x => {
      s = x;
      set({ sets: state.settings.sets.map(o => (o.id === x.id ? x : o)) });
      $('.bar-top h2', screen).textContent = nameOf(x);
    }),
    drop: () => {
      openLayer(`<div class="scrim" data-do="cancel"></div><section class="sheet"><h2>${t('Delete this subset?')}</h2><p class="soft">${t('Its words stay on your list.')}</p><button class="danger" data-do="yes">${t('Delete subset')}</button><button class="plain" data-do="cancel">${t('Cancel')}</button></section>`, {
        cancel: closeLayer,
        yes: () => {
          const sets = state.settings.sets, was = state.settings.pool;
          const undo = change({ put: state.words.filter(w => w.sets?.includes(s.id)).map(w => withSet(w, s.id, false)) });
          set({ sets: sets.filter(o => o.id !== s.id), pool: was === s.id ? 'all' : was });
          nav.go('words', [], 'all');
          toast(t('Deleted {word}', { word: nameOf(s) }), t('Undo'), () => { undo(); set({ sets, pool: was }); nav.go('words', [], s.id); });
        },
      });
      dragClose($('.sheet', layer), 'y', closeLayer);
    },
  });
}

export const withSet = (w, id, on = true) => ({ ...w, sets: [...(w.sets || []).filter(x => x !== id), ...(on ? [id] : [])] });
