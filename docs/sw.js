// Keeps a full copy of the app on the phone, so it works with no internet.
// The next two lines are written by tools/stamp.mjs.
const VERSION = '310139349fae';
const FILES = {"app.css":"d7c6225c8b20f55c","data/roots.json":"fd2fc8a7123701d9","fonts/ElMessiri-variable.ttf":"5d58d5259d2acccc","fonts/NotoNaskhArabic-variable.ttf":"67b5a525a661b607","icons/icon-180.png":"e40a616b33b1ed72","icons/icon-192.png":"e2431754fe74b9a9","icons/icon-512.png":"584f3b18f0c8ea7f","index.html":"9a5439ea3ea22572","js/art.js":"37b42d788efee865","js/backup.js":"0d3dae556b9b48c9","js/bulk.js":"e639a746010df4b8","js/calligraphy.js":"c914e2bca4d5b28d","js/grow-ui.js":"9b6c8c10a27dd51b","js/grow.js":"b2b6d30603c8e908","js/home.js":"56b333c77092c7a9","js/lang.js":"dc1d8f526bbde862","js/letters.js":"bd9a451d483f7f40","js/level.js":"537fd8d43097069d","js/levels.js":"0d32bec0bbc0e934","js/logic.js":"f8c41f028fda5497","js/main.js":"6d00ad20765adf8d","js/online.js":"6ce35535a9f0d43b","js/roots.js":"d430c648f132ebf5","js/rotation.js":"4df4f8df34f6c598","js/rounds.js":"337acaa5ef8a014e","js/solve.js":"a1a61b56f88042b3","js/store.js":"b0a05e545b67ad76","js/subsets.js":"5c10434f634113ab","js/trees.js":"23d7056de826d899","js/ui.js":"e5d4f60b9d91018d","js/update.js":"9d9dbc3186538e53","js/version.js":"c1dd390fdaef747f","js/words.js":"c35d6b239cd62419","manifest.webmanifest":"2394f5c2b77441ba"};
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
