// Keeps a full copy of the app on the phone, so it works with no internet.
// The next two lines are written by tools/stamp.mjs.
const VERSION = '97eb1944c9d3';
const FILES = {"app.css":"d7c6225c8b20f55c","data/roots.json":"fd2fc8a7123701d9","fonts/ElMessiri-variable.ttf":"5d58d5259d2acccc","fonts/NotoNaskhArabic-variable.ttf":"67b5a525a661b607","icons/icon-180.png":"986aedc46e760bc3","icons/icon-192.png":"a95849570c828e26","icons/icon-512.png":"8eb508d346dad5a2","index.html":"eae4e19e8a3935f8","js/art.js":"be0c50d0474a078f","js/backup.js":"03aed1db7e40ddcd","js/bulk.js":"e639a746010df4b8","js/calligraphy.js":"c914e2bca4d5b28d","js/grow-ui.js":"9b6c8c10a27dd51b","js/grow.js":"b2b6d30603c8e908","js/home.js":"f1bd2eadc0f421bc","js/lang.js":"df583b2707030bdf","js/letters.js":"bd9a451d483f7f40","js/level.js":"537fd8d43097069d","js/levels.js":"0d32bec0bbc0e934","js/logic.js":"07e2a519936176be","js/main.js":"fd7e399c276a2722","js/online.js":"6ce35535a9f0d43b","js/roots.js":"d430c648f132ebf5","js/rotation.js":"4df4f8df34f6c598","js/rounds.js":"337acaa5ef8a014e","js/solve.js":"a1a61b56f88042b3","js/store.js":"b0a05e545b67ad76","js/subsets.js":"5c10434f634113ab","js/trees.js":"23d7056de826d899","js/ui.js":"e5d4f60b9d91018d","js/update.js":"9d9dbc3186538e53","js/version.js":"c1dd390fdaef747f","js/words.js":"c35d6b239cd62419","manifest.webmanifest":"28ba63abc5c3c64a"};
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
