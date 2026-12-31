// Keeps a full copy of the app on the phone, so it works with no internet.
// The next two lines are written by tools/stamp.mjs.
const VERSION = 'a11cca3e31f9';
const FILES = ["app.css","fonts/ElMessiri-variable.ttf","fonts/NotoNaskhArabic-variable.ttf","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","index.html","js/art.js","js/backup.js","js/bulk.js","js/home.js","js/logic.js","js/main.js","js/rounds.js","js/store.js","js/ui.js","js/version.js","js/words.js","manifest.webmanifest"];
const PREFIX = 'kalaami-files-', CACHE = PREFIX + VERSION;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(['./', ...FILES].map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
