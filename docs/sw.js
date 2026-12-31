// Keeps a full copy of the app on the phone, so it works with no internet.
// The next two lines are written by tools/stamp.mjs.
const VERSION = 'c190a095c2f1';
const FILES = {"app.css":"5fe76d70258e6704","data/roots.json":"7aa52e53454cb027","fonts/ElMessiri-variable.ttf":"5d58d5259d2acccc","fonts/NotoNaskhArabic-variable.ttf":"67b5a525a661b607","icons/icon-180.png":"e40a616b33b1ed72","icons/icon-192.png":"e2431754fe74b9a9","icons/icon-512.png":"584f3b18f0c8ea7f","index.html":"9a5439ea3ea22572","js/art.js":"365e2808161cd80e","js/backup.js":"c2d06711231c6d8e","js/bulk.js":"e639a746010df4b8","js/grow.js":"4ffd070249aaf885","js/home.js":"da858eee24fbacd5","js/lang.js":"5ec8663f136d17a2","js/logic.js":"dbf000abc6ca62ad","js/main.js":"ae7516584caa48ad","js/roots.js":"d430c648f132ebf5","js/rounds.js":"337acaa5ef8a014e","js/store.js":"6e34ca5dfdaef30f","js/subsets.js":"5c10434f634113ab","js/trees.js":"1376c71448f30469","js/ui.js":"e5d4f60b9d91018d","js/update.js":"9d9dbc3186538e53","js/version.js":"f4ac307c74a9aec9","js/words.js":"c35d6b239cd62419","manifest.webmanifest":"2394f5c2b77441ba"};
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
