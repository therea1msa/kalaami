// Keeps a full copy of the app on the phone, so it works with no internet.
// The next two lines are written by tools/stamp.mjs.
const VERSION = '6b4f6a958808';
const FILES = {"app.css":"7ded396427285ccb","fonts/ElMessiri-variable.ttf":"5d58d5259d2acccc","fonts/NotoNaskhArabic-variable.ttf":"67b5a525a661b607","icons/icon-180.png":"e40a616b33b1ed72","icons/icon-192.png":"e2431754fe74b9a9","icons/icon-512.png":"584f3b18f0c8ea7f","index.html":"9a5439ea3ea22572","js/art.js":"133d59b6875dea28","js/backup.js":"c55a4b99d8b0b010","js/bulk.js":"e639a746010df4b8","js/home.js":"f1bd82424e197a03","js/lang.js":"f5d915353f7f3db8","js/logic.js":"569c0d2293630b92","js/main.js":"1e7768f40214a41e","js/rounds.js":"337acaa5ef8a014e","js/store.js":"f49f1896f6080693","js/subsets.js":"5c10434f634113ab","js/ui.js":"e5d4f60b9d91018d","js/update.js":"9d9dbc3186538e53","js/version.js":"8bac4a780ffccbb7","js/words.js":"c35d6b239cd62419","manifest.webmanifest":"2394f5c2b77441ba"};
const PREFIX = 'kalaami-files-', CACHE = PREFIX + VERSION;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => Promise.all(Object.entries(FILES).map(async ([file, print]) => {
    // Right after a release the web host can still send an old file. Then this version waits, and the phone tries again later.
    const res = await fetch(new Request(file, { cache: 'reload' })), body = await res.clone().arrayBuffer();
    const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (!res.ok || !sum.startsWith(print)) throw new Error('Not the released file: ' + file);
    await c.put(file === 'index.html' ? './' : file, res);
  }))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
