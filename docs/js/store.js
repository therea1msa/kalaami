// Words and settings, kept in the browser's on-device database. Nothing leaves the phone.
const DB = 'kalaami', VERSION = 1;
let db, queue = Promise.resolve(), onFail = () => {}, askedToKeep = false;

export const state = { words: [], settings: { first: 'en', pool: 'all', typeTo: 'ar', best: {}, lastBackup: null, sets: [], ui: 'en', trees: { words: {}, patterns: {} }, level: {}, pieces: {} } };

const done = tx => new Promise((ok, no) => { tx.oncomplete = ok; tx.onabort = tx.onerror = () => no(tx.error); });

function open() {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, VERSION);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('words', { keyPath: 'id' });
      r.result.createObjectStore('meta');
    };
    r.onsuccess = () => { db = r.result; db.onversionchange = db.onclose = () => { db?.close(); db = null; }; ok(); };
    r.onerror = () => no(r.error);
  });
}

export async function load(failed) {
  onFail = failed;
  await open();
  const tx = db.transaction(['words', 'meta']);
  const words = tx.objectStore('words').getAll(), settings = tx.objectStore('meta').get('settings');
  await done(tx);
  state.words = words.result;
  sort();
  Object.assign(state.settings, settings.result);
}

const sort = () => state.words.sort((a, b) => b.order - a.order);

/** Writes run one after another. iOS can drop the database while the app is in the background, so reopen and retry once. */
function write(job) {
  const attempt = async () => {
    if (!db) await open();
    const tx = db.transaction(['words', 'meta'], 'readwrite');
    job(tx);
    await done(tx);
  };
  queue = queue.then(() => attempt().catch(() => { db = null; return attempt(); })).catch(onFail);
  return queue;
}

/** Save and remove words. Returns a function that undoes exactly this change. */
export function change({ put = [], del = [] }) {
  const ids = new Set([...put.map(w => w.id), ...del]);
  const before = state.words.filter(w => ids.has(w.id)), had = new Set(before.map(w => w.id));
  state.words = state.words.filter(w => !ids.has(w.id)).concat(put);
  sort();
  write(tx => {
    const s = tx.objectStore('words');
    del.forEach(id => s.delete(id));
    put.forEach(w => s.put(w));
  });
  if (!askedToKeep) { askedToKeep = true; navigator.storage?.persist?.().catch(() => {}); }
  return () => change({ put: before, del: put.map(w => w.id).filter(id => !had.has(id)) });
}

/** Resolves once everything changed so far is on the phone. */
export const saved = () => queue;

export function set(patch) {
  Object.assign(state.settings, patch);
  const copy = structuredClone(state.settings);
  write(tx => tx.objectStore('meta').put(copy, 'settings'));
}

export const topOrder = () => (state.words[0]?.order ?? 0) + 1;
export const bottomOrder = () => (state.words.at(-1)?.order ?? 1) - 1;
export const newWord = (en, ar, order = topOrder()) => ({ id: crypto.randomUUID(), en, ar, marked: false, order, created: Date.now() });
export const get = id => state.words.find(w => w.id === id);
export const update = (id, patch) => change({ put: [{ ...get(id), ...patch }] });
