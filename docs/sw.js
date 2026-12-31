// Keeps a full copy of the app on the phone, so it works with no internet.
// The next two lines are written by tools/stamp.mjs.
const VERSION = '6c7888e4937b';
const FILES = {"app.css":"2c41c79a0e6262ed","data/roots.json":"7aa52e53454cb027","fonts/ElMessiri-variable.ttf":"5d58d5259d2acccc","fonts/NotoNaskhArabic-variable.ttf":"67b5a525a661b607","icons/icon-180.png":"e40a616b33b1ed72","icons/icon-192.png":"e2431754fe74b9a9","icons/icon-512.png":"584f3b18f0c8ea7f","index.html":"9a5439ea3ea22572","js/art.js":"1b60c9afd8225286","js/backup.js":"0f36bc9f3448c6f7","js/bulk.js":"e639a746010df4b8","js/grow.js":"4ffd070249aaf885","js/home.js":"95b0212bb8c328d0","js/lang.js":"e2e01b2ea456a0fd","js/level.js":"b629d6694516370b","js/levels.js":"4e4d04c44d0118c4","js/logic.js":"1bd1adf3a4e81bec","js/main.js":"c4a2615b3baca53c","js/online.js":"53cf360dc155ccc4","js/roots.js":"d430c648f132ebf5","js/rounds.js":"337acaa5ef8a014e","js/store.js":"8a4e90394d73462d","js/subsets.js":"5c10434f634113ab","js/trees.js":"1376c71448f30469","js/ui.js":"e5d4f60b9d91018d","js/update.js":"9d9dbc3186538e53","js/version.js":"8b29bfcfc49b7320","js/words.js":"c35d6b239cd62419","manifest.webmanifest":"2394f5c2b77441ba"};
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
