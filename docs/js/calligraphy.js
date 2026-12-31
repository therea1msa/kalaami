// Calligraphy: one real piece a day, read letter by letter.
import { state, set as save, change, newWord } from './store.js';
import { esc, findDuplicate, script } from './logic.js';
import { icon } from './art.js';
import { $, $$, screen, layer, actions, show, nav, toast, hideToast, openLayer, closeLayer, dragClose } from './ui.js';
import { t, ui, num } from './lang.js';
import { online, kept } from './online.js';
import { week } from './rotation.js';
import { letterChoices, isFind } from './letters.js';

const file = id => `calligraphy/${id}.json`;
const read = () => state.settings.pieces;
const KIND = { daily: 'Everyday life', quran: 'From the Quran' };

let index = null, visit = 0, timer;
const later = (run, ms) => { clearTimeout(timer); timer = setTimeout(run, ms); };
const stop = () => { visit++; clearTimeout(timer); };

/** A piece from the phone when it has the latest one, otherwise from the internet. */
async function piece(id) {
  const old = await kept(file(id)), v = index?.pieces.find(p => p.id === id)?.v;
  if (old && (!v || old.v === v)) return old;
  try { return (await online(file(id))).data; } catch (e) { if (old) return old; throw e; }
}

/** Saves this week's and next week's pieces first, then the rest, so the game works with no internet. */
export async function saveAhead() {
  try {
    index = (await online(file('index'))).data;
    const first = [0, 1].flatMap(w => week(index.runs, new Date(), w).ids);
    for (const id of new Set([...first, ...index.pieces.map(p => p.id)])) await piece(id);
  } catch { /* no internet: next time */ }
}

// ---------- Drawing a piece ----------

let uid = 0;
/**
 * The whole piece. `look` gives each letter a class: 'done', 'now', 'w0' to 'w2', or nothing.
 * A stroke that holds several letters is drawn once for each, showing only that letter's part.
 */
function draw(p, look = () => '', cls = '') {
  const [x0, y0, x1, y1] = p.box, m = 24, one = ([d, odd]) => `<path d="${d}"${odd ? ' fill-rule="evenodd"' : ''}/>`;
  let defs = '';
  const letters = p.letters.map((l, i) => `<g class="${look(l, i)}" data-l="${i}">${l.p.map(([n, clip]) => {
    if (!clip) return one(p.paths[n]);
    const id = 'q' + uid++;
    defs += `<clipPath id="${id}"><path d="${clip}"/></clipPath>`;
    return `<g clip-path="url(#${id})">${one(p.paths[n])}</g>`;
  }).join('')}</g>`).join('');
  const part = main => p.paths.map((q, n) => (q[2] === main ? `<g data-n="${n}">${one(q)}</g>` : '')).join('');
  return `<svg class="art ${cls}" viewBox="${x0 - m} ${y0 - m} ${x1 - x0 + 2 * m} ${y1 - y0 + 2 * m}" aria-hidden="true"><defs>${defs}</defs><g class="mk">${part(0)}</g><g class="ink">${part(1)}</g>${letters}</svg>`;
}
const plate = (p, look, cls) => `<div class="q-plate">${draw(p, look, cls + (state.settings.marks === false ? ' bare' : ''))}</div>`;
/** The letters found so far, word by word. */
const slots = (p, now) => {
  let i = 0;
  const words = [];
  p.letters.forEach(l => { (words[l.w] ||= []).push(l.c); });
  return `<div class="q-slots" dir="rtl" lang="ar" style="--c:${p.letters.length + words.length * .7}">${words.map(w => `<span>${w.map(c => { const n = i++; return `<i${n === now ? ' class="n"' : ''}>${n < now ? c : ''}</i>`; }).join('')}</span>`).join('')}</div>`;
};

const page = (html, cls = '') => show(`<div class="grow q ${cls}">${html}</div>`);
const bar = (p, part) => hideToast() ?? `<div class="r-top"><button class="leave" data-do="leave" aria-label="${t('Leave the round')}">${icon('x', 26)}</button><h2>${t(KIND[p.kind])}</h2><span></span></div><div class="track"><i style="width:${Math.round(part * 100)}%"></i></div>`;
const say = (title, text = '') => `<div class="g-say"><h2>${title}</h2><p class="soft">${text}</p></div>`;
const foot = (...b) => `<div class="g-foot">${b.map(([act, text], i) => `<button class="${i ? 'quiet' : 'main'}" data-do="${act}">${text}</button>`).join('')}</div>`;
const letterCount = n => t(n > 2 && n < 11 ? '{n} letters' : '{n} letters in all', { n });

// ---------- This week ----------

export async function calligraphy() {
  stop();
  const mine = visit;
  let now;
  try {
    index = (await online(file('index'))).data;
    now = week(index.runs);
  } catch { return mine === visit && noInternet(); }
  const got = await Promise.all(now.ids.map((id, i) => (i <= now.today ? piece(id).catch(() => null) : null)));
  const before = index.pieces.filter(p => read()[p.id] && !now.ids.slice(0, now.today + 1).includes(p.id));
  const old = await Promise.all(before.map(p => piece(p.id).catch(() => null)));
  if (mine !== visit) return;
  if (!got.some(Boolean)) return noInternet();
  const dayName = i => new Date(2026, 1, 1 + i).toLocaleDateString(ui === 'ar' ? 'ar' : 'en-US', { weekday: 'long' }); // 1 February 2026 was a Sunday
  const tile = (p, label) => (p ? `<button class="q-tile${read()[p.id] ? ' full' : ''}" data-do="open" data-v="${p.id}" aria-label="${label}. ${letterCount(p.letters.length)}${read()[p.id] ? '. ' + t('Read') : ''}">${draw(p)}<span>${label}${read()[p.id] ? icon('check', 16) : ''}</span></button>`
    : `<button class="q-tile away" data-do="missing"><b>?</b><span>${label}</span></button>`);
  const today = got[now.today];
  page(`<div class="bar-top"><button data-do="back">${t('Done')}</button><h2>${t('Calligraphy')}</h2><span></span></div><div class="scroll"><p class="soft l-line">${t('A new piece every day, 7 a week')}</p>
    ${today ? `<button class="q-today${read()[today.id] ? ' full' : ''}" data-do="open" data-v="${today.id}">${draw(today)}<span><b>${t('Today’s piece')}</b><small>${t(KIND[today.kind])} · ${letterCount(today.letters.length)}</small></span><em>${read()[today.id] ? icon('check', 22) : t('Start')}</em></button>` : `<button class="q-today away" data-do="missing"><span><b>${t('Today’s piece')}</b><small>${t('Needs internet the first time')}</small></span></button>`}
    <h3 class="g-sec">${t('This week')}</h3><div class="q-tiles">${now.ids.map((id, i) => (i === now.today ? '' : i < now.today ? tile(got[i], dayName(i)) : `<div class="q-tile next"><i></i><span>${dayName(i)}</span></div>`)).join('')}</div>
    ${old.some(Boolean) ? `<h3 class="g-sec">${t('Pieces you’ve read')}</h3><div class="q-tiles">${old.filter(Boolean).map(p => tile(p, t(KIND[p.kind]))).join('')}</div>` : ''}</div>`);
  const all = [...got, ...old].filter(Boolean);
  actions(screen, { back: () => { stop(); nav.go('home'); }, missing: noInternet, open: el => look(all.find(p => p.id === el.dataset.v)) });
}
const again = () => calligraphy();

function noInternet() {
  openLayer(`<div class="scrim" data-do="stay"></div><section class="sheet"><h2>${t('You’re offline')}</h2><p class="soft">${t('Calligraphy needs the internet once, to save its pieces. After that it works offline.')}</p><button class="main" data-do="stay">${t('Got it')}</button></section>`, {
    stay: () => closeLayer(),
  });
  dragClose($('.sheet', layer), 'y', closeLayer);
}

/** What the small shapes around the letters are for. */
function aboutMarks() {
  openLayer(`<div class="scrim" data-do="stay"></div><section class="sheet"><h2>${t('That’s a mark, not a letter')}</h2><p class="soft">${t('The small shapes show vowels, point out which letter is which, or fill the space. You don’t read them as letters.')}</p><button class="main" data-do="stay">${t('Got it')}</button></section>`, { stay: () => closeLayer() });
  dragClose($('.sheet', layer), 'y', closeLayer);
}

// ---------- One piece ----------

function look(p) {
  const at = state.settings.reading?.id === p.id ? state.settings.reading.at : 0;
  page(`${bar(p, 0)}${say(t('Can you read it?'), t('Take your time with the whole piece.'))}${plate(p)}
    <button class="q-marks" data-do="marks" aria-pressed="${state.settings.marks !== false}"><span>${t('Small marks')}</span><i class="q-switch"></i></button>
    ${foot(['start', t(at ? 'Carry on reading' : 'Read it letter by letter')], ['know', t('I can read it')])}`);
  actions(screen, {
    leave: again,
    marks: el => {
      const on = el.getAttribute('aria-pressed') !== 'true';
      el.setAttribute('aria-pressed', on);
      save({ marks: on });
      $('.art', screen).classList.toggle('bare', !on);
    },
    start: () => letter(p, at, 0),
    know: () => end(p),
  });
}

const HOLD = { right: 650, wrong: 1700 };

function letter(p, i, missed) {
  clearTimeout(timer);
  const total = p.letters.length;
  if (i >= total) return end(p, missed);
  save({ reading: { id: p.id, at: i } });
  const { c } = p.letters[i], find = isFind(i, total);
  const paint = now => (l, n) => (n < i ? 'done' : n === i && now ? 'now' : '');
  page(`${bar(p, i / total)}${find ? say(t('Tap the next letter'), t('Find it in the piece.')) : say(t('Which letter is lit?'), t('Read right to left, one letter at a time.'))}
    ${plate(p, paint(!find), 'reading')}${slots(p, i)}${find ? foot(['tell', t('Show me')]) : `<div class="q-opts">${letterChoices(c).map(o => `<button class="opt" data-do="pick" data-v="${o}"><b lang="ar">${o}</b></button>`).join('')}</div>`}`, 'q-read');
  let over = false;
  const settle = ok => {
    over = true;
    $('.q-slots .n', screen).textContent = c;
    $('.g-say h2', screen).textContent = t(ok ? 'That’s it' : 'Not quite');
    const g = $(`.art [data-l="${i}"]`, screen);
    g.setAttribute('class', ok ? 'done' : 'now');
    later(() => letter(p, i + 1, missed + (ok ? 0 : 1)), ok ? HOLD.right : HOLD.wrong);
  };
  actions(screen, {
    leave: () => { clearTimeout(timer); again(); },
    tell: () => { if (!over) settle(false); },
    pick: el => {
      if (over) return;
      const ok = el.dataset.v === c;
      $$('.opt', screen).forEach(o => { o.disabled = true; if (o.dataset.v === c) o.classList.add('good'); });
      if (!ok) el.classList.add('bad');
      settle(ok);
    },
  });
  $('.q-plate', screen).addEventListener('click', e => {
    if (over) return;
    const hit = touched(e.clientX, e.clientY, i);
    if (hit === 'mark') return aboutMarks();
    if (!find || hit === null) return;
    if (hit === i) return settle(true);
    if (hit < i) return; // already read
    const g = $(`.art [data-l="${hit}"]`, screen);
    g.setAttribute('class', 'no');
    setTimeout(() => { if (!over) g.setAttribute('class', ''); }, 500);
  });
}

/** What a finger landed on: the letter asked for if any of it is close enough, otherwise another letter, 'mark' or null. */
function touched(x, y, want) {
  const seen = [];
  for (const r of [0, 7, 14]) for (let a = 0; a < (r ? 8 : 1); a++) {
    const el = document.elementFromPoint(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4));
    // Letters can cross, so look at everything under the finger.
    for (const e of el ? document.elementsFromPoint(x + r * Math.cos(a * Math.PI / 4), y + r * Math.sin(a * Math.PI / 4)) : []) {
      const l = e.closest?.('.art [data-l]'), m = e.closest?.('.art .mk');
      if (l && +l.dataset.l === want) return want;
      if (l) seen.push(+l.dataset.l); else if (m) seen.push('mark');
    }
  }
  return seen.length ? seen[0] : null;
}

const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

function end(p, missed = 0) {
  clearTimeout(timer);
  save({ pieces: { ...read(), [p.id]: read()[p.id] || Date.now() }, reading: null });
  let n = -1;
  const words = p.text.split(' ').map(w => (script(w) ? `<em class="w${++n % 3}">${esc(w)}</em>` : esc(w))).join(' '), v = p.verse;
  const verse = v && t(v.part ? 'Part of {name} {n}:{m}' : '{name} {n}:{m}', { n: v.surah, m: v.ayah }).replace('{name}', ui === 'ar' ? v.ar : esc(v.en));
  page(`${bar(p, 1)}${say(t('You read it all'), missed ? t('Letters to look at again: {n}', { n: missed }) : '')}${plate(p, l => 'w' + l.w % 3, '')}
    <div class="q-text"><b lang="ar" dir="rtl"${p.text.length > 40 ? ' class="long"' : ''}>${words}</b><p lang="en" dir="ltr">${v ? `“${esc(p.en)}”` : esc(p.en)}</p></div>
    <p class="q-by soft">${v ? `${verse} · ${t('Text')}: ${link('https://tanzil.net', 'Tanzil')} · ${t('Translation')}: Pickthall<br>` : ''}${t('Artwork')}: ${link(p.url, 'FreeSVG')}, ${t('public domain')}</p>
    ${foot(['leave', t('Done')], v ? ['redo', t('Read it again')] : ['add', t('Add to my words')])}`);
  actions(screen, { leave: again, redo: () => look(p), add: () => add(p) });
}

function add(p) {
  if (findDuplicate(state.words, p.en, p.text)) return toast(t('Already in your words'));
  toast(t('Added to your words'), t('Undo'), change({ put: [newWord(p.en, p.text)] }));
}
