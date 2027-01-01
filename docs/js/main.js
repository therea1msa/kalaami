import { load, state } from './store.js';
import { icon } from './art.js';
import { $, $$, app, screen, actions, nav, toast, hideToast } from './ui.js';
import { home } from './home.js';
import { words, finishEdit } from './words.js';
import { bulk, bulkBlurred, bulkHidden } from './bulk.js';
import { round, leaveRound } from './rounds.js';
import { backup } from './backup.js';
import { trees } from './grow.js';
import { level } from './level.js';
import { calligraphy, saveAhead } from './calligraphy.js';
import { choose } from './subsets.js';
import { t, setLang } from './lang.js';
import { keepUpToDate, switchIfReady } from './update.js';

const tabs = $('#tabs');
Object.assign(nav, {
  go(name, ...more) {
    finishEdit();
    leaveRound();
    ({ home, words })[name](...more);
    $$('button', tabs).forEach(b => (b.dataset.v === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    switchIfReady();
  },
  round: (...a) => { hideToast(); round(...a); },
  trees: () => { hideToast(); trees(); },
  level: () => { hideToast(); level(); },
  calligraphy: () => { hideToast(); calligraphy(); },
  bulk: s => { hideToast(); bulk(s); },
  choose: s => { hideToast(); choose(s); },
  /** Switch the menus, buttons and messages to the chosen language. */
  language() {
    hideToast();
    setLang(state.settings.ui);
    tabs.innerHTML = [['home', 'home', 'Home'], ['words', 'list', 'Words']]
      .map(([v, i, text]) => `<button data-do="go" data-v="${v}">${icon(i, 24)}<span>${t(text)}</span></button>`).join('');
  },
  backup: () => { hideToast(); backup(); },
});
actions(tabs, {
  go: el => {
    // Tapping the tab you're on goes back to the top, like other iPhone apps.
    if (el.getAttribute('aria-current')) return $('.scroll', screen).scrollTo({ top: 0, behavior: 'smooth' });
    hideToast(); nav.go(el.dataset.v);
  },
});
document.addEventListener('touchstart', () => {}, { passive: true }); // lets iOS show the pressed look of buttons

// Tapping a button keeps the cursor where it is, so the keyboard doesn't close and reopen.
document.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });

// While the keyboard is up, the app shrinks to the part of the screen above it.
const isField = el => el?.tagName === 'INPUT' && el.type !== 'file';
const vv = window.visualViewport;
const screenHeight = () => (window.innerWidth < window.innerHeight ? Math.max(window.screen.height, window.screen.width) : 0);
function measure() {
  const open = isField(document.activeElement) && vv && window.innerHeight - vv.height > 120;
  app.style.height = open ? vv.height + 'px' : '';
  app.style.top = open ? vv.offsetTop + 'px' : '';
  if (open) return;
  if (window.scrollY) window.scrollTo(0, 0);
  // Installed before v1.1: the page can be one status bar shorter than the screen (see "short" in app.css).
  const inset = parseFloat(getComputedStyle($('#edge')).height);
  document.documentElement.classList.toggle('short', !!navigator.standalone && inset > 20 && screenHeight() - window.innerHeight > 20);
}
window.addEventListener('resize', measure);
vv?.addEventListener('resize', measure);
vv?.addEventListener('scroll', measure);
let closing;
document.addEventListener('focusin', e => { if (isField(e.target)) { clearTimeout(closing); app.classList.add('typing'); } });
document.addEventListener('focusout', () => {
  clearTimeout(closing);
  closing = setTimeout(() => { if (!isField(document.activeElement)) { app.classList.remove('typing'); measure(); bulkBlurred(); } }, 60);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) bulkHidden(); });

try {
  await Promise.all([
    load(() => toast(t('Couldn’t save that. Close kalaaMayn, open it again and check your last change.'), '', null, 12000)),
    // Text is measured to fit the cards, so the fonts have to be ready first.
    document.fonts.load('600 20px "El Messiri"', 'a'), document.fonts.load('700 20px "Noto Naskh Arabic"', 'ا'),
  ]);
  measure();
  nav.language();
  nav.go('home');
  setTimeout(saveAhead, 2500); // after the app has settled
} catch (e) {
  console.error(e);
  screen.innerHTML = `<div class="none">${t('kalaaMayn couldn’t open your words. Nothing was changed. Close the app and open it again.')}</div>`;
}
keepUpToDate();
