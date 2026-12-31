// Plays Calligraphy at iPhone 16 Pro Max size: the week, naming and finding letters, marks, no internet, Arabic and backup.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { week } from '../docs/js/rotation.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const docs = new URL('../docs/', import.meta.url), out = new URL('../test-output/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', ttf: 'font/ttf' };
const server = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname.replace('/kalaami/', '') || 'index.html';
  try { const b = await readFile(new URL(p, docs)); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const load = async id => JSON.parse(await readFile(new URL(`online/calligraphy/${id}.json`, docs), 'utf8')), index = await load('index');
const browser = await chromium.launch(), errors = [];
const at = process.env.DAY || '2026-12-31T12:00:00'; // a Thursday
async function phone(time) {
  const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: +process.env.SCALE || 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(5000);
  await page.clock.install({ time: new Date(time) });
  await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, bottom: 34, left: 0, right: 0 } }).catch(() => {});
  await page.goto(`http://localhost:${server.address().port}/kalaami/`); await page.locator('.home').waitFor(); await page.evaluate(() => navigator.serviceWorker.ready);
  return { ctx, page };
}
const { ctx, page } = await phone(at);
const S = s => page.locator('#screen ' + s);
const saved = p => p.evaluate(async () => (await import('/kalaami/js/store.js')).state.settings.pieces);
const fits = async n => assert.deepEqual(await page.evaluate(() => {
  const bad = [], g = document.querySelector('#screen .grow');
  if (g && !g.querySelector('.scroll') && g.scrollHeight > g.clientHeight + 1) bad.push('too tall by ' + (g.scrollHeight - g.clientHeight));
  for (const e of document.querySelectorAll('.grow b,.grow h2,.grow p,.grow span,.grow button,.q-slots i,.sheet *,.q-plate svg')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > 440)) bad.push('off screen: ' + e.textContent.slice(0, 30)); }
  const foot = document.querySelector('.g-foot,.q-opts')?.getBoundingClientRect(); if (foot && foot.bottom > 956) bad.push('below the screen');
  return bad;
}), [], n);
const shots = new Set();
const shot = async n => { if (shots.has(n)) return; shots.add(n); await page.waitForTimeout(150); await page.screenshot({ path: `${out}${n}.png` }); };
const open = () => page.locator('.games .card-box[data-kind=calligraphy]').tap();
/** A spot on the screen where letter n is on top. */
const spot = n => page.evaluate(n => {
  const r = document.querySelector('.q-plate').getBoundingClientRect(), hits = [];
  for (let y = r.top; y < r.bottom; y += 3) for (let x = r.left; x < r.right; x += 3) if (document.elementFromPoint(x, y)?.closest(n === 'mk' ? '.art .mk' : `.art [data-l="${n}"]`)) hits.push([x, y]);
  return hits[hits.length >> 1];
}, n);

async function play(id, { miss = false, tag = '' } = {}) {
  const p = await load(id), total = p.letters.length;
  await shot('q-look-' + id + tag); await fits(id + ' look'); await S('.g-foot .main').tap();
  for (let i = 0; i < total; i++) {
    await page.waitForFunction(n => document.querySelectorAll('#screen .q-slots i').length && [...document.querySelectorAll('#screen .q-slots i')].findIndex(e => e.classList.contains('n')) === n && !document.querySelector('#screen .q-slots .n').textContent, i);
    if (i < 4 || i === total - 1) await fits(`${id} letter ${i}`);
    const c = p.letters[i].c;
    if (await S('.q-opts').count()) {
      if (i > 2) await shot('q-ask' + tag);
      if (miss && i === 1) { const o = await S('.opt').evaluateAll(e => e.map(x => x.dataset.v)); await S(`.opt[data-v="${o.find(x => x !== c)}"]`).tap(); await shot('q-wrong' + tag); await page.clock.fastForward(1800); continue; }
      await S(`.opt[data-v="${c}"]`).tap();
    } else {
      await shot('q-find' + tag);
      if (miss && i < total - 1) { const s = await spot(i + 1); await page.touchscreen.tap(...s); assert.ok(!(await S('.q-slots .n').textContent()) || i); }
      const s = await spot(i); assert.ok(s, `${id}: letter ${i} (${c}) can't be tapped`);
      if (!(await S('.q-slots .n').textContent())) await page.touchscreen.tap(...s);
    }
    assert.equal(await S('.q-slots .n').textContent(), c, `${id} ${i}`);
    await page.clock.fastForward(700);
  }
  await S('.q-text').waitFor(); await fits(id + ' end'); await shot('q-end-' + id + tag);
}

await page.locator('.home').evaluate(e => { e.scrollTop = 9999; }); await shot('q-home');
await open(); await S('.q-today').waitFor(); await page.waitForTimeout(300); await fits('week'); await shot('q-week');
const now = week(index.runs, new Date(at)), id = now.ids[now.today];
assert.equal(await S('.q-today').getAttribute('data-v'), id);
assert.equal(await S('button.q-tile').count(), now.today); assert.equal(await S('.q-tile.next').count(), 6 - now.today);
assert.ok(!/dialect|slang/i.test(await S('.grow').innerText()));
await S('.q-today').tap(); await S('.q-marks').tap(); await S('.art.bare').waitFor({ state: 'attached' }); await shot('q-no-marks'); await S('.q-marks').tap();
await play(id, { miss: true });
assert.match(await S('.g-say').innerText(), /again/);
await S('.g-foot .quiet').tap(); await page.waitForTimeout(150);
assert.equal(await page.evaluate(async () => (await import('/kalaami/js/store.js')).state.words.length), 1);
await S('.g-foot .main').tap(); await S('.q-today.full').waitFor(); await shot('q-week-read');

// Leaving in the middle keeps the place, and a tapped mark is explained
await S('button.q-tile').nth(2).tap(); await S('.g-foot .main').tap(); await S('.opt').first().waitFor();
await page.touchscreen.tap(...await spot('mk')); await page.locator('.sheet').waitFor(); await fits('mark'); await shot('q-mark'); await page.locator('.sheet .main').tap(); await page.clock.fastForward(400);
await S(`.opt[data-v="${(await load(now.ids[2])).letters[0].c}"]`).tap(); await page.clock.fastForward(700); await S('.q-slots i:first-child').first().waitFor(); await S('.leave').tap(); await S('.q-today').waitFor();
await S('button.q-tile').nth(2).tap(); assert.equal(await S('.g-foot .main').innerText(), 'Carry on reading');
await S('.g-foot .quiet').tap(); await S('.q-text').waitFor(); await fits('verse'); await shot('q-end-verse'); await S('.leave').tap(); await S('.q-today').waitFor();

// Every other piece, letter by letter
await page.waitForFunction(async n => (await (await caches.open('kalaami-online')).keys()).length >= n, 22).catch(async () => { await page.clock.fastForward(3000); await page.waitForTimeout(1500); });
if (process.env.ALL) for (let d = 0; d < 21; d++) {
  await page.clock.setSystemTime(new Date(2026, 11, 27 + d, 12)); await page.locator('.bar-top button').tap(); await page.locator('.home').waitFor(); await open(); await S('.q-today').waitFor();
  const pid = await S('.q-today').getAttribute('data-v');
  if (d === 13) { await fits('week with old ones'); await S('.scroll').evaluate(e => { e.scrollTop = 9999; }); await shot('q-old'); }
  await S('.q-today').tap(); await play(pid); await S('.leave').tap(); await S('.q-today').waitFor();
}
await page.clock.setSystemTime(new Date(at)); await page.locator('.bar-top button').tap(); await page.locator('.home').waitFor(); await open(); await S('.q-today').waitFor();
const kept = await saved(page); assert.ok(kept[id]);

// No internet: pieces saved ahead still open, today's and tomorrow's
await ctx.setOffline(true); await page.reload(); await page.locator('.home').waitFor(); await open(); await S('.q-today .art').waitFor(); assert.equal(await S('.away').count(), 0);
await S('.bar-top button').tap(); await ctx.setOffline(false);

// A phone that has never been online with it, then a backup
const b = await phone(at); await b.page.evaluate(() => caches.delete('kalaami-online')); await b.ctx.setOffline(true);
await b.page.locator('.games .card-box[data-kind=calligraphy]').tap(); await b.page.locator('.sheet').waitFor(); await b.page.locator('.sheet .main').tap(); await b.page.locator('.home').waitFor(); await b.ctx.setOffline(false);
const file = await page.evaluate(async () => { const s = (await import('/kalaami/js/store.js')).state, l = await import('/kalaami/js/logic.js'); return l.makeBackup([], {}, new Date(), [], s.settings.trees, s.settings.level, s.settings.pieces); });
await b.page.clock.fastForward(400);
await b.page.evaluate(async () => (await import('/kalaami/js/ui.js')).nav.backup());
await b.page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(file) }); await b.page.waitForTimeout(400);
assert.deepEqual(await saved(b.page), kept); await b.ctx.close();

// In Arabic
await page.locator('.home').waitFor(); await page.locator('.home').evaluate(e => { e.scrollTop = 0; }); await page.locator('.lang [data-v=ar]').tap(); await page.waitForTimeout(100);
await page.locator('.home').evaluate(e => { e.scrollTop = 9999; }); await shot('q-ar-home');
await open(); await S('.q-today').waitFor(); await fits('Arabic week'); await shot('q-ar-week');
assert.ok(!/[A-Za-z]{3}/.test(await S('.grow').innerText()));
await S('button.q-tile').nth(2).tap(); await play(now.ids[2], { tag: '-ar' });

assert.deepEqual(errors, []);
await browser.close(); server.close();
console.log('Calligraphy: all checks passed');
