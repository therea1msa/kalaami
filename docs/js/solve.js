// "Work it out": a round of five words. Each one is worked out from its root and pattern, built from pieces,
// or found by its root, and then goes on its tree. A missed word comes back a few days later.
import { state, change, newWord } from './store.js';
import { esc, shuffle, wrapParts, findDuplicate } from './logic.js';
import { $, $$, screen, actions, nav, toast, hideToast } from './ui.js';
import { icon } from './art.js';
import { t, ui, quoted, wordCount } from './lang.js';
import { patternOf, letters, joined, added, madeWith, alikeIn, rootChars, choices, rootChoices, tray, loose, shortOf, clueChoices, actionPairs, sorting, grownOf, isLearned, backOn, ROUND, OPEN_MIXED } from './trees.js';
import { NAMES, F, cap, got, known, misses, save, mix, say, bar, foot, page, word, option, arabic, meaning, three, rootLine, sprout, why, wrong } from './grow-ui.js';

const short = p => shortOf(p)[ui === 'ar' ? 1 : 0];
const english = s => `<span lang="en" dir="ltr">${esc(s)}</span>`;
const day = time => backOn(time).toLocaleDateString(ui === 'ar' ? 'ar' : 'en-US', { weekday: 'long' });

/** Play a round. `list` comes from the rules; `done` leaves for where it started, and `more` makes another round. */
export function play(d, list, { root = null, done, more }) {
  const marks = list.map(() => ''), results = [], before = d.roots.filter(r => isLearned(r, got())).length;
  let i = -1, slips = 0;
  const top = () => hideToast() ?? `<div class="r-top"><button class="leave" data-do="leave" aria-label="${t('Leave the round')}">${icon('x', 26)}</button><div class="dots" role="img" aria-label="${t('Word {n} of {total}', { n: Math.min(i + 1, list.length), total: list.length })}">${marks.map((m, k) => `<i class="${m || (k === i ? 'now' : '')}"></i>`).join('')}</div><span></span></div>`;
  const on = table => actions(screen, { leave: done, ...table });
  const title = x => (x.back ? t('This one is back') : null);

  const next = () => {
    if (++i === list.length) return over();
    slips = 0;
    const x = list[i];
    ({ solve: findRoot, build, pick: pickRoot, choose })[x.kind](x);
  };

  /** The word is done: keep it, or bring it back in a few days. */
  const settleWord = x => {
    const missed = slips >= 1, now = Date.now(), had = !!got()[x.w.id], first = !grownOf(x.root.words, got()).length, later = { ...misses() };
    delete later[x.w.id];
    if (missed) later[x.w.id] = now;
    const p = patternOf(d, x.w), k = p && !missed && known()[p.id];
    save({ misses: later, ...(!missed && !had && { words: { ...got(), [x.w.id]: now } }), ...(k && { patterns: { ...known(), [p.id]: [k[0], now] } }) });
    marks[i] = missed ? 'missed' : 'done';
    results.push({ ...x, missed, now, fresh: !missed && !had, first: !missed && !had && first });
    return results.at(-1);
  };
  /** What to press after an answer: onto the tree, or on to the next word. */
  const after = r => {
    const have = findDuplicate(state.words, r.w.en, r.w.ar);
    on({
      grow: () => grown(r), next,
      add: el => {
        el.disabled = true; el.textContent = t('Already in your words');
        const undo = change({ put: [newWord(r.w.en, r.w.ar)] });
        toast(t('Added to your words'), t('Undo'), () => { undo(); if (el.isConnected) { el.disabled = false; el.textContent = t('Add to my words'); } });
      },
    });
    const html = foot(r.fresh ? ['grow', t('Put it on the tree')] : ['next', t(i < list.length - 1 ? 'Next word' : 'Finish')], ['add', t(have ? 'Already in your words' : 'Add to my words')]);
    $('.grow', screen).insertAdjacentHTML('beforeend', html);
    if (have) $('.g-foot .quiet', screen).disabled = true;
  };
  const verdict = r => (r.missed ? `<p class="soft g-note">${t('You’ll see it again on {day}.', { day: day(r.now) })}</p>` : '');

  function grown(r) {
    const all = r.root.words.length, n = grownOf(r.root.words, got()).length;
    page(`${top()}${say(t(r.first ? 'A new tree' : 'On the tree'), r.first ? t('It’s your first word from this root.') : t('{n} of {total} on this tree.', { n, total: all }))}
      ${sprout(r.root, `<div class="leaf grown">${word(r.w.ar, r.root.letters)}${english(r.w.en)}</div>`)}${foot(['next', t(i < list.length - 1 ? 'Next word' : 'Finish')])}`);
    on({ next });
  }

  // ---------- Work it out ----------

  const clue = (look, label, html) => `<div class="clue ${look}"><small>${t(label)}</small>${html || '<em>?</em>'}</div>`;
  const rootClue = r => `<b lang="ar" dir="rtl">${three(r.letters)}</b><span>${esc(meaning(r))}</span>`;
  const patternClue = (r, w) => {
    const list = added(w.ar, r.letters), p = patternOf(d, w), look = list.length === 1 && list[0][0] === 0 ? loose(list[0][1]) : wrapParts(p.ar, rootChars(p.ar, F), 'f');
    return `<b class="shape" lang="ar" dir="rtl">${look}</b><span class="${short(p).length > 22 ? 'long' : ''}">${mix(short(p))}</span>`;
  };
  const board = (x, step) => `<div class="clues">${clue(step ? 'done' : 'now', 'Root', step ? rootClue(x.root) : '')}<i>+</i>${clue(step > 1 ? 'done' : step ? 'now' : '', 'Pattern', step > 1 ? patternClue(x.root, x.w) : '')}<i>=</i>${step > 2 ? clue('win' + (/[^ ]{11}/.test(x.w.en) ? ' tight' : ''), 'Meaning', english(x.w.en)) : clue(step > 1 ? 'now' : '', 'Meaning')}</div>`;
  const big = (x, html = x.w.ar) => `<div class="w-word" lang="ar" dir="rtl">${html}</div>`;
  /** The word with what was added in gold. */
  const gold = x => { const is = rootChars(x.w.ar, x.root.letters); return wrapParts(x.w.ar, k => !is(k), 'g'); };

  function findRoot(x) {
    const list = joined(x.w.ar, x.root.letters), plain = letters(x.w.ar, x.root.letters);
    page(`${top()}${say(title(x) || t('1. Find the root'), title(x) ? t('What’s the root? Tap its three letters.') : t('Tap the three main letters.'))}${big(x)}
      <div class="w-let n${list.length}" lang="ar">${list.map((p, k) => `<button data-do="tap" data-v="${k}">${p.text}</button>`).join('')}</div>${board(x, 0)}`);
    on({
      next: () => spot(x),
      tap: el => {
        const p = plain[el.dataset.v];
        if (el.disabled) return;
        el.disabled = true;
        if (!p.root) {
          slips += .5; el.classList.add('no'); wrong(el);
          retitle(t('Not that one'), t('{letter} was added. Look for the letters it was added to.', { letter: p.text }));
          return;
        }
        el.classList.add('hit');
        if ($$('.w-let .hit', screen).length < 3) return;
        const tiles = $$('.w-let button', screen);
        tiles.forEach((b, k) => { b.disabled = true; b.classList.toggle('add', !plain[k].root); b.classList.remove('no', 'shake'); });
        const extra = plain.filter(q => !q.root);
        retitle(t('That’s the root'), t('{letters} means {meaning}.', { letters: three(x.root.letters), meaning: meaning(x.root) }));
        $('.clues', screen).outerHTML = board(x, 1);
        $('.grow', screen).insertAdjacentHTML('beforeend', `<p class="soft g-note">${mix(extra.length === 1 ? t('{letter} is left over. It was added to the root, so it’s your next clue.', { letter: extra[0].text }) : t('The gold letters are left over. They were added to the root, so they’re your next clue.'))}</p>${foot(['next', t('Continue')])}`);
      },
    });
  }

  function spot(x) {
    const p = patternOf(d, x.w), list = added(x.w.ar, x.root.letters), pair = alikeIn(d, x.root, x.w, got());
    const lead = list.length === 1 && list[0][0] === 0 ? t('These words start with {piece} too. What does it make?', { piece: loose(list[0][1]) }) : t('These words are built the same way. What does it make?');
    page(`${top()}${say(t('2. Spot the pattern'), lead)}${big(x)}<div class="w-like">${pair.map(e => `<div><b lang="ar" dir="rtl">${gold({ w: e, root: e })}</b>${english(e.en)}</div>`).join('')}</div>${board(x, 1)}
      <div class="g-opts n3">${clueChoices(d, p).map(o => option(o.id, `<span>${mix(short(o))}</span>`, 'en')).join('')}</div>`);
    on({
      pick: el => {
        if (el.dataset.v === p.id) return right(el, () => combine(x));
        miss(el);
        retitle(t('Not this one'), t('Look at {a}, {a2}, and {b}, {b2}. What do they have in common?', { a: pair[0].ar, a2: quoted(pair[0].en), b: pair[1].ar, b2: quoted(pair[1].en) }));
      },
    });
  }

  function combine(x) {
    const p = patternOf(d, x.w);
    page(`${top()}${say(t('3. Put them together'), t('{a} + {b}. What could it be?', { a: cap(short(p)), b: meaning(x.root) }))}${big(x)}${board(x, 2)}
      <div class="g-opts n3">${choices(x.root, x.w, 3).map(o => option(o.id, english(o.en), 'en')).join('')}</div>`);
    on({
      pick: el => {
        if (el.dataset.v === x.w.id) return right(el, () => solved(x));
        miss(el);
        const o = x.root.words.find(w => w.id === el.dataset.v), q = patternOf(d, o);
        retitle(t('Close, but look again'), q && short(q) !== short(p) ? t('That would be {word}. Your clue says: {clue}.', { word: o.ar, clue: short(p) }) : t('That would be {word}. Look at both clues again.', { word: o.ar }));
      },
    });
  }

  function solved(x) {
    const r = settleWord(x);
    page(`${top()}${say(t('You worked it out'), t('{word} means {meaning}.', { word: x.w.ar, meaning: quoted(x.w.en) }))}${big(x, gold(x))}${board(x, 3)}${verdict(r)}`);
    after(r);
  }

  // ---------- Build the word ----------

  const needs = x => { const p = patternOf(d, x.w); return p ? t('Root: {root}. You need: {clue}.', { root: meaning(x.root), clue: short(p) }) : t('Root: {root}.', { root: meaning(x.root) }); };

  function build(x) {
    const want = added(x.w.ar, x.root.letters).length, pieces = tray(x.root, x.w);
    let held = null, placed = []; // the piece in hand, and [place, piece number]
    page(`${top()}${say('', '')}<div class="b-word" lang="ar" dir="rtl"></div><p class="soft g-note">${mix(needs(x))}</p><p class="b-cap">${t('Pieces')}</p>
      <div class="b-tray" lang="ar" dir="rtl">${pieces.map((s, k) => `<button data-do="hold" data-v="${k}">${loose(s)}</button>`).join('')}</div>`);
    const ask = () => retitle(t('Make {word}', { word: quoted(x.w.en) }), (x.back ? t('This one is back') + '. ' : '') + t(want === 1 ? 'Tap a piece, then tap where it goes.' : 'It takes 2 pieces. Tap one, then tap where it goes.'));
    const draw = () => {
      $('.b-word', screen).innerHTML = [0, 1, 2, 3].map(at => {
        const here = placed.find(q => q[0] === at);
        const slot = here ? `<button class="n" data-do="take" data-v="${here[1]}">${loose(pieces[here[1]])}</button>` : `<button class="gap${held !== null ? ' go' : ''}" data-do="put" data-v="${at}" aria-label="${t('Place {n}', { n: at + 1 })}"></button>`;
        return slot + (at < 3 ? `<b>${x.root.letters[at]}</b>` : '');
      }).join('');
      $$('.b-tray button', screen).forEach((b, k) => { b.classList.toggle('on', held === k); b.classList.toggle('gone', placed.some(q => q[1] === k)); });
    };
    let stuck = false; // a wrong word is showing
    const clear = () => { if (stuck) { stuck = false; placed = []; ask(); } };
    on({
      hold: el => { const k = +el.dataset.v; clear(); if (placed.some(q => q[1] === k)) return; held = held === k ? null : k; draw(); },
      take: el => { if (stuck) clear(); else placed = placed.filter(q => q[1] !== +el.dataset.v); held = null; draw(); },
      put: el => {
        clear();
        if (held === null) { $$('.b-tray button', screen).forEach(b => !b.classList.contains('gone') && wrong(b)); return draw(); }
        placed.push([+el.dataset.v, held]); held = null; draw();
        if (placed.length < want) return;
        const list = placed.map(([at, k]) => [at, pieces[k]]).sort((a, b) => a[0] - b[0]), made = madeWith(x.root, list);
        if (made?.id === x.w.id) return right(null, () => built(x));
        slips++; stuck = true;
        $$('.b-word .n', screen).forEach(b => { b.classList.add('bad'); wrong(b); });
        const q = made && patternOf(d, made);
        retitle(made ? t('That makes {word}', { word: quoted(made.en) }) : t('Not a word we know'), made ? t('It’s {word}. {clue} Try another piece.', { word: made.ar, clue: q ? t('That pattern makes: {clue}.', { clue: short(q) }) : '' }).replace(/ {2}/g, ' ') : t('Try another piece, or another place.'));
      },
    });
    ask(); draw();
  }

  function built(x) {
    const r = settleWord(x);
    page(`${top()}${say(t('You made it'), t('{word} means {meaning}.', { word: x.w.ar, meaning: quoted(x.w.en) }))}
      <div class="b-word" lang="ar" dir="rtl">${joined(x.w.ar, x.root.letters).map(p => `<b class="${p.root ? '' : 'n'}">${p.text}</b>`).join('')}</div>${big(x, gold(x))}<p class="soft g-note">${mix(why(d, x.root, x.w))}</p>${verdict(r)}`);
    after(r);
  }

  // ---------- Pick the root ----------

  function pickRoot(x) {
    const list = joined(x.w.ar, x.root.letters), p = patternOf(d, x.w), options = rootChoices(d, x.root, x.w, got());
    page(`${top()}${say(title(x) || t('Which root makes {word}?', { word: quoted(x.w.en) }), title(x) ? t('Which root makes {word}?', { word: quoted(x.w.en) }) : t('This pattern makes: {clue}.', { clue: short(p) }))}
      <div class="b-word" lang="ar" dir="rtl">${list.map(q => (q.root ? '<b class="hole"></b>' : `<b class="n">${q.text}</b>`)).join('')}</div><p class="b-cap">${t('Roots')}</p>
      <div class="r-opts" lang="ar">${options.map(o => `<button class="opt" data-do="pick" data-v="${o.root.id}"><b dir="rtl">${three(o.root.letters)}</b></button>`).join('')}</div>`);
    on({
      pick: el => {
        const o = options.find(q => q.root.id === el.dataset.v);
        if (o.root === x.root) return right(el, () => picked(x, options));
        miss(el);
        retitle(t('Not this one'), t('{letters} means {meaning}. Which root fits {word}?', { letters: three(o.root.letters), meaning: meaning(o.root), word: quoted(x.w.en) }));
      },
    });
  }

  function picked(x, options) {
    const r = settleWord(x), others = options.filter(o => o.root !== x.root && o.word);
    page(`${top()}${say(t('That’s it'), t('{letters} means {meaning}, so {word} is {english}.', { letters: three(x.root.letters), meaning: meaning(x.root), word: x.w.ar, english: quoted(x.w.en) }))}
      <div class="b-word" lang="ar" dir="rtl">${joined(x.w.ar, x.root.letters).map(p => `<b class="${p.root ? '' : 'n'}">${p.text}</b>`).join('')}</div>${big(x, gold(x))}
      ${others.length ? `<p class="soft g-note">${t('The same pattern with other roots:')}</p><div class="w-like">${others.map(o => `<div><b lang="ar" dir="rtl">${gold({ w: o.word, root: o.root })}</b>${english(o.word.en)}</div>`).join('')}</div>` : ''}${verdict(r)}`);
    after(r);
  }

  // ---------- Words with nothing to work out ----------

  function choose(x) {
    page(`${top()}${say(title(x) || t('Which word means {word}?', { word: quoted(x.w.en) }), rootLine(x.root))}
      ${sprout(x.root, `<div class="leaf ask">${english(x.w.en)}</div>`)}<div class="g-opts n3">${choices(x.root, x.w, 3).map(o => option(o.id, arabic(o.ar))).join('')}</div>`);
    on({
      pick: el => {
        if (el.dataset.v === x.w.id) return right(el, () => chosen(x));
        miss(el);
        const o = x.root.words.find(w => w.id === el.dataset.v);
        retitle(t('Not this one'), t('{word} means {meaning}. Try another.', { word: o.ar, meaning: quoted(o.en) }));
      },
    });
  }

  function chosen(x) {
    const r = settleWord(x);
    page(`${top()}${say(t('That’s it'), t('{word} means {meaning}.', { word: x.w.ar, meaning: quoted(x.w.en) }))}${big(x, gold(x))}<p class="soft g-note">${mix(why(d, x.root, x.w))}</p>${verdict(r)}`);
    after(r);
  }

  // ---------- Answers ----------

  const retitle = (h, p) => { $('.g-say', screen).outerHTML = say(h, p); };
  const miss = el => { slips++; el.classList.add('bad'); el.disabled = true; wrong(el); };
  /** Show that it was right for a moment, then go on. */
  const right = (el, go) => {
    el?.classList.add('good');
    $$('.opt,.b-word button,.b-tray button', screen).forEach(b => { b.disabled = true; });
    const here = screen.firstElementChild;
    setTimeout(() => { if (here.isConnected) go(); }, 420);
  };

  // ---------- The end ----------

  function over() {
    const last = root && results.filter(r => r.root === root && r.fresh).at(-1);
    if (last) recap(d, root, last.w.branch, end); else end();
  }
  function end() {
    const missed = results.filter(r => r.missed).length, count = r => grownOf(r.root.words, got()).length;
    const learned = d.roots.filter(r => isLearned(r, got())).length, opened = before < OPEN_MIXED && learned >= OPEN_MIXED, whole = root && learned > before && isLearned(root, got());
    const line = r => (r.missed ? t('You’ll see it again on {day}', { day: day(r.now) }) : r.first ? t('New tree: {root}', { root: meaning(r.root) }) : r.fresh ? t('{root}: now {words}', { root: cap(meaning(r.root)), words: wordCount(count(r)) }) : t('{root}: you still know it', { root: cap(meaning(r.root)) }));
    const text = opened ? t('You’ve learned {n} roots, so Mixed roots is open now.', { n: OPEN_MIXED }) : missed ? t(missed === 1 ? 'You solved {n}. One will come back.' : 'You solved {n}. The others will come back.', { n: results.length - missed }) : t('You solved every word.');
    const left = !root || !isLearned(root, got());
    page(`${top()}${say(whole ? t('You’ve learned {letters}', { letters: three(root.letters) }) : t('Round finished'), text)}<div class="w-list">${results.map(r => `<div class="${r.missed ? 'again' : ''}"><span>${english(r.w.en)}<small>${line(r)}</small></span><b lang="ar" dir="rtl">${gold(r)}</b></div>`).join('')}</div>
      ${left ? foot(['more', t('{n} more words', { n: root ? Math.min(ROUND, root.words.length) : ROUND })], ['leave', t('Done')]) : foot(['home', t('Pick another root')], ['leave', t('Done')])}`);
    on({ more, home: () => nav.trees() });
  }

  if (!list.length) return done();
  next();
}

/** A short game with words that have grown, after each sitting. Skipped until there are enough. */
function recap(d, r, b, done) {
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
const finished = () => { $('.g-say h2', screen).textContent = t('Well done'); $('.grow', screen).insertAdjacentHTML('beforeend', foot(['next', t('Continue')])); };
