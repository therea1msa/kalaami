import { state, set, change, get, update } from './store.js';
import { esc, breakable, clean, clock, pickRound, makeBoards, shuffle, checkAnswer, answers, fold, isComplete, wrapParts } from './logic.js';
import { card, icon, star, gem, badge, matchCard, promptCard } from './art.js';
import { $, $$, screen, app, actions, show, nav, attrs, fit, fitCard, swipe } from './ui.js';
import { ROUND } from './home.js';

const NAMES = { en: 'English', ar: 'Arabic' };
const other = side => (side === 'en' ? 'ar' : 'en');
let stop = () => {};
export const leaveRound = () => { stop(); stop = () => {}; };

/** Start a round. `practice` replays exactly the words given. */
export function round(kind, words, practice = false) {
  leaveRound();
  const list = practice ? shuffle(words) : pickRound(words, ROUND);
  if (list.length) ({ cards, match, type })[kind](list, practice);
}

const top = (title, side = '') => `<div class="r-top"><button class="leave" data-do="leave" aria-label="Leave the round">${icon('x', 26)}</button><h2>${title}</h2><span class="gold">${side}</span></div><div class="track"><i></i></div>`;
const progress = part => { $('.track i', screen).style.width = part * 100 + '%'; };
const leave = () => { leaveRound(); nav.go('home'); };

/** Remember when these words were practiced, so other words come up next time. */
function practiced(ids) {
  const now = Date.now();
  change({ put: ids.map(get).filter(Boolean).map(w => ({ ...w, seen: now })) });
}

function finish(kind, list, missedIds, extra = '') {
  leaveRound();
  const missed = list.filter(w => missedIds.has(w.id)), got = list.length - missed.length;
  practiced(list.map(w => w.id));
  const line = missed.length ? `You got ${got}. Here ${missed.length === 1 ? 'is 1' : `are ${missed.length}`} to go over again.` : 'You got every one.';
  show(`<div class="scroll end"><div class="end-star">${badge(230)}<div><b>${got}</b><span class="gold">of ${list.length}</span></div></div><h2>Round finished</h2><p class="soft">${line}${extra ? '<br>' + extra : ''}</p>
    ${missed.map(w => `<div class="row${w.en.length > 17 || w.ar.length > 15 ? ' long' : ''}"><div class="s-en"><span class="t" lang="en">${breakable(w.en)}</span></div><div class="s-ar"><span class="t" ${attrs('ar')}>${breakable(w.ar)}</span></div><span class="mark">${get(w.id)?.marked ? star(22) : gem(9, 15)}</span></div>`).join('')}
    <div class="end-btns">${missed.length ? `<button class="main" data-do="again">Practice ${missed.length === 1 ? 'this 1' : `these ${missed.length}`}</button>` : '<button class="main" data-do="more">Start another round</button>'}<button class="quiet" data-do="leave">Back to Home</button></div></div>`);
  actions(screen, {
    leave, again: () => round(kind, missed, true),
    more: () => {
      const all = state.words.filter(isComplete);
      round(kind, kind === 'cards' && state.settings.pool === 'marked' ? all.filter(w => w.marked) : all);
    },
  });
}

// ---------- Flashcards ----------

function cards(list) {
  const first = state.settings.first, missed = new Set();
  let i = 0;
  show(`${top('')}<div class="stage"></div><p class="hint soft"></p><div class="turn"></div>`);
  const s = Math.min(1.16, (app.clientWidth - 40) / 350, (app.clientHeight - 300) / 500);
  const stage = $('.stage', screen);
  stage.style.setProperty('--s', s);
  const over = () => $('.flip', stage).classList.contains('over');
  let judged = false, busy = false;

  const buttons = () => {
    $('.hint', screen).textContent = judged ? 'Swipe left for still learning, right for got it' : 'Tap the card to flip it';
    $('.turn', screen).innerHTML = judged
      ? '<div class="pair-btns"><button class="main learning" style="color:var(--text)" data-do="learning">Still learning</button><button class="main" data-do="got">Got it</button></div>'
      : '<div class="pair-btns"><button class="main" data-do="flip">Flip card</button></div>';
  };
  const face = side => `<div class="card-box">${card(side, i + 1, `<div class="word" ${attrs(side)}>${breakable(list[i][side])}</div>`)}</div>`;
  const paint = () => {
    judged = false;
    $('.r-top h2', screen).textContent = `${i + 1} of ${list.length}`;
    progress((i + 1) / list.length);
    stage.innerHTML = `<div class="flip card-box${i ? ' deal' : ''}">${face(first)}${face(other(first))}</div>`;
    $$('.word', stage).forEach(fitCard);
    buttons();
  };
  const flip = () => { $('.flip', stage).classList.toggle('over', !over()); if (!judged) { judged = true; buttons(); } };
  const judge = ok => {
    // "Still learning" also marks the word for more practice.
    if (!ok) { missed.add(list[i].id); if (get(list[i].id)) update(list[i].id, { marked: true }); }
    if (++i < list.length) paint(); else finish('cards', list, missed);
  };
  // The buttons send the card off the same way a swipe does.
  const send = ok => {
    if (busy) return;
    busy = true;
    stage.style.transition = 'transform .22s ease-in';
    stage.style.transform = `translateX(${ok ? 500 : -500}px) rotate(${ok ? 12 : -12}deg)`;
    setTimeout(() => { busy = false; if (!stage.isConnected) return; stage.style.transition = 'none'; stage.style.transform = ''; judge(ok); }, 200);
  };
  paint();
  swipe(stage, { tap: flip, left: () => judge(false), right: () => judge(true), canSwipe: () => judged });
  actions(screen, { leave, flip, learning: () => send(false), got: () => send(true) });
}

// ---------- Match up ----------

function match(list, practice) {
  const boards = makeBoards(list), missed = new Set();
  let b = 0, left = 0, matched = 0, picked = null, busy = false, seconds = 0;
  show(`${top('', '0:00')}<div class="board"></div><p class="hint soft"></p>`);
  const tick = setInterval(() => { if (!document.hidden) $('.r-top .gold', screen).textContent = clock(++seconds); }, 1000);
  let wait;
  stop = () => { clearInterval(tick); clearTimeout(wait); };
  const hint = (text, color = '') => { const h = $('.hint', screen); h.textContent = text; h.style.color = color; };

  const paint = () => {
    const board = boards[b], el = $('.board', screen);
    left = board.length;
    $('.r-top h2', screen).textContent = `Board ${b + 1} of ${boards.length}`;
    progress(matched / list.length);
    el.classList.toggle('small', board.length < 3);
    el.innerHTML = shuffle(board.flatMap(w => [[w, 'en'], [w, 'ar']]))
      .map(([w, side]) => `<button class="m ${side}${w[side].length > 22 || /[^\s/]{12}/.test(w[side]) ? ' wide' : ''}" data-do="tap" data-id="${w.id}" data-side="${side}" aria-pressed="false">${matchCard(side)}<span class="txt" ${attrs(side)}>${breakable(w[side])}</span></button>`).join('');
    const k = el.firstElementChild.offsetWidth / 124;
    $$('.txt', el).forEach(t => {
      const wide = t.parentElement.classList.contains('wide'), ar = t.lang === 'ar';
      fit(t, { max: (ar ? 26 : 21) * k, one: (wide ? 108 : 80) * k, oneMin: ar ? 18 : 14, width: (wide ? 104 : 80) * k, height: (wide ? 104 : 84) * k, min: 11 });
    });
    hint('Tap a card, then its match');
  };
  const tap = el => {
    if (busy || el.classList.contains('pair')) return;
    if (!picked || picked === el || picked.dataset.side === el.dataset.side) {
      const same = picked === el;
      picked?.classList.remove('on'); picked?.setAttribute('aria-pressed', false);
      picked = same ? null : el;
      picked?.classList.add('on'); picked?.setAttribute('aria-pressed', true);
      return hint(picked ? `Now tap the ${el.dataset.side === 'en' ? 'red' : 'brown'} card that matches` : 'Tap a card, then its match');
    }
    const a = picked, ok = a.dataset.id === el.dataset.id, both = [a, el];
    picked = null; busy = true;
    a.classList.remove('on');
    both.forEach(c => c.classList.add(ok ? 'pair' : 'miss'));
    if (ok) { left--; matched++; progress(matched / list.length); hint("That's a pair", 'var(--gold)'); }
    else { missed.add(a.dataset.id); hint('Not a pair, try again', 'var(--red-text-bg)'); }
    if (matched === list.length) clearInterval(tick);
    wait = setTimeout(() => {
      busy = false;
      if (!ok) return both.forEach(c => c.classList.remove('miss'));
      both.forEach(c => { c.outerHTML = `<div class="m-gone">${star(22, '#4A372C')}</div>`; });
      if (left) return;
      if (++b < boards.length) return paint();
      const old = state.settings.best[list.length], record = !practice && (!old || seconds < old);
      if (record) set({ best: { ...state.settings.best, [list.length]: seconds } });
      finish('match', list, missed, `Time ${clock(seconds)}` + (practice ? '' : record ? (old ? `. A new best, down from ${clock(old)}.` : '. That’s your first best time.') : `. Your best is ${clock(old)}.`));
    }, ok ? 550 : 800);
  };
  paint();
  actions(screen, { leave, tap });
}

// ---------- Type it ----------

function type(list) {
  const missed = new Set();
  let i = 0, to = state.settings.typeTo, checked = false;
  show(`${top('')}<div class="scroll"><div class="prompt"></div><div class="ask"><span></span><button data-do="swap">${icon('swap', 20)}<span>Switch</span></button></div><label class="answer"><input enterkeyhint="done" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"><div class="shown"></div></label><div class="after"></div></div>`);
  const input = $('.answer input', screen), box = $('.answer', screen), after = $('.after', screen);

  const paint = () => {
    const from = other(to), text = list[i][from], wide = text.length > 16;
    checked = false;
    $('.r-top h2', screen).textContent = `${i + 1} of ${list.length}`;
    progress((i + 1) / list.length);
    const p = $('.prompt', screen);
    p.classList.toggle('wide', wide);
    p.innerHTML = `${promptCard(from, wide)}<div class="txt" ${attrs(from)}>${breakable(text)}</div>`;
    fit($('.txt', p), wide ? { max: from === 'ar' ? 32 : 28, one: 310, oneMin: 26, width: 310, height: 124 } : { max: from === 'ar' ? 32 : 28, one: 112, oneMin: 18, width: 104, height: 92 });
    $('.ask span', screen).textContent = `Type it in ${NAMES[to]}`;
    $('.ask button', screen).style.visibility = '';
    box.className = 'answer';
    input.value = '';
    input.readOnly = false;
    input.lang = to; input.dir = to === 'ar' ? 'rtl' : 'ltr';
    input.setAttribute('aria-label', `Type it in ${NAMES[to]}`);
    after.innerHTML = '<div class="acts"><button class="quiet" data-do="reveal">Show answer</button><button class="main" data-do="check">Check</button></div>';
  };
  const big = (html, text, cls = '') => `<span class="big ${text.length > 14 ? 'long' : ''} ${cls}" ${attrs(to)}>${html}</span>`;

  const check = reveal => {
    if (checked) return;
    const w = list[i], typed = reveal ? '' : clean(input.value);
    if (!typed && !reveal) return input.focus();
    // Another word can have the very same prompt, and its answer is right too.
    const key = x => answers(x[other(to)]).map(fold).sort().join('|');
    const same = state.words.filter(x => x.id !== w.id && isComplete(x) && key(x) === key(w)).map(x => x[to]);
    const r = typed ? checkAnswer(typed, w[to], same) : { result: 'miss', text: w[to], wrong: [], missing: [] };
    checked = true;
    if (r.result === 'miss') missed.add(w.id);
    const good = r.result !== 'miss', at = l => k => l.includes(k);
    $('.ask button', screen).style.visibility = 'hidden';
    if (typed) {
      box.classList.add('done', good ? 'good' : 'bad');
      $('.shown', box).className = 'shown' + (to === 'ar' ? '' : ' ltr');
      $('.shown', box).innerHTML = (good ? star(30) : icon('x', 26)) + big(good ? esc(typed) : wrapParts(typed, at(r.wrong), 'off'), typed);
    }
    after.innerHTML = (r.result === 'correct' ? '<div class="verdict" role="status">Correct</div>'
      : `${good ? '<div class="verdict" role="status">Correct, but check the spelling</div>' : ''}<div class="right-box" role="status"><span>${good ? 'Spelling' : 'Correct answer'}</span>${big(wrapParts(r.text, at(r.missing), 'off'), r.text)}</div>`)
      + `<div class="acts"><button class="main" data-do="next">${i + 1 < list.length ? 'Next word' : 'Finish'}</button></div>`;
    // The field keeps the cursor, so the keyboard stays open for the next word.
    if (document.activeElement !== input) input.focus({ preventScroll: true });
    after.lastElementChild.scrollIntoView({ block: 'nearest' });
  };
  const next = () => {
    if (++i < list.length) { paint(); input.focus(); } else finish('type', list, missed);
  };
  paint();
  input.focus();
  input.oninput = () => { if (checked) input.value = ''; };
  screen.onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing || e.target !== input) return;
    e.preventDefault();
    if (checked) next(); else check(false);
  };
  actions(screen, {
    leave, next, check: () => check(false), reveal: () => check(true),
    swap: () => { to = other(to); set({ typeTo: to }); paint(); input.focus(); },
  });
}
