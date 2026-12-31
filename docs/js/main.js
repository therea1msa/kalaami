import { load } from './store.js';
import { icon } from './art.js';
import { $, $$, app, screen, actions, nav, toast, hideToast } from './ui.js';
import { home } from './home.js';
import { words, finishEdit } from './words.js';
import { bulk, bulkBlurred, bulkHidden } from './bulk.js';
import { round, leaveRound } from './rounds.js';
import { backup } from './backup.js';

const tabs = $('#tabs');
Object.assign(nav, {
  go(name, fresh) {
    finishEdit();
    leaveRound();
    ({ home, words })[name](fresh);
    $$('button', tabs).forEach(b => (b.dataset.v === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  },
  round: (...a) => { hideToast(); round(...a); },
  bulk: () => { hideToast(); bulk(); },
  backup: () => { hideToast(); backup(); },
});
tabs.innerHTML = [['home', 'home', 'Home'], ['words', 'list', 'Words']]
  .map(([v, i, text]) => `<button data-do="go" data-v="${v}">${icon(i, 26)}<span>${text}</span></button>`).join('');
actions(tabs, { go: el => { hideToast(); nav.go(el.dataset.v); } });

// Tapping a button keeps the cursor where it is, so the keyboard doesn't close and reopen.
document.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });

// While the keyboard is up, the app shrinks to the part of the screen above it.
const isField = el => el?.tagName === 'INPUT' && el.type !== 'file';
const vv = window.visualViewport;
function measure() {
  const open = isField(document.activeElement) && vv && window.innerHeight - vv.height > 120;
  app.style.height = open ? vv.height + 'px' : '';
  app.style.top = open ? vv.offsetTop + 'px' : '';
  if (!open && window.scrollY) window.scrollTo(0, 0);
}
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
    load(() => toast('Couldn’t save that. Close kalaaMi, open it again and check your last change.', '', null, 12000)),
    // Text is measured to fit the cards, so the fonts have to be ready first.
    document.fonts.load('600 20px "El Messiri"', 'a'), document.fonts.load('700 20px "Noto Naskh Arabic"', 'ا'),
  ]);
  nav.go('home');
} catch (e) {
  console.error(e);
  screen.innerHTML = '<div class="none">kalaaMi couldn’t open your words. Nothing was changed. Close the app and open it again.</div>';
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
