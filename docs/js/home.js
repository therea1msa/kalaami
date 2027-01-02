import { state, set } from './store.js';
import { esc, breakable } from './logic.js';
import { VERSION } from './version.js';
import { card, gameCard, logo, netSign } from './art.js';
import { $, $$, screen, actions, show, nav, attrs, fitCard, pick, picked } from './ui.js';
import { pool, wordsIn, drawChips } from './subsets.js';
import { t, ui, num, wordCount } from './lang.js';

export const ROUND = 24;

export function home() {
  const last = wordsIn('all')[0], offline = netSign(false, t('Works offline')), internet = netSign(true, t('Needs internet'));
  const word = lang => (last ? `<div class="word" ${attrs(lang)}>${breakable(last[lang])}</div>` : '');
  const plus = '<svg class="fill" viewBox="0 0 350 500"><path d="M175 214v72M139 250h72" stroke="#DBA84F" stroke-width="9" stroke-linecap="round"/></svg>';
  const game = (kind, lang, name, letter) => `<button class="card-box" data-do="game" data-kind="${kind}" aria-label="${name}. ${kind === 'level' ? t('Needs internet') : t('Works offline')}">${gameCard(lang, name, kind, kind === 'level' ? internet : offline, letter)}</button>`;
  const to = (code, label, name) => `<button data-do="ui" data-v="${code}" lang="${code}" aria-label="${name}" aria-pressed="${ui === code}">${label}</button>`;

  show(`<div class="scroll home"><div class="lang" role="group" aria-label="${t('App language')}">${to('en', 'EN', 'English')}${to('ar', 'ع', 'العربية')}</div><h1 lang="en">kalaaMayn</h1>${last ? '<div class="chip-slot"></div>' : ''}
    <section class="hero"><div class="hero-top"><div><h2>${t('Flashcards')}</h2><div class="soft count-line">${t('No words yet')}</div>${offline}</div>
    <div class="fan" aria-hidden="true"><div class="card-box back">${card('ar', last ? num(1) : '', word('ar'))}</div><div class="card-box front">${card('en', last ? num(1) : '', last ? word('en') : plus)}</div></div></div>
    ${last ? `<div class="choice"><span>${t('Show first')}</span>${pick(t('Show first'), 'first', [['en', t('English')], ['ar', t('Arabic')]], state.settings.first)}</div><button class="main" data-do="start">${t('Start')}</button>`
      : `<p>${t('Every word you add becomes a card. Your latest one will show here.')}</p><button class="main" data-do="add">${t('Add your first word')}</button>`}
    </section><div class="games">${game('match', 'en', t('Match up'))}${game('type', 'ar', t('Type it'))}${game('patterns', 'en', t('Patterns'), ui === 'ar' ? 'و' : 'P')}${game('level', 'ar', t('Level up'), ui === 'ar' ? 'ر' : 'L')}${game('calligraphy', 'en', t('Calligraphy'), ui === 'ar' ? 'خ' : 'C')}</div>
    <footer class="about soft" lang="en" dir="ltr"><div>v${VERSION}</div><div>${logo(22)}© 2026 kalaaMayn, a Red Ace Venture</div></footer></div>`, { tabs: true });
  $$('.fan .word').forEach(fitCard);

  /** The chosen group decides what flashcards and both games practice. */
  const paint = see => {
    const group = pool(), n = wordsIn(group).length;
    if (last) {
      drawChips($('.chip-slot', screen), group, false, see);
      $('.count-line', screen).innerHTML = n ? `${wordCount(n)}<br>${t('{n} a round', { n: Math.min(ROUND, n) })}`
        : esc(t(group === 'marked' ? 'No marked words yet' : group === 'tricky' ? 'No tricky words yet' : group === 'mastered' ? 'No mastered words yet' : 'No words in this subset yet'));
      $('.hero .main', screen).disabled = !n;
    }
    // Word patterns, Level up and Calligraphy have their own words, so they never wait for yours.
    $$('.games button:not([data-kind=patterns], [data-kind=level], [data-kind=calligraphy])', screen).forEach(b => { b.disabled = !n; });
  };
  paint();
  actions(screen, {
    group: el => { set({ pool: el.dataset.v }); paint(true); },
    first: el => { set({ first: el.dataset.v }); picked(el); },
    ui: el => { if (el.dataset.v !== ui) { set({ ui: el.dataset.v }); nav.language(); nav.go('home'); } },
    start: () => nav.round('cards', wordsIn(pool())),
    game: el => (el.dataset.kind === 'patterns' ? nav.trees() : el.dataset.kind === 'level' ? nav.level() : el.dataset.kind === 'calligraphy' ? nav.calligraphy() : nav.round(el.dataset.kind, wordsIn(pool()))),
    add: () => { nav.go('words'); $('.add input', screen).focus(); },
  });
}
