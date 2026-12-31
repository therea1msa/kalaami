// New versions: look for one when the app opens or comes back to the front, and switch to it once nothing is in progress.
import { $, $$, app, layer, screen } from './ui.js';
import { saved } from './store.js';

const sw = navigator.serviceWorker;
let ready = false, registration, checked = 0;

// Only on Home, or while the app is in the background: never during a round, a pop-up, typing or an Undo.
const idle = () => app.classList.contains('with-tabs') && !app.classList.contains('typing') && !layer.firstElementChild
  && !$('#toast').classList.contains('on') && !$$('input', screen).some(i => i.value)
  && (document.hidden || !!$('#tabs [data-v=home][aria-current]'));

export async function switchIfReady() {
  if (!ready || !idle()) return;
  await saved();
  if (!ready || !idle()) return;
  ready = false;
  location.reload();
}

function check() {
  if (!registration || document.hidden || Date.now() - checked < 60000) return;
  checked = Date.now();
  registration.update().catch(() => {}); // no internet, or a release that is still spreading: the next check tries again
}

export function keepUpToDate() {
  if (!sw) return;
  let first = !sw.controller; // the very first visit already has the newest files
  sw.addEventListener('controllerchange', () => {
    if (first) { first = false; return; }
    ready = true;
    switchIfReady();
  });
  document.addEventListener('visibilitychange', () => { check(); switchIfReady(); });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { registration = r; if (sw.controller) check(); }).catch(() => {});
}
