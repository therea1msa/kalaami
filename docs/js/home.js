import { state, set } from './store.js';
import { esc, breakable, isComplete } from './logic.js';
import { VERSION } from './version.js';
import { card, gameCard, logo, star } from './art.js';
import { $, $$, screen, actions, show, nav, plural, attrs, fitCard, pick, picked } from './ui.js';

export const ROUND = 24;

export function home() {
  const words = state.words.filter(isComplete), marked = words.filter(w => w.marked), last = words[0];
  const { first, pool } = state.settings;
  const choice = (label, key, options) => `<div class="choice"><span>${label}</span>${pick(label, key, options, state.settings[key])}</div>`;
  const word = lang => (last ? `<div class="word" ${attrs(lang)}>${breakable(last[lang])}</div>` : '');
  const plus = '<svg class="fill" viewBox="0 0 350 500"><path d="M175 214v72M139 250h72" stroke="#DBA84F" stroke-width="9" stroke-linecap="round"/></svg>';
  const game = (kind, lang, name) => `<button class="card-box" data-do="game" data-kind="${kind}" aria-label="${name}"${last ? '' : ' disabled'}>${gameCard(lang, name, kind)}</button>`;

  show(`<div class="scroll home"><h1>kalaaMi</h1><section class="hero"><div class="hero-top"><div><h2>Flashcards</h2><div class="soft">${last
    ? `${plural(words.length, 'word')}<br><span class="size">${Math.min(ROUND, pool === 'marked' ? marked.length : words.length)} a round</span>` : 'No words yet'}</div></div>
    <div class="fan" aria-hidden="true"><div class="card-box back">${card('ar', last ? 1 : '', word('ar'))}</div><div class="card-box front">${card('en', last ? 1 : '', last ? word('en') : plus)}</div></div></div>
    ${last ? choice('Show first', 'first', [['en', 'English'], ['ar', 'Arabic']])
      + choice('Words', 'pool', [['all', 'All ' + words.length], ['marked', star(14) + 'Marked ' + marked.length]])
      + `<button class="main" data-do="start"${pool === 'marked' && !marked.length ? ' disabled style="opacity:.4"' : ''}>Start</button>`
      : '<p>Every word you add becomes a card. Your latest one will show here.</p><button class="main" data-do="add">Add your first word</button>'}
    </section><div class="games">${game('match', 'en', 'Match up')}${game('type', 'ar', 'Type it')}</div>
    <footer class="about soft"><div>v${VERSION}</div><div>${logo(18)}© 2026 kalaaMi, a Red Ace Venture</div></footer></div>`, { tabs: true });
  $$('.fan .word').forEach(fitCard);

  const chosen = () => (state.settings.pool === 'marked' ? marked : words);
  const choose = key => el => {
    set({ [key]: el.dataset.v });
    picked(el);
    $('.size', screen).textContent = `${Math.min(ROUND, chosen().length)} a round`;
    const go = $('.hero .main', screen);
    go.disabled = !chosen().length;
    go.style.opacity = go.disabled ? .4 : '';
  };
  actions(screen, {
    first: choose('first'), pool: choose('pool'),
    start: () => nav.round('cards', chosen()),
    game: el => nav.round(el.dataset.kind, words),
    add: () => { nav.go('words'); $('.add input', screen).focus(); },
  });
}
