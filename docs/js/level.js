// Level up: one meaning, said across dialects, in the news and in official settings.
import { state, set as save, change, newWord } from './store.js';
import { esc, shuffle, findDuplicate } from './logic.js';
import { starPath, netSign, icon } from './art.js';
import { $, $$, screen, layer, actions, show, nav, toast, hideToast, openLayer, closeLayer, dragClose } from './ui.js';
import { t, ui, num, quoted } from './lang.js';
import { online, isKept } from './online.js';
import { isDialect, known, round, goals } from './levels.js';

const PLACES = { sudanese: 'Sudanese', egyptian: 'Egyptian', levantine: 'Levantine', gulf: 'Gulf', standard: 'Standard', news: 'News', official: 'Official' };
const ASK = { standard: 'How is it said in standard Arabic?', news: 'How does the news say it?', official: 'How is it said officially?' };
const file = id => `level/${id}.json`;
const got = () => state.settings.level, name = p => t(PLACES[p]);
const meaning = s => (ui === 'ar' ? s.ar : s.en);

let list = [], from = 0, visit = 0; // the sets, how far the list was scrolled, and the latest thing asked for

export async function level() {
  const mine = ++visit;
  let kept, offline;
  try { const r = await online(file('index')); list = r.data.sets; offline = r.offline; } catch { return mine === visit && noInternet([]); }
  kept = await Promise.all(list.map(s => isKept(file(s.id))));
  if (mine !== visit) return;
  from = 0;
  picker(offline ? new Set(list.filter((s, i) => kept[i]).map(s => s.id)) : null);
}

const page = html => show(`<div class="grow">${html}</div>`);
const head = (title, back) => `<div class="bar-top"><button data-do="back">${t(back)}</button><h2>${title}</h2><span></span></div>`;
const bar = (title, part) => hideToast() ?? `<div class="r-top"><button class="leave" data-do="leave" aria-label="${t('Leave the round')}">${icon('x', 26)}</button><h2>${title}</h2><span></span></div><div class="track"><i style="width:${Math.round(part * 100)}%"></i></div>`;
const say = (title, text = '') => `<div class="g-say"><h2>${title}</h2><p class="soft">${text}</p></div>`;
const foot = (...b) => `<div class="g-foot">${b.map(([act, text], i) => `<button class="${i ? 'quiet' : 'main'}" data-do="${act}">${text}</button>`).join('')}</div>`;
const arabic = ar => `<b lang="ar" dir="rtl"${ar.length > 9 ? ' class="long"' : ''}>${esc(ar)}</b>`;
/** The Sudanese word, or the plain meaning when there isn't one. */
const plate = s => { const w = known(s), ar = w || ui === 'ar'; return `<div class="plate"><b${ar ? ' lang="ar" dir="rtl"' : ' class="en" lang="en" dir="ltr"'}>${esc(w ? w.ar : meaning(s))}</b></div>`; };

/** Every set. `only` holds the ones on this phone when there is no internet. */
function picker(only = null) {
  page(`${head(t('Level up'), 'Done')}<div class="scroll"><p class="soft l-line">${t('One word across dialects and settings')}</p><div class="l-net">${netSign(true, t('Needs internet'))}</div>
    <div class="g-roots l-sets">${list.map(s => {
    const n = s.goals.filter(g => got()[g]).length;
    return `<button class="${only && !only.has(s.id) ? 'away' : ''}${n && n === s.goals.length ? ' full' : ''}" data-do="open" data-v="${s.id}" aria-label="${esc(s.en)}. ${t('{n} of {total}', { n, total: s.goals.length })}"><b lang="ar" dir="rtl">${esc(s.ar)}</b><span lang="en" dir="ltr">${esc(s.en)}</span><i class="g-prog"><i style="width:${n / s.goals.length * 100}%"></i></i></button>`;
  }).join('')}</div></div>`);
  const scroll = $('.scroll', screen);
  scroll.scrollTop = from;
  actions(screen, {
    back: () => { visit++; nav.go('home'); },
    open: async el => {
      from = scroll.scrollTop;
      const mine = ++visit;
      try {
        const { data } = await online(file(el.dataset.v));
        if (mine === visit) see(data);
      } catch { if (mine === visit) noInternet(list.filter(s => only?.has(s.id))); }
    },
  });
}

function noInternet(saved) {
  const names = saved.map(s => quoted(meaning(s)));
  openLayer(`<div class="scrim" data-do="stay"></div><section class="sheet"><h2>${t('You’re offline')}</h2><p class="soft">${t('New words need the internet.')} ${!saved.length ? t('Your other games still work.')
    : saved.length < 4 ? t('Saved on your phone: {list}.', { list: names.join(ui === 'ar' ? '، ' : ', ') }) : t('The {n} sets you’ve opened are saved on your phone.', { n: saved.length })}</p>
    ${saved.length ? `<button class="main" data-do="stay">${t('Play the saved ones')}</button>` : ''}<button class="${saved.length ? 'plain' : 'main'}" data-do="home">${t('Back to Home')}</button></section>`, {
    stay: () => closeLayer(), home: () => { closeLayer(); if (!$('.home', screen)) nav.go('home'); },
  });
  dragClose($('.sheet', layer), 'y', closeLayer);
}

/** One meaning, everywhere it is said. */
function see(s) {
  const row = w => `<div class="dia${isDialect(w) ? '' : ' formal'}"><span>${name(w.place)}</span>${arabic(w.ar)}</div>`;
  const people = s.words.filter(isDialect), formal = s.words.filter(w => !isDialect(w));
  page(`${head(esc(meaning(s)), 'Back')}<div class="scroll"><h3 class="l-sec">${t('In the dialects')}</h3>${people.map(row).join('')}<h3 class="l-sec">${t('In formal settings')}</h3>${formal.map(row).join('')}</div>
    ${foot(['play', t('Practice these')], ['add', t('Add to my words')])}`);
  actions(screen, { back: again, play: () => play(s), add: () => addWords(s) });
}
const again = () => level();

function play(s) {
  const queue = round(s), total = queue.length, missed = [];
  let right = 0;
  const leave = () => see(s);
  const next = () => {
    const q = queue.shift();
    if (!q) return finish();
    q.kind === 'match' ? match(q) : ask(q);
  };
  const ask = q => {
    const dialect = !ASK[q.place], done = total - queue.length - 1;
    page(`${bar(esc(meaning(s)), done / total)}${say(dialect ? t('How is it said in {place} Arabic?', { place: name(q.place) }) : t(ASK[q.place]), known(s) ? t('This is how it’s said in {place} Arabic.', { place: name('sudanese') }) : '')}
      ${plate(s)}<div class="g-opts n1">${q.options.map(o => `<button class="opt" data-do="pick" data-v="${esc(o)}">${arabic(o)}</button>`).join('')}</div>`);
    actions(screen, {
      leave, next,
      pick: el => {
        if ($('.opt.good', screen)) return;
        const ok = el.dataset.v === q.right, good = $$('.opt', screen).find(o => o.dataset.v === q.right);
        good.classList.add('good');
        if (ok) { right++; if (!missed.includes(q.id)) save({ level: { ...got(), [q.id]: Date.now() } }); } else {
          el.classList.add('bad');
          missed.push(q.id);
          // Asked once more at the end of the round, with its choices in a new order.
          if (!q.again) { const at = queue.findIndex(x => x.kind === 'match'); queue.splice(at < 0 ? queue.length : at, 0, { ...q, again: true, options: shuffle(q.options) }); }
        }
        $$('.opt', screen).forEach(o => { o.disabled = true; });
        $('.g-say h2', screen).textContent = t(ok ? 'That’s it' : 'Not quite');
        $('.grow', screen).insertAdjacentHTML('beforeend', foot(['next', t('Next')]));
      },
    });
  };
  const match = q => {
    let picked = null, left = q.pairs.length;
    const cards = shuffle(q.pairs.flatMap((w, i) => [[i, 'a', arabic(w.ar)], [i, 'b', `<span>${name(w.place)}</span>`]]));
    page(`${bar(esc(meaning(s)), (total - 1) / total)}${say(t('Match each word to its place'))}<div class="g-pairs">${cards.map(([i, k, html]) => `<button class="opt ${k}" data-do="pick" data-v="${i}" data-k="${k}">${html}</button>`).join('')}</div>`);
    actions(screen, {
      leave, next,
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
        if (a.dataset.v !== el.dataset.v) return [a, el].forEach(x => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); });
        [a, el].forEach(x => { x.classList.add('good'); x.disabled = true; });
        if (!--left) { $('.g-say h2', screen).textContent = t('Well done'); $('.grow', screen).insertAdjacentHTML('beforeend', foot(['next', t('Continue')])); }
      },
    });
  };
  const finish = () => {
    const all = goals(s), n = all.filter(g => got()[g]).length;
    page(`${bar(esc(meaning(s)), 1)}<div class="l-end"><svg width="150" height="150" viewBox="0 0 150 150"><path d="${starPath(75, 75, 73)}" fill="#7C1A0A" stroke="#DBA84F" stroke-width="2.2"/><path d="${starPath(75, 75, 66)}" fill="none" stroke="#DBA84F" stroke-width="1.1" opacity=".7"/></svg><b>${num(n)}/${num(all.length)}</b></div>
      ${say(t('Round finished'), t(n === all.length ? 'You know every word in this set.' : 'You know {n} of the {total} words you can be asked here.', { n, total: all.length }))}${foot(['more', t('Another set')], ['play', t('Practice again')])}`);
    actions(screen, { leave, more: again, play: () => play(s) });
  };
  next();
}

/** Tick the words to keep. Each one is saved with its dialect, so two of them never look the same. */
function addWords(s) {
  const seen = new Set(), words = s.words.filter(w => !seen.has(w.ar) && seen.add(w.ar));
  const make = w => newWord(w.place === 'standard' ? s.en : `${s.en} (${isDialect(w) ? PLACES[w.place] : w.place})`, w.ar);
  openLayer(`<div class="scrim" data-do="cancel"></div><section class="sheet"><h2>${t('Add to my words')}</h2><div class="l-ticks">${words.map((w, i) => `<button data-do="tick" data-v="${i}" aria-pressed="false"><i class="tick"></i><span>${name(w.place)}</span>${arabic(w.ar)}</button>`).join('')}</div>
    <button class="main" data-do="ok" disabled>${t('Add')}</button><button class="plain" data-do="cancel">${t('Cancel')}</button></section>`, {
    cancel: () => closeLayer(),
    tick: el => { el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'); $('.main', layer).disabled = !$('[aria-pressed=true]', layer); },
    ok: () => {
      const put = $$('[aria-pressed=true]', layer).map(el => words[el.dataset.v]).map(w => ({ w, word: make(w) })).filter(({ word }) => !findDuplicate(state.words, word.en, word.ar))
        .map(({ w, word }, i) => { const sub = state.settings.sets.find(x => x.idea?.toLowerCase() === w.place); return { ...word, order: word.order + i, ...(sub && { sets: [sub.id] }) }; });
      closeLayer();
      if (!put.length) return toast(t('Already in your words'));
      const undo = change({ put });
      toast(put.length === 1 ? t('Added to your words') : t('{n} added to your words', { n: put.length }), t('Undo'), undo);
    },
  });
  dragClose($('.sheet', layer), 'y', closeLayer);
}
