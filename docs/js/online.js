// Words that live online instead of in the app. Each file is kept on the phone once it has been opened,
// so it still works with no internet. A server could take the place of these files later.
const KEEP = 'kalaami-online', url = file => new URL(`online/${file}`, document.baseURI).href;

/** The newest copy, or the one on the phone when there is no internet. Throws when there is neither. */
export async function online(file) {
  const keep = await caches.open(KEEP).catch(() => null);
  try {
    const res = await fetch(url(file), { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('Not found: ' + file);
    const data = await res.clone().json();
    await keep?.put(url(file), res).catch(() => {});
    return { data, offline: false };
  } catch (e) {
    const old = await keep?.match(url(file));
    if (!old) throw e;
    return { data: await old.json(), offline: true };
  }
}
/** The copy on the phone, or null. */
export const kept = async file => (await caches.open(KEEP).then(c => c.match(url(file))).then(r => r?.json()).catch(() => null)) ?? null;
export const isKept = async file => !!(await caches.open(KEEP).then(c => c.match(url(file))).catch(() => null));
