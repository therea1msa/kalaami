// Word patterns: solve words, collect them on trees of one root each, and learn the patterns those words follow.
import { state, set, change, newWord } from './store.js';
import { esc, shuffle, wrapParts, findDuplicate } from './logic.js';
import { starPath } from './art.js';
import { $, $$, screen, layer, actions, nav, toast, openLayer, closeLayer, dragClose } from './ui.js';
import { t, ui, num, quoted, wordCount, patternCount } from './lang.js';
import { loadRoots } from './roots.js';
import { BRANCHES, rootChars, pieces, patternOf, onBranch, grownOf, isComplete, isLearned, ready, isFading, reviewed, tryOut, meanings, ownWords, dueWords, oneRoot, mixedRoots, ROUND, OPEN_MIXED } from './trees.js';
import { NAMES, ABOUT, F, got, known, misses, save, mix, say, head, bar, foot, page, word, tiles, option, arabic, meaning, makes, how, three, rootLine, cap, medal, stage, map, why, settle, example } from './grow-ui.js';
import { play } from './solve.js';

let d, own = new Set(), from = 0; // the data, the words that came from the person's own list, and how far the page was scrolled

/** Open the game, once its roots are here. */
export async function trees() {
  try { d = await loadRoots(); } catch { return toast(t('Couldn’t open word patterns. Check your connection and try again.')); }
  // Words the person already has start on their trees, unless they were missed here.
  own = new Set(ownWords(d, state.words).map(w => w.id));
  const add = [...own].filter(id => !got()[id] && !misses()[id]);
  if (add.length) save({ words: { ...got(), ...Object.fromEntries(add.map(id => [id, Date.now()])) } });
  from = 0;
  picker();
}

// ---------- The first page ----------

const learnedRoots = () => d.roots.filter(r => isLearned(r, got()));
/** The root being learned: the one picked last, or the first that is started but not learned, or the first new one. */
const current = () => {
  const open = d.roots.filter(r => !isLearned(r, got()));
  return open.find(r => r.id === state.settings.root) || open.find(r => grownOf(r.words, got()).length) || open[0] || null;
};
/** How far a root is. Rare words are extra, so they don't count until the root is learned. */
const far = r => { const list = isLearned(r, got()) ? r.words : r.words.filter(w => !w.rare); return { n: grownOf(list, got()).length, total: list.length }; };

function solveRoot(r) {
  set({ root: r.id });
  play(d, oneRoot(d, r, state.settings.trees), { root: r, done: () => tree(r), more: () => solveRoot(r) });
}
function solveMixed() {
  play(d, mixedRoots(d, state.settings.trees), { done: picker, more: solveMixed });
}

function picker() {
  const learned = d.patterns.filter(p => known()[p.id]).length, fading = d.patterns.filter(p => isFading(known()[p.id])).length;
  const line = fading ? t('{n} to review', { n: fading }) : learned ? t('{n} of {total} learned', { n: learned, total: d.patterns.length }) : t('One tree shows how Arabic builds its words.');
  const now = current(), done = learnedRoots().length, open = done >= OPEN_MIXED, back = dueWords(d, misses());
  const started = d.roots.filter(r => grownOf(r.words, got()).length), rest = d.roots.filter(r => !started.includes(r));
  const card = r => {
    const n = grownOf(r.words, got()).length, full = isLearned(r, got());
    return `<button class="${full ? 'full' : ''}" data-do="root" data-v="${r.id}" aria-label="${esc(three(r.letters))}, ${esc(meaning(r))}. ${wordCount(n)}"><b lang="ar" dir="rtl">${three(r.letters)}</b><span>${esc(meaning(r))}</span>${n ? `<small>${full ? t('Learned') : wordCount(n)}</small>` : ''}</button>`;
  };
  const names = back.slice(0, 2).map(x => x.w.ar);
  page(`${head(t('Word patterns'), 'Done')}<div class="scroll"><div class="g-hero"><div class="top"><svg width="74" height="74" viewBox="0 0 150 150"><path d="${starPath(75, 75, 73)}" fill="#1B1310" stroke="#DBA84F" stroke-width="3"/><text x="75" y="95" text-anchor="middle" fill="#F3C77A" lang="ar">؟</text></svg><span><b>${t('Work it out')}</b><small>${t('5 words a round. Solve each one, and it goes on a tree.')}</small></span></div>
      ${back.length ? `<p class="g-back">${mix(back.length === 1 ? t('1 word is back to try again: {a}', { a: names[0] }) : t('{n} words are back to try again: {a}, {b}', { n: back.length, a: names[0], b: names[1] }))}</p>` : ''}
      ${now ? `<button class="g-mode" data-do="one"><b>${t('One root')}</b><small>${mix(t('{letters}, {meaning}', { letters: three(now.letters), meaning: meaning(now) }))} · ${t('{n} of {total}', far(now))}</small></button>` : ''}
      <button class="g-mode${open ? '' : ' shut'}${now ? ' second' : ''}" data-do="mixed"><b>${t('Mixed roots')}</b><small>${open ? t('From the {n} roots you’ve learned', { n: done }) : t('Learn {total} roots to open it. {n} so far.', { total: OPEN_MIXED, n: done })}</small></button></div>
    <button class="g-learn" data-do="learn"><svg width="58" height="58" viewBox="0 0 150 150"><path d="${starPath(75, 75, 73)}" fill="#1B1310" stroke="#DBA84F" stroke-width="3"/><text x="75" y="88" text-anchor="middle" fill="#F3C77A" lang="ar">فعل</text></svg><span><b>${t('Learn the patterns')}</b><small>${line}</small></span></button>
    ${started.length ? `<h3 class="g-sec">${t('Your trees')}</h3><div class="g-roots mine">${started.map(card).join('')}</div>` : ''}
    <h3 class="g-sec">${t(started.length ? 'More roots' : 'Pick a root')}</h3><div class="g-roots rest">${rest.map(card).join('')}</div></div>`);
  const list = $('.scroll', screen);
  list.scrollTop = from;
  const away = go => el => { from = list.scrollTop; go(el); };
  actions(screen, {
    back: () => nav.go('home'), learn: away(learnTree), one: away(() => solveRoot(now)),
    mixed: el => (open ? away(solveMixed)(el) : toast(t(OPEN_MIXED - done === 1 ? 'Learn 1 more root to open Mixed roots' : 'Learn {n} more roots to open Mixed roots', { n: OPEN_MIXED - done }))),
    root: away(el => tree(d.roots.find(x => x.id === el.dataset.v))),
  });
}

// ---------- The tree of one root ----------

/** The button that solves more words of a root. */
const solveText = r => (isComplete(r, got()) ? t('Practice these words') : isLearned(r, got()) ? t('Solve the rare words') : t('Solve {n} words', { n: Math.min(ROUND, r.words.length) }));

function tree(r) {
  const up = grownOf(r.words, got()), mine = up.filter(w => own.has(w.id)).length, full = isComplete(r, got()), knows = isLearned(r, got());
  const [title, text] = full ? [t('Tree complete'), t('{words} from three letters. Tap a branch to see its words.', { words: wordCount(r.words.length) })]
    : knows ? [t('You’ve learned this root'), t('Only rare words are left.')]
      : !up.length ? [t('A new tree'), t('Solve its words, and each one goes on a branch.')]
        : mine === up.length ? [t(mine === 1 ? 'You already know 1 of these' : 'You already know {n} of these', { n: mine }), t('What’s in your words starts on the tree.')]
          : [t('{n} of {total} on the tree', far(r)), t('Tap a branch to see its words.')];
  page(`${head(t('Your tree'), 'Done')}${say(title, text)}${map(r.letters, meaning(r), b => {
    const all = onBranch(r, b), on = grownOf(all, got());
    if (!all.length) return null;
    return [on.length ? 'on' : '', on.length ? t('{n} of {total}', { n: on.length, total: all.length }) : wordCount(all.length), on.length ? word(on[0].ar, r.letters) : ''];
  })}${full ? foot(['solve', solveText(r)], ['back', t('Pick another root')]) : foot(['solve', solveText(r)])}`);
  actions(screen, { back: picker, solve: () => solveRoot(r), open: el => branch(r, el.dataset.v) });
}

function branch(r, b) {
  const all = onBranch(r, b), up = grownOf(all, got()), left = all.length - up.length;
  page(`${head(t(NAMES[b]))}${say(t('{n} of {total} on the tree', { n: up.length, total: all.length }), up.length ? t('Tap a word to see how it’s built.') : t(ABOUT[b]))}
    <div class="scroll g-list">${up.map(w => `<button class="line" data-do="word" data-v="${w.id}"><span lang="en" dir="ltr">${esc(w.en)}</span>${word(w.ar, r.letters)}${own.has(w.id) ? `<i class="g-own">${t('From your words')}</i>` : ''}</button>`).join('')}
    ${left ? `<p class="soft g-note">${t(left === 1 ? '1 more to solve. It stays hidden, so nothing is given away.' : '{n} more to solve. They stay hidden, so nothing is given away.', { n: left })}</p>` : ''}</div>
    ${foot(['solve', solveText(r)])}`);
  actions(screen, { back: () => tree(r), solve: () => solveRoot(r), word: el => sheet(r, all.find(w => w.id === el.dataset.v)) });
}

/** One word: how it's built, the same pattern in other roots, and a way to keep it. */
function sheet(r, w) {
  const p = patternOf(d, w), same = p ? shuffle(d.roots.filter(x => x !== r).flatMap(x => x.words.filter(o => o.pattern === w.pattern && patternOf(d, o) && !o.rare).map(o => ({ ...o, letters: x.letters })))).slice(0, 3) : [];
  const have = findDuplicate(state.words, w.en, w.ar);
  pull(`<div class="g-big">${word(w.ar, r.letters)}</div><h2 class="gold" lang="en" dir="ltr">${esc(w.en)}</h2>${tiles(pieces(w.ar, r.letters))}<p class="soft">${mix(why(d, r, w))}</p>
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
function pull(html, table) {
  openLayer(`<div class="scrim" data-do="close"></div><section class="sheet g-sheet">${html}</section>`, table);
  dragClose($('.sheet', layer), 'y', closeLayer);
}

// ---------- Learning the patterns ----------

const ofBranch = b => d.patterns.filter(p => p.branch === b);
const fresh = list => list.filter(p => !known()[p.id]);
const fadingOnes = () => d.patterns.filter(p => isFading(known()[p.id]));

/** The whole tree of patterns. It is always complete, so there is one place to look them all up. */
function learnTree() {
  const fading = fadingOnes(), next = BRANCHES.find(b => fresh(ofBranch(b)).length), n = d.patterns.length - fresh(d.patterns).length;
  const [title, text] = fading.length ? [t(fading.length === 1 ? '1 pattern is fading' : '{n} patterns are fading', { n: fading.length }), t('You haven’t used them in a while. A quick review brings them back.')]
    : [t('All {n} patterns', { n: d.patterns.length }), n ? t('You’ve learned {n}. Tap a branch to see its patterns.', { n }) : t('{letters} stands for any three root letters.', { letters: three(F) })];
  page(`${head(t('Pattern tree'), 'Done')}${say(title, text)}${map(F, t('any root'), b => {
    const all = ofBranch(b), old = all.filter(p => isFading(known()[p.id])).length;
    return [old ? 'dim' : 'on', old ? t('{n} to review', { n: old }) : patternCount(all.length), word(all[0].ar, F)];
  })}${fading.length ? foot(['review', t(fading.length === 1 ? 'Review 1 pattern' : 'Review {n} patterns', { n: fading.length })]) : next ? foot(['next', t(n ? 'Learn more patterns' : 'Learn them step by step')]) : foot(['all', t('Practice them all')])}`);
  actions(screen, { back: picker, open: el => patternsOn(el.dataset.v), next: () => lessons(fresh(ofBranch(next)), () => learnTree()), review: () => review(fading), all: () => review(d.patterns) });
}

function patternsOn(b) {
  const all = ofBranch(b), left = fresh(all);
  page(`${head(t(NAMES[b]))}${say(t(ABOUT[b]), t('{patterns}, each with a real word', { patterns: patternCount(all.length) }))}
    <div class="scroll g-list">${all.map(p => `<button class="line two${known()[p.id] ? (isFading(known()[p.id]) ? ' dim' : ' known') : ''}" data-do="pattern" data-v="${p.id}"><span>${mix(makes(p))}<small lang="en" dir="ltr">${esc(p.examples[0].en)}</small></span><span class="ar-side" dir="rtl">${word(p.ar, F)}<em lang="ar">${wrapParts(p.examples[0].ar, rootChars(p.examples[0].ar, p.examples[0].letters), 'r')}</em></span></button>`).join('')}</div>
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
