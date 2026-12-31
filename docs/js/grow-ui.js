// Shared parts of the word patterns screens: text, letters, buttons and the drawn trees.
import { state, set } from './store.js';
import { esc, wrapParts } from './logic.js';
import { starPath, gemPath, icon } from './art.js';
import { $, $$, screen, show, hideToast } from './ui.js';
import { t, ui } from './lang.js';
import { BRANCHES, rootChars, patternOf, added } from './trees.js';

export const NAMES = { people: 'People', places: 'Places', things: 'Things', actions: 'Actions', ideas: 'Ideas' };
export const ABOUT = { people: 'Who does it', places: 'Where it happens', things: 'What is made or used', actions: 'What is being done', ideas: 'The name of the action or quality' };
export const F = ['ف', 'ع', 'ل'];
export const got = () => state.settings.trees.words, known = () => state.settings.trees.patterns, misses = () => state.settings.trees.misses || {};
export const save = patch => set({ trees: { ...state.settings.trees, ...patch } });

// ---------- Pieces of a screen ----------

/** Text for the screen. Words of the other language inside a sentence get their own font and direction. */
export const mix = s => (ui === 'ar' ? esc(s).replace(/[A-Za-z](?:[A-Za-z ,’-]*[A-Za-z])?/g, a => `<span lang="en" dir="ltr">${a}</span>`) : esc(s).replace(/[\u0600-\u06FF]+(?: [\u0600-\u06FF]+)*/g, a => `<span class="in-ar" lang="ar" dir="rtl">${a}</span>`));
export const say = (title, text = '') => `<div class="g-say"><h2>${mix(title)}</h2><p class="soft">${mix(text)}</p></div>`;
export const head = (title, back = 'Back') => `<div class="bar-top"><button data-do="back">${t(back)}</button><h2>${title}</h2><span></span></div>`;
// A message left from the screen before would cover the answers of a round, so a round takes it away.
export const bar = (title, part) => hideToast() ?? `<div class="r-top"><button class="leave" data-do="leave" aria-label="${t('Leave the round')}">${icon('x', 26)}</button><h2>${title}</h2><span></span></div><div class="track"><i style="width:${Math.round(part * 100)}%"></i></div>`;
export const foot = (...b) => `<div class="g-foot">${b.map(([act, text], i) => `<button class="${i ? 'quiet' : 'main'}" data-do="${act}">${mix(text)}</button>`).join('')}</div>`;
export const page = html => show(`<div class="grow">${html}</div>`);
/** An Arabic word with its root letters in gold. */
export const word = (ar, root) => `<b lang="ar" dir="rtl">${wrapParts(ar, rootChars(ar, root), 'r')}</b>`;
export const tiles = list => `<div class="g-tiles" lang="ar">${list.map(p => `<span${p.gap ? ' class="gap"' : p.added ? ' class="n"' : ''}>${p.text || ''}</span>`).join('')}</div>`;
export const option = (v, html, cls = '') => `<button class="opt ${cls}" data-do="pick" data-v="${esc(v)}">${html}</button>`;
export const arabic = ar => `<b lang="ar" dir="rtl">${ar}</b>`;
export const meaning = o => (ui === 'ar' ? o.ar : o.en); // of a root
export const makes = p => (ui === 'ar' ? p.arMeaning : p.en), how = p => (ui === 'ar' ? p.arHow : p.how);
export const three = root => root.join(' ');
export const rootLine = r => t('The root is {letters}, {meaning}.', { letters: three(r.letters), meaning: meaning(r) });
export const cap = s => s[0].toUpperCase() + s.slice(1);

export const medal = (x, y, s, text, small = '') => `<div class="medal" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px"><svg width="${s}" height="${s}" viewBox="0 0 150 150"><path d="${starPath(75, 75, 73)}" fill="#7C1A0A" stroke="#DBA84F" stroke-width="2.2"/><path d="${starPath(75, 75, 66)}" fill="none" stroke="#DBA84F" stroke-width="1.1" opacity=".7"/></svg><div><b lang="ar" dir="rtl" style="font-size:${s * .19}px;line-height:${s * .28}px">${text}</b>${small ? `<i style="font-size:${Math.max(13, s * .1)}px">${small}</i>` : ''}</div></div>`;
export const wood = (h, paths) => `<svg class="wood" width="440" height="${h}" fill="none" stroke="#8A6433" stroke-linecap="round">${paths}</svg>`;
export const bud = (x, y, red, k = 1) => `<path d="${gemPath(x, y, 5 * k, 8 * k)}" fill="${red ? '#D24A28' : '#DBA84F'}" stroke="none"/>`;
export const stage = (h, html) => `<div class="stage-g" style="height:${h}px;zoom:${Math.min(1, screen.clientWidth / 440)}">${html}</div>`;
/** The root with one branch, holding the word being asked for or the one that just grew. */
export const sprout = (r, leaf) => stage(364, wood(364, `<path d="M220 292C222 242 214 184 220 112" stroke-width="10"/><path d="M220 222C236 206 252 202 270 200M219 192C204 178 192 176 176 172" stroke-width="4"/>${bud(276, 199, 1)}${bud(170, 171)}`) + leaf + medal(220, 292, 124, three(r.letters), meaning(r)));

export const AT = { actions: [76, 280], people: [76, 164], places: [220, 64], things: [364, 164], ideas: [364, 280] };
export const LIMB = {
  places: '<path d="M220 350C222 270 216 180 220 100" stroke-width="13"/>', people: '<path d="M219 262C200 214 176 190 142 178" stroke-width="8"/>', things: '<path d="M221 262C240 214 264 190 298 178" stroke-width="8"/>',
  actions: '<path d="M218 330C192 306 176 296 142 288" stroke-width="8"/>', ideas: '<path d="M222 330C248 306 264 296 298 288" stroke-width="8"/>',
};
/** The tree with its branches. Each tag is a button. `tag(b)` gives [look, small text, example], or null when there is no such branch. */
export function map(root, small, tag) {
  const tags = BRANCHES.map(b => [b, tag(b)]).filter(x => x[1]);
  const trunk = tags.some(x => x[0] === 'places') ? '' : '<path d="M220 350C222 270 217 200 220 140" stroke-width="13"/>' + bud(220, 130, 0, 1.3);
  return stage(440, wood(440, trunk + tags.map(([b]) => LIMB[b]).join('') + bud(180, 236) + bud(260, 236, 1) + bud(240, 146) + bud(200, 146, 1))
    + tags.map(([b, [look, text, example]]) => `<button class="tag ${look}" data-do="open" data-v="${b}" style="left:${AT[b][0]}px;top:${AT[b][1]}px">${example || ''}<span>${t(NAMES[b])}</span><small>${text}</small></button>`).join('') + medal(220, 366, 136, three(root), small));
}

/** Why a word means what it means. */
export function why(d, r, w) {
  const p = patternOf(d, w);
  if (p) return t('{how} It often means {meaning}.', { how: how(p), meaning: makes(p) });
  return w.odd ? t('It’s built like {pattern}, but its meaning has moved.', { pattern: w.pattern }) : t(added(w.ar, r.letters).length ? 'The gold letters were added to {letters}.' : 'Just the root letters, {letters}, with vowels of its own.', { letters: three(r.letters) });
}

export const wrong = el => { el.classList.remove('on', 'shake'); void el.offsetWidth; el.classList.add('shake'); };
/** Show which answer was right, and stop taking more. */
export function settle(el, ok, rightOne) {
  if (!ok) el.classList.add('bad');
  $$('.opt', screen).forEach(o => { o.disabled = true; if (o.dataset.v === rightOne) o.classList.add('good'); });
}
export const example = e => `<div>${word(e.ar, e.letters)}<span lang="en" dir="ltr">${esc(e.en)}</span></div>`;
