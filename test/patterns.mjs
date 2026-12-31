// Plays the word patterns game at iPhone 16 Pro Max size: a whole tree, the lessons, reviews, Arabic, backup and no internet.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const docs = new URL('../docs/', import.meta.url), out = new URL('../test-output/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', ttf: 'font/ttf' };
const server = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname.replace('/kalaami/', '') || 'index.html';
  try { const b = await readFile(new URL(p, docs)); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const data = JSON.parse(await readFile(new URL('data/roots.json', docs), 'utf8'));
const words = data.roots.flatMap(r => r.words), byEn = (r, en) => r.words.filter(w => w.en === en);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: +process.env.SCALE || 1, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
page.setDefaultTimeout(4000);
await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, bottom: 34, left: 0, right: 0 } }).catch(() => {});
const S = s => page.locator('#screen ' + s), title = () => S('.g-say h2').innerText(), text = async s => (await S(s).innerText()).trim();
const shots = new Set();
const shot = async n => { if (shots.has(n)) return; shots.add(n); await page.waitForTimeout(120); await fits(n); await page.screenshot({ path: `${out}${n}.png` }); };
/** Nothing may stick out of the screen, sit on top of something else, or need scrolling where it can't. */
const fits = async n => assert.deepEqual(await page.evaluate(() => {
  const bad = [], g = document.querySelector('#screen .grow');
  if (!g) return bad;
  if (g.scrollHeight > g.clientHeight + 1) bad.push('too tall by ' + (g.scrollHeight - g.clientHeight));
  for (const e of document.querySelectorAll('.grow b,.grow small,.grow h2,.grow p,.grow span,.g-sheet *')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > 440)) bad.push('off screen: ' + e.textContent.slice(0, 30)); }
  for (const e of document.querySelectorAll('.opt,.line,.leaf,.tag,.g-tiles span,.g-roots button,.g-same div,.bin .in')) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) bad.push('cramped: ' + e.textContent.slice(0, 40));
  return bad;
}), [], n);
const go = () => S('.g-foot .main').tap();
const saved = () => page.evaluate(async () => (await import('/kalaami/js/store.js')).state.settings.trees);

/** Answer whatever is on screen. Returns false when it is not part of a round. */
async function step(root, { miss = false, tag = '' } = {}) {
  if (await S('.g-bins').count()) {
    const branches = await S('.bin').evaluateAll(e => e.map(x => x.dataset.v));
    const ids = await S('.g-pool .opt').evaluateAll(e => e.map(x => x.dataset.v));
    const w0 = words.find(w => w.id === ids[0]);
    await S('.g-pool .opt').first().tap();
    await S(`.bin[data-v=${branches.find(b => b !== w0.branch)}]`).tap(); // wrong on purpose: nothing moves
    assert.equal(await S('.g-pool .opt').count(), 4);
    for (const id of ids) { await S(`.g-pool .opt[data-v="${id}"]`).tap(); await S(`.bin[data-v=${words.find(w => w.id === id).branch}]`).tap(); }
    await shot('p-sort' + tag); await go(); return true;
  }
  if (await S('.g-pairs').count()) {
    await shot('p-pairs' + tag);
    for (const i of [0, 1, 2]) { await S(`.a[data-v="${i}"]`).tap(); await S(`.b[data-v="${i}"]`).tap(); }
    await go(); return true;
  }
  const isPiece = await S('.g-piece').count();
  if (!isPiece && !await S('.leaf.ask').count()) return false;
  await shot((isPiece ? 'p-piece' : 'p-ask') + tag);
  let right;
  if (isPiece) {
    const p = await S('.g-say p').innerText(), en = /[“«]\W*(.*?)\W*[”»]/.exec(p)[1].toLowerCase(), all = byEn(root, root.words.find(w => w.en.toLowerCase() === en)?.en);
    const tail = (await S('.g-tiles span:not(.gap)').allInnerTexts()).join('').replaceAll('ـ', '');
    const opts = await S('.opt').evaluateAll(e => e.map(x => x.dataset.v));
    right = opts.filter(o => all.some(w => o.replaceAll('ـ', '') + tail === w.ar));
    assert.equal(right.length, 1, 'one right piece for ' + en);
  } else right = (await S('.opt').evaluateAll(e => e.map(x => x.dataset.v))).filter(id => byEn(root, words.find(w => w.id === id).en).length && words.find(w => w.id === id).en === asked);
  return right;
}
let asked;
async function play(root, opts = {}) {
  let missed = !opts.miss, n = 0;
  while (true) {
    asked = await S('.leaf.ask').count() ? await text('.leaf.ask') : '';
    const r = await step(root, opts);
    if (r === false) return n;
    if (r === true) continue;
    assert.equal(r.length, 1, 'one right answer for ' + asked);
    const pickOne = missed ? S(`.opt[data-v="${r[0]}"]`) : S(`.opt:not([data-v="${r[0]}"])`).first();
    await pickOne.tap(); missed = true; n++;
    await S('.g-foot .main').waitFor();
    await shot('p-reveal' + (opts.tag || '')); await fits('reveal');
    await go();
  }
}

await page.goto(`http://localhost:${server.address().port}/kalaami/`);
await page.locator('.games .card-box').nth(2).waitFor();
// Same size as the other game cards, and on the left of its own line
const box = i => page.locator('.games .card-box').nth(i).boundingBox();
const [a, , c] = [await box(0), await box(1), await box(2)];
assert.ok(Math.abs(a.width - c.width) < 1 && Math.abs(a.height - c.height) < 1 && Math.abs(a.x - c.x) < 1 && c.y > a.y);
await page.locator('.home').evaluate(e => { e.scrollTop = 9999; }); await shot('p-home');
await page.locator('.games .card-box').nth(2).tap(); // works before any word is added
await S('.g-roots').waitFor(); await shot('p-picker');
assert.equal(await S('.g-roots button').count(), 30);

// One whole tree, from the first word to complete, with one mistake on the way
const ktb = data.roots[0];
await S('.g-roots button').first().tap();
await S('.medal').waitFor(); await shot('p-meet'); await go();
assert.equal(await S('.opt').count(), 2);
await play(ktb, { miss: true });
assert.equal(Object.keys((await saved()).words).length, 4); // people, without the rare one; the missed word came back
assert.match(await title(), /is next/); await shot('p-tree');
await S('.tag.on').first().tap(); await S('.g-list').waitFor(); await shot('p-branch');
await S('.line').first().tap(); await page.locator('.g-sheet').waitFor(); await shot('p-word');
await page.locator('.g-sheet .main').tap();
assert.equal(await page.evaluate(async () => (await import('/kalaami/js/store.js')).state.words.length), 1);
await S('.line').first().tap(); assert.ok(await page.locator('.g-sheet .main').isDisabled()); await page.locator('.g-sheet .plain').tap();
await page.waitForTimeout(350);
await S('.bar-top button').tap();
let rounds = 0;
while (await title() !== 'Tree complete') { assert.ok(rounds++ < 20); await go(); await play(ktb); }
assert.equal(Object.keys((await saved()).words).length, 28);
await shot('p-complete');
assert.deepEqual(await S('.tag b').allInnerTexts().then(x => x.length), 5);
await go(); await S('.g-large').waitFor(); await shot('p-guess');
for (let i = 0; i < 5; i++) { await S('.opt').first().tap(); await shot('p-guessed'); await fits('guess'); await go(); }
assert.equal(await title(), 'Tree complete');
await S('.bar-top button').tap();

// Every other root, all the way. ALL=1-29 plays them all; a smaller range makes it quicker to split up.
const [lo, hi] = (process.env.ALL || '1-0').split('-').map(Number);
for (let i = lo; i <= hi; i++) {
  await S('.g-roots button').nth(i).tap(); await go();
  for (let k = 0; k < 20; k++) { await play(data.roots[i]); await fits('tree'); if (await title() === 'Tree complete') break; await go(); }
  for (const b of await S('.tag').evaluateAll(e => e.map(x => x.dataset.v))) { await S(`.tag[data-v=${b}]`).tap(); await fits(data.roots[i].id + b); for (const l of await S('.line').all()) { await l.tap(); await page.locator('.g-sheet').waitFor(); await fits('sheet'); await page.locator('.g-sheet .plain').tap(); await page.waitForTimeout(290); } await S('.bar-top button').tap(); }
  await S('.bar-top button').tap();
}

// The patterns: learn them all, one mistake included
await S('.g-learn').tap(); assert.equal(await title(), 'Five kinds of words'); await shot('p-learn');
let lessons = 0, wrongOnce = false;
await go();
while (true) {
  if (await S('.tag').count()) { if (await title() === 'Your tree is full') break; if (lessons === 3) await shot('p-learn-2'); await go(); continue; }
  assert.ok(lessons < 40);
  await shot('p-lesson'); await fits('lesson'); const shape = (await text('.g-big')).replaceAll('\u200d', ''), p = data.patterns.find(x => x.ar === shape);
  assert.ok(p, shape); await go();
  await shot('p-try');
  const letters = /root is ([^,]+),/.exec(await S('.g-say p').innerText())[1].trim().split(' '), want = p.ar.replace(/[فعل]/g, x => letters['فعل'.indexOf(x)]);
  if (!wrongOnce) { wrongOnce = true; await S('.opt').evaluateAll((e, w) => e.find(x => x.dataset.v !== w).click(), want); await shot('p-try-wrong'); await go(); continue; }
  await S(`.opt[data-v="${want}"]`).tap(); await shot('p-tried'); await fits('tried'); lessons++; await go();
}
assert.equal(lessons, 30); await shot('p-learn-full');
for (const b of ['actions', 'ideas', 'people', 'places', 'things']) { await S(`.tag[data-v=${b}]`).tap(); await shot('p-patterns-' + b); if (b === 'things') { await S('.line').nth(1).tap(); await page.locator('.g-sheet').waitFor(); await shot('p-pattern'); await page.locator('.g-sheet .plain').tap(); await page.waitForTimeout(350); } await S('.bar-top button').tap(); }

// Ten days later the patterns have faded, and a review brings them back
await page.evaluate(async () => { const s = await import('/kalaami/js/store.js'), x = structuredClone(s.state.settings.trees); Object.keys(x.patterns).slice(6, 11).forEach(k => { x.patterns[k][1] -= 10 * 864e5; }); s.set({ trees: x }); });
await S('.bar-top button').tap(); assert.match(await text('.g-learn small'), /5 to review/); await S('.g-learn').tap();
assert.equal(await title(), '5 patterns are fading'); await shot('p-fading'); await go();
for (let i = 0; i < 5; i++) {
  const shape = (await S('.medal b').innerText()).trim(), p = data.patterns.find(x => x.ar === shape);
  if (!i) await shot('p-review');
  await S(`.opt[data-v="${p.id}"]`).tap(); if (!i) await shot('p-reviewed'); await fits('review'); await go();
}
assert.equal(await title(), 'Your tree is full');
const kept = await saved(); assert.equal(Object.values(kept.patterns).filter(x => x[0] === 2).length, 5);

// It is still there after closing the app, and with no internet
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(500);
await ctx.setOffline(true); await page.reload();
await page.locator('.games .card-box').nth(2).tap(); await S('.g-roots').waitFor();
assert.equal(await S('.g-roots .full').count(), 1 + Math.max(0, hi - lo + 1)); assert.deepEqual(await saved(), kept);
await ctx.setOffline(false);

// A backup brings it to a new icon
const file = await page.evaluate(async () => { const s = (await import('/kalaami/js/store.js')).state, l = await import('/kalaami/js/logic.js'); return l.makeBackup(s.words, {}, new Date(), [], s.settings.trees); });
const ctx2 = await browser.newContext({ viewport: { width: 440, height: 956 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }), p2 = await ctx2.newPage();
await p2.goto(page.url()); await p2.locator('.home').waitFor();
await p2.evaluate(async () => (await import('/kalaami/js/ui.js')).nav.backup());
await p2.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(file) });
await p2.locator('.sheet .main').tap(); await p2.waitForTimeout(300);
assert.deepEqual(await p2.evaluate(async () => (await import('/kalaami/js/store.js')).state.settings.trees), kept);
await ctx2.close();

// In Arabic
await S('.bar-top button').tap(); await page.locator('.lang [data-v=ar]').tap(); await page.waitForTimeout(100);
await page.locator('.home').evaluate(e => { e.scrollTop = 9999; }); await shot('p-ar-home');
const lone = await box(2), firstCard = await box(0); assert.ok(Math.abs(lone.x - firstCard.x) < 1 && lone.x > 200); // on the right
await page.locator('.games .card-box').nth(2).tap(); await S('.g-roots').waitFor(); await shot('p-ar-picker');
if (!process.env.ALL) { await S('.g-roots button').nth(5).tap(); await shot('p-ar-meet'); await go(); await play(data.roots[5], { tag: '-ar' }); await shot('p-ar-tree'); for (let k = 0; k < 9; k++) { if (!await S('.g-foot .quiet').count()) { await go(); await play(data.roots[5], { tag: '-ar' }); } } await shot('p-ar-complete'); await go(); await S('.opt').first().tap(); await shot('p-ar-guess'); await S('.leave').tap(); await S('.tag').first().tap(); await S('.line').first().tap(); await shot('p-ar-word'); await page.locator('.g-sheet .plain').tap(); await page.waitForTimeout(350); await S('.bar-top button').tap(); await S('.bar-top button').tap(); }
await S('.g-learn').tap(); await shot('p-ar-learn'); await S('.tag[data-v=ideas]').tap(); await shot('p-ar-ideas'); await S('.line').nth(4).tap(); await shot('p-ar-pattern'); await page.locator('.g-sheet .main').tap(); await shot('p-ar-lesson'); await go(); await S('.opt').first().tap(); await shot('p-ar-try');
assert.ok(!/[A-Za-z]{3}/.test((await S('.g-say').innerText()).replace(/«[^»]*»/g, '')));

assert.deepEqual(errors, []);
await browser.close(); server.close();
console.log('Word patterns: all checks passed');
