// Word patterns: grow a tree of words from one root, and learn the patterns those words follow.
import { state, set, change, newWord } from './store.js';
import { esc, shuffle, wrapParts, findDuplicate } from './logic.js';
import { starPath, gemPath, icon } from './art.js';
import { $, $$, screen, layer, actions, show, nav, toast, hideToast, openLayer, closeLayer, dragClose } from './ui.js';
import { t, ui, num, quoted, wordCount, patternCount } from './lang.js';
import { loadRoots } from './roots.js';
import { BRANCHES, rootChars, pieces, patternOf, onBranch, grownOf, isComplete, ready, nextBranch, sitting, choices, missingPiece, actionPairs, sorting, guesses, isFading, reviewed, tryOut, meanings } from './trees.js';

const NAMES = { people: 'People', places: 'Places', things: 'Things', actions: 'Actions', ideas: 'Ideas' };
const ABOUT = { people: 'Who does it', places: 'Where it happens', things: 'What is made or used', actions: 'What is being done', ideas: 'The name of the action or quality' };
const F = ['ف', 'ع', 'ل'];
let d, from = 0; // the data, and how far the list of roots was scrolled

const got = () => state.settings.trees.words, known = () => state.settings.trees.patterns;
const save = patch => set({ trees: { ...state.settings.trees, ...patch } });

/** Open the game, once its roots are here. */
export async function trees() {
  try { d = await loadRoots(); } catch { return toast(t('Couldn’t open word patterns. Check your connection and try again.')); }
  from = 0;
  picker();
}

// ---------- Pieces of a screen ----------

/** Text for the screen. Words of the other language inside a sentence get their own font and direction. */
const mix = s => (ui === 'ar' ? esc(s).replace(/[A-Za-z](?:[A-Za-z ,’-]*[A-Za-z])?/g, a => `<span lang="en" dir="ltr">${a}</span>`) : esc(s).replace(/[\u0600-\u06FF]+(?: [\u0600-\u06FF]+)*/g, a => `<span class="in-ar" lang="ar" dir="rtl">${a}</span>`));
const say = (title, text = '') => `<div class="g-say"><h2>${mix(title)}</h2><p class="soft">${mix(text)}</p></div>`;
const head = (title, back = 'Back') => `<div class="bar-top"><button data-do="back">${t(back)}</button><h2>${title}</h2><span></span></div>`;
// A message left from the screen before would cover the answers of a round, so a round takes it away.
const bar = (title, part) => hideToast() ?? `<div class="r-top"><button class="leave" data-do="leave" aria-label="${t('Leave the round')}">${icon('x', 26)}</button><h2>${title}</h2><span></span></div><div class="track"><i style="width:${Math.round(part * 100)}%"></i></div>`;
const foot = (...b) => `<div class="g-foot">${b.map(([act, text], i) => `<button class="${i ? 'quiet' : 'main'}" data-do="${act}">${mix(text)}</button>`).join('')}</div>`;
const page = html => show(`<div class="grow">${html}</div>`);
/** An Arabic word with its root letters in gold. */
const word = (ar, root) => `<b lang="ar" dir="rtl">${wrapParts(ar, rootChars(ar, root), 'r')}</b>`;
const tiles = list => `<div class="g-tiles" lang="ar">${list.map(p => `<span${p.gap ? ' class="gap"' : p.added ? ' class="n"' : ''}>${p.text || ''}</span>`).join('')}</div>`;
const option = (v, html, cls = '') => `<button class="opt ${cls}" data-do="pick" data-v="${esc(v)}">${html}</button>`;
const arabic = ar => `<b lang="ar" dir="rtl">${ar}</b>`;
const meaning = o => (ui === 'ar' ? o.ar : o.en); // of a root
const makes = p => (ui === 'ar' ? p.arMeaning : p.en), how = p => (ui === 'ar' ? p.arHow : p.how);
const three = root => root.join(' ');
const rootLine = r => t('The root is {letters}, {meaning}.', { letters: three(r.letters), meaning: meaning(r) });
const cap = s => s[0].toUpperCase() + s.slice(1);

const medal = (x, y, s, text, small = '') => `<div class="medal" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px"><svg width="${s}" height="${s}" viewBox="0 0 150 150"><path d="${starPath(75, 75, 73)}" fill="#7C1A0A" stroke="#DBA84F" stroke-width="2.2"/><path d="${starPath(75, 75, 66)}" fill="none" stroke="#DBA84F" stroke-width="1.1" opacity=".7"/></svg><div><b lang="ar" dir="rtl" style="font-size:${s * .19}px;line-height:${s * .28}px">${text}</b>${small ? `<i style="font-size:${Math.max(13, s * .1)}px">${small}</i>` : ''}</div></div>`;
const wood = (h, paths) => `<svg class="wood" width="440" height="${h}" fill="none" stroke="#8A6433" stroke-linecap="round">${paths}</svg>`;
const bud = (x, y, red, k = 1) => `<path d="${gemPath(x, y, 5 * k, 8 * k)}" fill="${red ? '#D24A28' : '#DBA84F'}" stroke="none"/>`;
const stage = (h, html) => `<div class="stage-g" style="height:${h}px;zoom:${Math.min(1, screen.clientWidth / 440)}">${html}</div>`;
/** The root with one branch, holding the word being asked for or the one that just grew. */
const sprout = (r, leaf) => stage(364, wood(364, `<path d="M220 292C222 242 214 184 220 112" stroke-width="10"/><path d="M220 222C236 206 252 202 270 200M219 192C204 178 192 176 176 172" stroke-width="4"/>${bud(276, 199, 1)}${bud(170, 171)}`) + leaf + medal(220, 292, 124, three(r.letters), meaning(r)));

const AT = { actions: [76, 280], people: [76, 164], places: [220, 64], things: [364, 164], ideas: [364, 280] };
const LIMB = {
  places: '<path d="M220 350C222 270 216 180 220 100" stroke-width="13"/>', people: '<path d="M219 262C200 214 176 190 142 178" stroke-width="8"/>', things: '<path d="M221 262C240 214 264 190 298 178" stroke-width="8"/>',
  actions: '<path d="M218 330C192 306 176 296 142 288" stroke-width="8"/>', ideas: '<path d="M222 330C248 306 264 296 298 288" stroke-width="8"/>',
};
/** The tree with its branches. Each tag is a button. `tag(b)` gives [look, small text, example], or null when there is no such branch. */
function map(root, small, tag) {
  const tags = BRANCHES.map(b => [b, tag(b)]).filter(x => x[1]);
  const trunk = tags.some(x => x[0] === 'places') ? '' : '<path d="M220 350C222 270 217 200 220 140" stroke-width="13"/>' + bud(220, 130, 0, 1.3);
  return stage(440, wood(440, trunk + tags.map(([b]) => LIMB[b]).join('') + bud(180, 236) + bud(260, 236, 1) + bud(240, 146) + bud(200, 146, 1))
    + tags.map(([b, [look, text, example]]) => `<button class="tag ${look}" data-do="open" data-v="${b}" style="left:${AT[b][0]}px;top:${AT[b][1]}px">${example || ''}<span>${t(NAMES[b])}</span><small>${text}</small></button>`).join('') + medal(220, 366, 136, three(root), small));
}

/** Why a word means what it means. */
function why(r, w) {
  const p = patternOf(d, w);
  if (p) return t('{how} It often means {meaning}.', { how: how(p), meaning: makes(p) });
  return w.odd ? t('It’s built like {pattern}, but its meaning has moved.', { pattern: w.pattern }) : t('The letters in the gold boxes were added to {letters}.', { letters: three(r.letters) });
}

// ---------- Picking a root ----------

function picker() {
  const learned = d.patterns.filter(p => known()[p.id]).length, fading = d.patterns.filter(p => isFading(known()[p.id])).length;
  const line = fading ? t('{n} to review', { n: fading }) : learned ? t('{n} of {total} learned', { n: learned, total: d.patterns.length }) : t('Start here. One tree shows how Arabic builds its words.');
  page(`${head(t('Word patterns'), 'Done')}<div class="scroll"><button class="g-learn" data-do="learn"><svg width="84" height="84" viewBox="0 0 150 150"><path d="${starPath(75, 75, 73)}" fill="#1B1310" stroke="#DBA84F" stroke-width="3"/><text x="75" y="88" text-anchor="middle" fill="#F3C77A" lang="ar">فعل</text></svg><span><b>${t('Learn the patterns')}</b><small>${line}</small></span></button>
    <h3 class="g-sec">${t('Grow a root')}</h3><div class="g-roots">${d.roots.map(r => {
    const n = grownOf(r.words, got()).length, all = r.words.length;
    return `<button class="${n === all ? 'full' : ''}" data-do="root" data-v="${r.id}" aria-label="${esc(three(r.letters))}, ${esc(meaning(r))}. ${t('{n} of {total}', { n, total: all })}"><b lang="ar" dir="rtl">${three(r.letters)}</b><span>${esc(meaning(r))}</span><i class="g-prog"><i style="width:${n / all * 100}%"></i></i></button>`;
  }).join('')}</div></div>`);
  const list = $('.scroll', screen);
  list.scrollTop = from;
  const away = go => el => { from = list.scrollTop; go(el); };
  actions(screen, {
    back: () => nav.go('home'), learn: away(learnTree),
    root: away(el => { const r = d.roots.find(x => x.id === el.dataset.v); if (grownOf(r.words, got()).length) tree(r); else meet(r); }),
  });
}

function meet(r) {
  const s = three(r.letters);
  page(`${bar(cap(meaning(r)), 0)}${say(t('Meet the root'), t('These three letters carry the idea of {meaning}.', { meaning: meaning(r) }))}
    ${stage(364, wood(364, `<path d="M220 170C221 140 217 110 220 78M220 118C232 104 246 100 258 98M219 104C208 92 196 90 184 88" stroke-width="6"/>${bud(264, 97, 1, 1.3)}${bud(178, 87, 0, 1.3)}${bud(220, 66, 0, 1.3)}`) + medal(220, 250, 214, s, meaning(r)))}
    <p class="soft g-note">${mix(t('Every word you’re about to grow has {letters} inside it.', { letters: s }))}</p>${foot(['next', t('Grow the first word')])}`);
  actions(screen, { leave: picker, next: () => play(r, nextBranch(r, got())) });
}

// ---------- Growing words ----------

function play(r, b) {
  const list = sitting(r, b, got()), first = !grownOf(r.words, got()).length, total = list.length;
  const queue = list.map((w, i) => ({ w, i, again: false })), title = first ? cap(meaning(r)) : t(NAMES[b]);
  let right = 0;
  const leave = () => (grownOf(r.words, got()).length ? tree(r) : picker());
  const next = () => {
    const q = queue.shift();
    if (q) return ask(q);
    recap(r, b, () => tree(r));
  };
  const answer = (q, el, ok, good) => {
    if ($('.opt.good', screen)) return;
    good.classList.add('good');
    if (!ok) el.classList.add('bad');
    $$('.opt', screen).forEach(o => { o.disabled = true; });
    if (ok) {
      right++;
      const p = patternOf(d, q.w), k = p && known()[p.id];
      save({ words: { ...got(), [q.w.id]: Date.now() }, ...(k && { patterns: { ...known(), [p.id]: [k[0], Date.now()] } }) });
    } else queue.push({ ...q, again: true });
    const here = screen.firstElementChild;
    setTimeout(() => { if (here.isConnected) reveal(q, ok); }, ok ? 420 : 900);
  };
  const ask = q => {
    const { w } = q, piece = q.i % 2 && !q.again ? missingPiece(r, w) : null, asked = quoted(w.en);
    const leaf = `<div class="leaf ask"><span lang="en" dir="ltr">${esc(w.en)}</span></div>`;
    if (piece) {
      page(`${bar(title, right / total)}${say(t('Finish the word'), t('{word}, from {letters}, {meaning}.', { word: quoted(ui === 'ar' ? w.en : cap(w.en)), letters: three(r.letters), meaning: meaning(r) }))}
        ${tiles([{ gap: true }, ...piece.rest])}<p class="soft g-note">${mix(why(r, w).includes(piece.right) ? t('Which piece is missing?') : why(r, w))}</p><div class="g-piece">${piece.options.map(o => option(o, arabic(o))).join('')}</div>`);
      return actions(screen, { leave, pick: el => answer(q, el, el.dataset.v === piece.right, $$('.opt', screen).find(o => o.dataset.v === piece.right)) });
    }
    const options = choices(r, w, first && !q.i ? 2 : 3);
    page(`${bar(title, right / total)}${say(t('Which word means {word}?', { word: asked }), q.again ? rootLine(r) : patternOf(d, w) ? why(r, w) : rootLine(r))}
      ${sprout(r, leaf)}<div class="g-opts n${options.length}">${options.map(o => option(o.id, arabic(o.ar))).join('')}</div>`);
    actions(screen, { leave, pick: el => answer(q, el, el.dataset.v === w.id, $$('.opt', screen).find(o => o.dataset.v === w.id)) });
  };
  const reveal = (q, ok) => {
    const { w } = q, all = onBranch(r, b), n = grownOf(all, got()).length;
    const text = !ok ? t('It’s {word}. You’ll see it again in a moment.', { word: w.ar }) : first && right === 1 ? t('Your first word is on the tree.') : t('{n} of {total} on this branch.', { n, total: all.length });
    page(`${bar(title, right / total)}${say(t(ok ? 'That’s it' : 'Not quite'), text)}
      ${sprout(r, `<div class="leaf${ok ? ' grown' : ''}">${word(w.ar, r.letters)}<span lang="en" dir="ltr">${esc(w.en)}</span></div>`)}${tiles(pieces(w.ar, r.letters))}<p class="soft g-note">${mix(why(r, w))}</p>
      ${foot(['next', t(queue.length ? 'Next word' : 'Continue')])}`);
    actions(screen, { leave, next });
  };
  next();
}

/** A short game with words that have grown, after each sitting. Skipped until there are enough. */
function recap(r, b, done) {
  const pairs = ['actions', 'ideas'].includes(b) && actionPairs(d, r, got()), sort = !pairs && sorting(d, r, b, got());
  if (pairs) match(pairs, done); else if (sort) sortInto(sort, done); else done();
}

function sortInto({ branches, words }, done) {
  let picked = null, left = words.length;
  page(`${bar(t('Quick game'), 1)}${say(t('{a} or {b}?', { a: t(NAMES[branches[0]]), b: t(NAMES[branches[1]]) }), t('Tap a word, then its branch.'))}
    <div class="g-pool">${words.map(w => option(w.id, arabic(w.ar))).join('')}</div><div class="g-bins">${branches.map(b => `<button class="bin" data-do="drop" data-v="${b}"><span>${t(NAMES[b])}</span></button>`).join('')}</div>`);
  actions(screen, {
    leave: done, next: done,
    pick: el => { picked?.classList.remove('on'); picked = picked === el ? null : el; picked?.classList.add('on'); },
    drop: el => {
      if (!picked) return;
      const w = words.find(x => x.id === picked.dataset.v);
      if (w.branch !== el.dataset.v) { wrong(picked); picked = null; return; }
      picked.outerHTML = '<i class="slot"></i>';
      picked = null;
      el.insertAdjacentHTML('beforeend', `<span class="in"><b lang="ar" dir="rtl">${w.ar}</b><small lang="en" dir="ltr">${esc(w.en)}</small></span>`);
      if (!--left) finished();
    },
  });
}

function match(pairs, done) {
  let picked = null, left = pairs.length;
  const cards = shuffle(pairs.flatMap(([v, n], i) => [[v, i, 'a'], [n, i, 'b']]));
  page(`${bar(t('Quick game'), 1)}${say(t('Match the action to its name'), t('Like {a} and {b}.', { a: 'تَعَلَّمَ', b: 'تَعَلُّم' }))}
    <div class="g-pairs">${cards.map(([w, i, k]) => `<button class="opt ${k}" data-do="pick" data-v="${i}" data-k="${k}">${arabic(w.ar)}<small lang="en" dir="ltr">${esc(w.en)}</small></button>`).join('')}</div>`);
  actions(screen, {
    leave: done, next: done,
    pick: el => {
      if (!picked || picked === el || picked.dataset.k === el.dataset.k) {
        const same = picked === el;
        picked?.classList.remove('on');
        picked = same ? null : el;
        return picked?.classList.add('on');
      }
      const a = picked;
      a.classList.remove('on');
      picked = null;
      if (a.dataset.v !== el.dataset.v) return [a, el].forEach(wrong);
      [a, el].forEach(x => { x.classList.add('good'); x.disabled = true; });
      if (!--left) finished();
    },
  });
}
const wrong = el => { el.classList.remove('on', 'shake'); void el.offsetWidth; el.classList.add('shake'); };
const finished = () => { $('.g-say h2', screen).textContent = t('Well done'); $('.grow', screen).insertAdjacentHTML('beforeend', foot(['next', t('Continue')])); };

// ---------- The tree of one root ----------

function tree(r) {
  const next = nextBranch(r, got()), full = isComplete(r, got()), rare = next && ready(r, next, got())[0].rare;
  const title = full ? t('Tree complete') : rare ? t('Only rare words are left') : t('{branch} is next', { branch: t(NAMES[next]) });
  const text = full ? t('{words} from three letters. Tap a branch to see its words.', { words: wordCount(r.words.length) }) : t(rare ? 'You know all the common ones already.' : 'Tap a branch to see its words.');
  page(`${head(t('Your tree'), 'Done')}${say(title, text)}${map(r.letters, meaning(r), b => {
    const all = onBranch(r, b), up = grownOf(all, got());
    if (!all.length) return null;
    return [b === next ? 'next' : up.length ? 'on' : '', up.length ? t('{n} of {total}', { n: up.length, total: all.length }) : b === next ? t('Start') : wordCount(all.length), up.length ? word(up[0].ar, r.letters) : ''];
  })}${full ? foot(['guess', t('Guess a new word')], ['back', t('Pick another root')]) : foot(['next', t('Open {branch}', { branch: t(NAMES[next]) })])}`);
  actions(screen, {
    back: picker, next: () => play(r, next), guess: () => guess(() => tree(r)),
    open: el => { const b = el.dataset.v; if (grownOf(onBranch(r, b), got()).length || !ready(r, b, got()).length) branch(r, b); else play(r, b); },
  });
}

function branch(r, b) {
  const all = [...onBranch(r, b)].sort((x, y) => (x.rare || 0) - (y.rare || 0)), n = grownOf(all, got()).length, can = ready(r, b, got()).length;
  const waiting = all.filter(w => !got()[w.id]);
  page(`${head(t(NAMES[b]))}${say(t('{n} of {total} grown', { n, total: all.length }), waiting.length ? t(waiting.every(w => w.rare) ? 'The dashed ones are rare, so they come last.' : 'The dashed ones haven’t grown yet.') : t('Tap a word to see how it’s built.'))}
    <div class="scroll g-list">${all.map(w => `<button class="line${got()[w.id] ? '' : ' rare'}" data-do="word" data-v="${w.id}"><span lang="en" dir="ltr">${esc(w.en)}</span>${word(w.ar, r.letters)}</button>`).join('')}</div>
    ${can ? foot(['grow', t('Grow more words')]) : foot(['back', t('Back to your tree')])}`);
  actions(screen, { back: () => tree(r), grow: () => play(r, b), word: el => sheet(r, all.find(w => w.id === el.dataset.v)) });
}

/** One word: how it's built, the same pattern in other roots, and a way to keep it. */
function sheet(r, w) {
  const p = patternOf(d, w), same = p ? shuffle(d.roots.filter(x => x !== r).flatMap(x => x.words.filter(o => o.pattern === w.pattern && patternOf(d, o) && !o.rare).map(o => ({ ...o, letters: x.letters })))).slice(0, 3) : [];
  const have = findDuplicate(state.words, w.en, w.ar);
  pull(`<div class="g-big">${word(w.ar, r.letters)}</div><h2 class="gold" lang="en" dir="ltr">${esc(w.en)}</h2>${tiles(pieces(w.ar, r.letters))}<p class="soft">${mix(why(r, w))}</p>
    ${same.length ? `<small class="g-same-t">${t('The same pattern in other roots')}</small><div class="g-same">${same.map(example).join('')}</div>` : ''}
    <button class="main" data-do="add"${have ? ' disabled' : ''}>${t(have ? 'Already in your words' : 'Add to my words')}</button><button class="plain" data-do="close">${t('Close')}</button>`, {
    close: closeLayer,
    add: () => {
      closeLayer();
      const undo = change({ put: [newWord(w.en, w.ar)] });
      toast(t('Added to your words'), t('Undo'), undo);
    },
  });
}
const example = e => `<div>${word(e.ar, e.letters)}<span lang="en" dir="ltr">${esc(e.en)}</span></div>`;
function pull(html, table) {
  openLayer(`<div class="scrim" data-do="close"></div><section class="sheet g-sheet">${html}</section>`, table);
  dragClose($('.sheet', layer), 'y', closeLayer);
}

// ---------- Guessing words from other roots ----------

function guess(done) {
  const list = guesses(d, got()), total = list.length;
  let i = 0, right = 0;
  if (!total) { done(); return toast(t('You’ve grown every word there is to guess')); }
  const next = () => {
    if (i === total) { done(); return toast(t('You guessed {n} of {total}', { n: right, total })); }
    const g = list[i++];
    page(`${bar(t('Guess a new word'), (i - 1) / total)}${say(t('You know {word}, {meaning}', { word: g.known.ar, meaning: quoted(g.known.en) }), t('This word has the same pattern. {root}', { root: rootLine(g.root) }))}
      ${stage(236, medal(220, 118, 232, g.word.ar))}<div class="g-opts n3">${g.options.map(o => option(o.id, `<span lang="en" dir="ltr">${esc(o.en)}</span>`, 'en')).join('')}</div><p class="soft g-note"></p>`);
    $('.medal b', screen).classList.add('g-large');
    actions(screen, {
      leave: done, next,
      pick: el => {
        const ok = el.dataset.v === g.word.id;
        if (ok) right++;
        settle(el, ok, g.word.id);
        $('.g-note', screen).innerHTML = mix(why(g.root, g.word));
        $('.grow', screen).insertAdjacentHTML('beforeend', foot(['next', t(i < total ? 'Next word' : 'Finish')]));
      },
    });
  };
  next();
}
/** Show which answer was right, and stop taking more. */
function settle(el, ok, rightOne) {
  if (!ok) el.classList.add('bad');
  $$('.opt', screen).forEach(o => { o.disabled = true; if (o.dataset.v === rightOne) o.classList.add('good'); });
}

// ---------- Learning the patterns ----------

const ofBranch = b => d.patterns.filter(p => p.branch === b);
const fresh = list => list.filter(p => !known()[p.id]);
const fadingOnes = () => d.patterns.filter(p => isFading(known()[p.id]));

function learnTree() {
  const fading = fadingOnes(), next = BRANCHES.find(b => fresh(ofBranch(b)).length), none = fresh(d.patterns).length === d.patterns.length;
  const [title, text] = fading.length ? [t(fading.length === 1 ? '1 pattern is fading' : '{n} patterns are fading', { n: fading.length }), t('You haven’t used them in a while. A quick review brings them back.')]
    : none ? [t('Five kinds of words'), t('{letters} stands for any three root letters.', { letters: three(F) })]
      : next ? [t('{branch} is next', { branch: t(NAMES[next]) }), t('Tap a branch to see its patterns.')] : [t('Your tree is full'), t('Tap a branch to see its patterns.')];
  page(`${head(t('Pattern tree'), 'Done')}${say(title, text)}${map(F, t('any root'), b => {
    const all = ofBranch(b), n = all.length - fresh(all).length, old = all.filter(p => isFading(known()[p.id])).length;
    return [old ? 'dim' : b === next && !fading.length ? 'next' : n ? 'on' : '', old ? t('{n} to review', { n: old }) : n && n < all.length ? t('{n} of {total}', { n, total: all.length }) : patternCount(all.length), n ? word(all[0].ar, F) : ''];
  })}${fading.length ? foot(['review', t(fading.length === 1 ? 'Review 1 pattern' : 'Review {n} patterns', { n: fading.length })]) : next ? foot(['next', none ? t('Start with {branch}', { branch: t(NAMES[next]) }) : t('Open {branch}', { branch: t(NAMES[next]) })]) : foot(['all', t('Practice them all')])}`);
  actions(screen, { back: picker, open: el => patternsOn(el.dataset.v), next: () => lessons(fresh(ofBranch(next)), () => learnTree()), review: () => review(fading), all: () => review(d.patterns) });
}

function patternsOn(b) {
  const all = ofBranch(b), left = fresh(all);
  page(`${head(t(NAMES[b]))}${say(t(ABOUT[b]), t('{patterns}, each with a real word', { patterns: patternCount(all.length) }))}
    <div class="scroll g-list">${all.map(p => `<button class="line two${known()[p.id] ? (isFading(known()[p.id]) ? ' dim' : '') : ' rare'}" data-do="pattern" data-v="${p.id}"><span>${mix(makes(p))}<small lang="en" dir="ltr">${esc(p.examples[0].en)}</small></span><span class="ar-side" dir="rtl">${word(p.ar, F)}<em lang="ar">${wrapParts(p.examples[0].ar, rootChars(p.examples[0].ar, p.examples[0].letters), 'r')}</em></span></button>`).join('')}</div>
    ${left.length ? foot(['learn', t(left.length === all.length ? 'Start' : 'Learn more patterns')]) : foot(['back', t('Back to your tree')])}`);
  const back = () => patternsOn(b);
  actions(screen, { back: learnTree, learn: () => lessons(left, learnTree), pattern: el => patternSheet(d.byId.get(el.dataset.v), back) });
}

function patternSheet(p, back) {
  const e = p.examples[0];
  pull(`<div class="g-big">${word(p.ar, F)}</div><h2 class="gold">${mix(makes(p))}</h2>${tiles(pieces(e.ar, e.letters))}<p class="soft">${mix(how(p))}</p>
    <div class="g-same">${p.examples.map(example).join('')}</div><button class="main" data-do="practice">${t('Practice this pattern')}</button><button class="plain" data-do="close">${t('Close')}</button>`, {
    close: closeLayer, practice: () => { closeLayer(true); lessons([p], back); },
  });
}

/** A few patterns at a time: see how one works, then try it on another root. */
function lessons(list, done) {
  const queue = list.slice(0, 3), total = queue.length;
  let i = 0;
  const teach = () => {
    const p = queue[0];
    if (!p) return done();
    page(`${bar(t(NAMES[p.branch]), i / total)}${say(ui === 'ar' ? makes(p) : cap(makes(p)), how(p))}${tiles(pieces(p.ar, F))}<div class="g-big">${word(p.ar, F)}</div><p class="soft g-note">${t('Now with real roots')}</p>
      <div class="g-list">${p.examples.map(e => `<div class="line"><span lang="en" dir="ltr">${esc(e.en)}</span>${word(e.ar, e.letters)}</div>`).join('')}</div>${foot(['next', t('Try it')])}`);
    actions(screen, { leave: done, next: () => attempt(p) });
  };
  const attempt = p => {
    const x = tryOut(d, p);
    page(`${bar(t(NAMES[p.branch]), (i + .5) / total)}${say(t('Make {word}', { word: quoted(x.word.en) }), rootLine({ letters: x.letters, ...x.root }) + ' ' + t('Use the pattern you just learned.'))}
      ${tiles(pieces(p.ar, F))}<div class="g-opts n3 gap-top">${x.options.map(o => option(o, arabic(o))).join('')}</div><p class="soft g-note"></p>`);
    actions(screen, {
      leave: done,
      again: teach, next: () => { queue.shift(); i++; teach(); },
      pick: el => {
        const ok = el.dataset.v === x.word.ar;
        settle(el, ok, x.word.ar);
        save({ patterns: { ...known(), ...(ok && { [p.id]: reviewed(known()[p.id], true) }) } });
        $('.g-tiles', screen).outerHTML = tiles(pieces(x.word.ar, x.letters));
        $('.g-note', screen).innerHTML = mix(ok ? t('Right: {how}', { how: how(p) }) : t('It’s {word}. {how}', { word: x.word.ar, how: how(p) }));
        $('.grow', screen).insertAdjacentHTML('beforeend', ok ? foot(['next', t(queue.length > 1 ? 'Next pattern' : 'Finish')]) : foot(['again', t('Look at it again')]));
      },
    });
  };
  teach();
}

function review(list) {
  const queue = shuffle(list).slice(0, 10).map(p => ({ p, again: false })), total = queue.length;
  let right = 0;
  const next = () => {
    if (!queue.length) { learnTree(); return toast(t('Review finished')); }
    const { p, again } = queue.shift(), e = shuffle(p.examples)[0];
    page(`${bar(t('Review'), right / total)}${say(t('What does this pattern make?'), t('Think of {word}, {meaning}.', { word: e.ar, meaning: quoted(e.en) }))}
      ${stage(244, medal(220, 122, 236, p.ar))}<div class="g-opts n3">${meanings(d, p).map(o => option(o.id, `<span>${mix(makes(o))}</span>`, 'en')).join('')}</div><p class="soft g-note"></p>`);
    $('.medal b', screen).classList.add('g-large');
    actions(screen, {
      leave: learnTree, next,
      pick: el => {
        const ok = el.dataset.v === p.id;
        settle(el, ok, p.id);
        if (ok) right++; else queue.push({ p, again: true });
        if (!ok || !again) save({ patterns: { ...known(), [p.id]: reviewed(known()[p.id], ok) } });
        $('.g-note', screen).innerHTML = mix(how(p));
        $('.grow', screen).insertAdjacentHTML('beforeend', foot(['next', t(queue.length ? 'Next pattern' : 'Finish')]));
      },
    });
  };
  next();
}
