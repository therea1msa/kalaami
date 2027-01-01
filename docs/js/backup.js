import { state, change, set, bottomOrder } from './store.js';
import { isComplete, makeBackup, readBackup, missingFrom, joinSets } from './logic.js';
import { hasTrees, joinTrees } from './trees.js';
import { joinLevel } from './levels.js';
import { badge } from './art.js';
import { $, screen, actions, show, nav, toast, openLayer, closeLayer, dragClose, layer } from './ui.js';
import { t, num, day, wordCount } from './lang.js';


export function backup() {
  const all = state.words, full = all.filter(isComplete).length;
  const fact = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  show(`<div class="bar-top"><button data-do="done">${t('Done')}</button><h2>${t('Backup')}</h2><span></span></div><div class="scroll backup">${badge(190, '<path d="M115 73v58M91 109l24 24 24-24M80 153h70" fill="none" stroke="#FBEFDD" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>')}
    <h2>${t('Your words live only on this iPhone')}</h2><p class="soft">${t('Save a copy now and then, so you can get them back if iOS ever clears them.')}</p>
    <dl class="facts">${fact(t('Words'), num(full))}${fact(t('Incomplete'), num(all.length - full))}${fact(t('Marked words'), num(all.filter(w => w.marked).length))}${fact(t('Last backup'), state.settings.lastBackup ? day(state.settings.lastBackup) : t('Never'))}</dl>
    <button class="main" data-do="save"${all.length || hasGames(state.settings) ? '' : ' disabled style="opacity:.4"'}>${t('Save a backup')}</button><button class="quiet" data-do="open">${t('Restore from a backup')}</button>
    <input type="file" hidden accept=".json,application/json,text/plain"></div>`);
  const file = $('input[type=file]', screen);
  file.onchange = async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    try { ask(readBackup(await f.text())); } catch { toast(t('That file isn’t a kalaaMayn backup')); }
  };
  actions(screen, { done: () => nav.go('words'), save, open: () => file.click() });
}

async function save() {
  const now = new Date(), stamp = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const file = new File([makeBackup(state.words, state.settings.best, now, state.settings.sets, state.settings.trees, state.settings.level, state.settings.pieces)], `kalaaMayn backup ${stamp}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) {
      if (e.name === 'AbortError') return; // closed without saving
      download(file);
    }
  } else download(file);
  set({ lastBackup: now.getTime() });
  if ($('.backup', screen)) backup();
}
function download(file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** Is there any progress from the games that have their own words? */
const hasGames = s => hasTrees(s.trees) || Object.keys(s.level).length > 0 || Object.keys(s.pieces).length > 0;

function ask(b) {
  const mine = state.words.length, extra = missingFrom(state.words, b.words);
  if (!b.words.length && hasGames(b)) {
    const { trees, level, pieces } = state.settings;
    set({ trees: joinTrees(trees, b.trees), level: joinLevel(level, b.level), pieces: joinLevel(pieces, b.pieces) });
    return toast(t('Your game progress is back'), t('Undo'), () => set({ trees, level, pieces }), 10000);
  }
  if (!b.words.length) return toast(t('That backup has no words in it'));
  const words = wordCount(b.words.length), info = b.savedAt ? t('It has {words}, saved on {day}.', { words, day: day(b.savedAt) }) : t('It has {words}.', { words });
  const put = (list, order, taken = new Set()) => list.map((w, i) => {
    const id = w.id && !taken.has(w.id) ? w.id : crypto.randomUUID();
    taken.add(id);
    return { created: Date.now(), ...w, id, order: order - i };
  });
  const finish = (undo, text) => { closeLayer(); nav.go('words'); toast(text, t('Undo'), () => { undo(); set({ sets: before, trees: grown, level: played, pieces: seen }); nav.go('words'); }, 10000); };
  const before = state.settings.sets, grown = state.settings.trees, played = state.settings.level, seen = state.settings.pieces;
  const best = () => set({ best: { ...b.best, ...state.settings.best }, trees: joinTrees(grown, b.trees), level: joinLevel(played, b.level), pieces: joinLevel(seen, b.pieces) });
  openLayer(`<div class="scrim" data-do="cancel"></div><section class="sheet"><h2>${t('Restore this backup?')}</h2><p class="soft">${info} ${mine ? t('Your list has {words} now.', { words: wordCount(mine) }) : t('Your list has no words now.')}</p>
    ${mine ? `<button class="main" data-do="merge">${t('Add only the missing words')}</button><button class="danger" data-do="replace">${t('Replace my whole list')}</button>` : `<button class="main" data-do="replace">${t('Restore my words')}</button>`}
    <button class="plain" data-do="cancel">${t('Cancel')}</button></section>`, {
    cancel: closeLayer,
    merge: () => {
      if (!extra.length) { closeLayer(); best(); return toast(t('Every word in it is already on your list')); }
      const { sets, to } = joinSets(before, b.sets);
      set({ sets });
      const undo = change({ put: put(extra.map(w => (w.sets ? { ...w, sets: [...new Set(w.sets.map(id => to[id]))] } : w)), bottomOrder(), new Set(state.words.map(w => w.id))) });
      best();
      finish(undo, t('{words} added', { words: wordCount(extra.length) }));
    },
    replace: () => {
      const list = put(b.words, b.words.length), keep = new Set(list.map(w => w.id));
      set({ sets: b.sets });
      const undo = change({ put: list, del: state.words.map(w => w.id).filter(id => !keep.has(id)) });
      best();
      finish(undo, t('{words} restored', { words: wordCount(list.length) }));
    },
  });
  dragClose($('.sheet', layer), 'y', closeLayer);
}
