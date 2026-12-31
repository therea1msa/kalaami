// Plays Level up at iPhone 16 Pro Max size with every word, checked or not: all sets, no internet, Arabic, adding words and backup.
import { createServer } from 'node:http';
import { readFile, mkdir, mkdtemp } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const docs = new URL('../docs/', import.meta.url), out = new URL('../test-output/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const all = await mkdtemp(tmpdir() + '/level-');
execFileSync('node', [fileURLToPath(new URL('../tools/level/publish.mjs', import.meta.url)), '--all', '--out', all]);
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', ttf: 'font/ttf' };
const server = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname.replace('/kalaami/', '') || 'index.html';
  try { const b = await readFile(p.startsWith('online/level/') ? `${all}/${p.slice(13)}` : new URL(p, docs)); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const { sets } = JSON.parse(await readFile(all + '/index.json', 'utf8'));
assert.ok(sets.length >= 15);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: +process.env.SCALE || 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
page.setDefaultTimeout(4000);
await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, bottom: 34, left: 0, right: 0 } }).catch(() => {});
const S = s => page.locator('#screen ' + s), go = () => S('.g-foot .main').tap();
const saved = () => page.evaluate(async () => (await import('/kalaami/js/store.js')).state.settings.level);
const fits = async n => assert.deepEqual(await page.evaluate(() => {
  const bad = [], g = document.querySelector('#screen .grow');
  if (g && g.scrollHeight > g.clientHeight + 1) bad.push('too tall by ' + (g.scrollHeight - g.clientHeight));
  for (const e of document.querySelectorAll('.grow b,.grow h2,.grow p,.grow span,.sheet *')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > 440)) bad.push('off screen: ' + e.textContent.slice(0, 30)); }
  for (const e of document.querySelectorAll('.opt,.dia,.plate,.l-sets button,.l-ticks button')) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) bad.push('cramped: ' + e.textContent.slice(0, 40));
  return bad;
}), [], n);
const shots = new Set();
const shot = async n => { if (shots.has(n)) return; shots.add(n); await page.waitForTimeout(120); await page.screenshot({ path: `${out}${n}.png` }); };
const open = () => page.locator('.games .card-box[data-kind=level]').tap();

/** Play one round. `miss` gets the first question wrong once. */
async function play(set, { miss = false, tag = '' } = {}) {
  let left = miss;
  for (let i = 0; i < 20; i++) {
    if (await S('.l-end').count()) { await shot('l-end' + tag); return; }
    await fits(set.id);
    if (await S('.g-pairs').count()) {
      await shot('l-match' + tag);
      for (const v of await S('.opt.a').evaluateAll(e => e.map(x => x.dataset.v))) { await S(`.opt.a[data-v="${v}"]`).tap(); await S(`.opt.b[data-v="${v}"]`).tap(); }
    } else {
      const q = await S('.g-say h2').innerText(), opts = await S('.opt').evaluateAll(e => e.map(x => x.dataset.v));
      const place = [[/Egyptian|مصري/, 'egyptian'], [/Levantine|شامي/, 'levantine'], [/Gulf|خليجي/, 'gulf'], [/news|الأخبار/, 'news'], [/official|رسمي/, 'official'], [/standard|الفصحى/, 'standard']].find(([r]) => r.test(q))[1];
      const right = set.words.find(w => w.place === place).ar, home = set.words.find(w => w.place === 'sudanese');
      assert.equal(await S('.plate b').innerText(), home ? home.ar : set.en); // starts from Sudanese, and never asks for it
      await shot((/gulf|egy|lev/.test(place) ? 'l-ask' : 'l-formal') + tag);
      if (left) { left = false; await S('.opt').nth(opts.findIndex(o => o !== right)).tap(); assert.equal(await S('.opt.bad').count(), 1); await shot('l-wrong' + tag); } else await S('.opt').nth(opts.indexOf(right)).tap();
      assert.equal(await S('.opt.good').getAttribute('data-v'), right);
    }
    await fits(set.id + ' answered'); await go();
  }
  assert.fail('The round never ended: ' + set.id);
}

await page.goto(`http://localhost:${server.address().port}/kalaami/`);
await page.locator('.home').waitFor(); await page.evaluate(() => navigator.serviceWorker.ready);
await page.locator('.home').evaluate(e => { e.scrollTop = 9999; }); await shot('l-home');
await open(); await S('.l-sets').waitFor(); await fits('picker'); await shot('l-picker');
assert.equal(await S('.l-sets button').count(), sets.length);

assert.ok(!sets.some(s => s.goals.some(g => g.endsWith('.sudanese'))));
for (const [i, { id }] of sets.entries()) {
  const set = JSON.parse(await readFile(`${all}/${id}.json`, 'utf8'));
  if (i > 3 && !process.env.ALL) continue;
  await S(`.l-sets [data-v="${id}"]`).tap(); await S('.dia').first().waitFor(); await fits(id + ' words'); await shot('l-words');
  assert.equal(await S('.dia').count(), set.words.length);
  assert.ok(!/yours/i.test(await S('.grow').innerText()));
  await go(); await play(set, { miss: !i }); if (!i) assert.ok(!(await S('.l-end b').innerText()).startsWith('0'));
  await go(); await S('.l-sets').waitFor();
}
const kept = await saved(); assert.ok(Object.keys(kept).length > 7);

// Add words
await S('.l-sets button').first().tap(); await S('.g-foot .quiet').tap();
await page.locator('.l-ticks button').nth(0).tap(); await page.locator('.l-ticks button').nth(1).tap(); await fits('add'); await shot('l-add');
await page.locator('.sheet .main').tap(); await page.waitForTimeout(200);
assert.deepEqual(await page.evaluate(async () => (await import('/kalaami/js/store.js')).state.words.map(w => w.en).sort()), ['now (Egyptian)', 'now (Sudanese)']);
await S('.g-foot .quiet').tap(); await page.locator('.l-ticks button').nth(0).tap(); await page.locator('.sheet .main').tap(); await page.waitForTimeout(200);
assert.equal(await page.evaluate(async () => (await import('/kalaami/js/store.js')).state.words.length), 2); // not twice

// No internet: opened sets still play, the others say why they can't
await ctx.setOffline(true); await page.reload(); await page.locator('.home').waitFor();
await open(); await S('.l-sets').waitFor(); assert.equal(await S('.away').count(), sets.length - (process.env.ALL ? sets.length : 4)); await shot('l-offline');
await S('.l-sets button').first().tap(); await S('.dia').first().waitFor(); await S('.bar-top button').tap(); await S('.l-sets').waitFor();
if (!process.env.ALL) { await S('.away').first().tap(); await page.locator('.sheet').waitFor(); await fits('offline'); await shot('l-offline-sheet'); await page.locator('.sheet .main').tap(); }
await S('.bar-top button').tap();
await ctx.setOffline(false);

// A phone that has never opened it, with no internet
const ctx2 = await browser.newContext({ viewport: { width: 440, height: 956 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p2 = await ctx2.newPage();
p2.setDefaultTimeout(4000);
await p2.goto(page.url()); await p2.locator('.home').waitFor(); await p2.evaluate(() => navigator.serviceWorker.ready); await p2.waitForTimeout(500);
await ctx2.setOffline(true); await p2.locator('.games .card-box[data-kind=level]').tap(); await p2.locator('.sheet').waitFor();
await p2.locator('.sheet .main').tap(); await p2.locator('.home').waitFor(); await p2.locator('.sheet').waitFor({ state: 'detached' });
await ctx2.setOffline(false);

// A backup brings the progress to a new icon
const file = await page.evaluate(async () => { const s = (await import('/kalaami/js/store.js')).state, l = await import('/kalaami/js/logic.js'); return l.makeBackup(s.words, {}, new Date(), [], s.settings.trees, s.settings.level); });
await p2.evaluate(async () => (await import('/kalaami/js/ui.js')).nav.backup());
await p2.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(file) });
await p2.locator('.sheet .main').tap(); await p2.waitForTimeout(300);
assert.deepEqual(await p2.evaluate(async () => (await import('/kalaami/js/store.js')).state.settings.level), kept);
await ctx2.close();

// In Arabic
await page.locator('.home').waitFor(); await page.locator('.home').evaluate(e => { e.scrollTop = 0; });
await page.locator('.lang [data-v=ar]').tap(); await page.waitForTimeout(100);
await page.locator('.home').evaluate(e => { e.scrollTop = 9999; }); await shot('l-ar-home');
await open(); await S('.l-sets').waitFor(); await fits('Arabic picker'); await shot('l-ar-picker');
const first = JSON.parse(await readFile(`${all}/${sets[0].id}.json`, 'utf8'));
await S('.l-sets button').first().tap(); await S('.dia').first().waitFor(); await shot('l-ar-words'); await go(); await play(first, { tag: '-ar' });
assert.ok(!/[A-Za-z]{3}/.test(await S('.grow').innerText()));

assert.deepEqual(errors, []);
await browser.close(); server.close();
console.log('Level up: all checks passed');
