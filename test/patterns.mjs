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
  for (const e of document.querySelectorAll('.opt,.line,.leaf,.tag,.g-tiles span,.g-roots button,.g-same div,.bin .in,.clue,.b-word b,.b-word .n,.b-tray button,.w-let button,.g-mode')) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) bad.push('cramped: ' + e.textContent.slice(0, 40));
  return bad;
}), [], n);
const go = () => S('.g-foot .main').tap();
const saved = () => page.evaluate(async () => (await import('/kalaami/js/store.js')).state.settings.trees);

const strip = x => x.replace(/ـ/g, ''), T = await import('../docs/js/trees.js'), d = T.index(data);
const wordOf = ar => { for (const root of data.roots) for (const w of root.words) if (w.ar === ar) return { root, w }; throw new Error('No word ' + ar); };
const pick = async v => { await S(`.opt[data-v="${v}"]`).tap(); };
const wait = (sel, o) => S(sel).first().waitFor(o);

/** The quick game after a round of one root. */
async function quick(tag) {
  if (await S('.g-bins').count()) {
    const branches = await S('.bin').evaluateAll(e => e.map(x => x.dataset.v)), ids = await S('.g-pool .opt').evaluateAll(e => e.map(x => x.dataset.v)), w0 = words.find(w => w.id === ids[0]);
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
  return false;
}

/** One word, however it is asked. `miss` answers wrong first. Returns the word and how it was asked. */
async function one(root, { miss = false, tag = '' } = {}) {
  await wait('.g-say');
  let x, kind;
  if (await S('.w-let').count()) {
    kind = 'solve'; x = wordOf((await S('.w-word').innerText()).trim());
    await shot('p-root' + tag);
    const parts = T.letters(x.w.ar, x.root.letters);
    if (miss) { await S(`.w-let button[data-v="${parts.findIndex(p => !p.root)}"]`).tap(); await shot('p-root-wrong' + tag); }
    for (let k = 0; k < parts.length; k++) if (parts[k].root) await S(`.w-let button[data-v="${k}"]`).tap();
    await shot('p-root-found' + tag); await fits('found ' + x.w.ar); await go();
    const p = T.patternOf(d, x.w); await wait(`.opt[data-v="${p.id}"]`); await shot('p-spot' + tag); await fits('spot ' + x.w.ar);
    if (miss) { await S(`.opt:not([data-v="${p.id}"])`).first().tap(); await shot('p-spot-wrong' + tag); await fits('spot wrong ' + x.w.ar); }
    await pick(p.id); await wait(`.opt[data-v="${x.w.id}"]`); await shot('p-combine' + tag); await fits('combine ' + x.w.ar);
    if (miss) { await S(`.opt:not([data-v="${x.w.id}"])`).first().tap(); await shot('p-combine-wrong' + tag); await fits('combine wrong ' + x.w.ar); }
    await pick(x.w.id);
  } else if (await S('.b-tray').count()) {
    kind = 'build'; const en = /[“«]\W*(.*?)\W*[”»]/.exec(await S('.g-say').innerText())[1];
    const rootAr = strip((await S('.b-word b').allInnerTexts()).join(''));
    const r = data.roots.find(q => q.letters.join('') === rootAr); x = { root: r, w: r.words.find(w => w.en === en && T.canBuild(r, w)) };
    assert.ok(x.w, en); await shot('p-build' + tag); await fits('build ' + x.w.ar);
    const want = T.added(x.w.ar, r.letters), tray = (await S('.b-tray button').allInnerTexts()).map(strip);
    if (miss) { // pieces that don't belong, in the right places
      const other = tray.map((_, i) => i).filter(i => !want.some(o => o[1] === tray[i]));
      for (const [k, [at]] of want.entries()) { await S('.b-tray button').nth(other[k]).tap(); await S(`.b-word .gap[data-v="${at}"]`).tap(); }
      await wait('.b-word .bad'); await shot('p-build-wrong' + tag); await fits('build wrong');
    }
    for (const [at, s] of want) { await S('.b-tray button').nth(tray.indexOf(s)).tap(); if (at === want[0][0]) await shot('p-build-held' + tag); await S(`.b-word .gap[data-v="${at}"]`).tap(); }
  } else if (await S('.r-opts').count()) {
    kind = 'pick'; const en = /[“«]\W*(.*?)\W*[”»]/.exec(await S('.g-say').innerText())[1], ids = await S('.opt').evaluateAll(e => e.map(q => q.dataset.v));
    const root = data.roots.find(r => ids.includes(r.id) && r.words.some(w => w.en === en)); x = { root, w: root.words.find(w => w.en === en) };
    await shot('p-pick' + tag); await fits('pick ' + x.w.ar);
    if (miss) { await S(`.opt:not([data-v="${root.id}"])`).first().tap(); await shot('p-pick-wrong' + tag); }
    await pick(root.id);
  } else {
    kind = 'choose'; const en = await text('.leaf.ask'), ids = await S('.opt').evaluateAll(e => e.map(q => q.dataset.v)); x = wordOf(words.find(w => ids.includes(w.id) && w.en === en).ar);
    await shot('p-choose' + tag); await fits('choose ' + x.w.ar);
    if (miss) { await S(`.opt:not([data-v="${x.w.id}"])`).first().tap(); await shot('p-choose-wrong' + tag); }
    await pick(x.w.id);
  }
  await wait('.g-foot .quiet'); await shot('p-done-' + kind + (miss ? '-missed' : '') + tag); await fits('done ' + x.w.ar);
  const act = await S('.g-foot .main').getAttribute('data-do'); await go();
  if (act === 'grow') { await wait('.leaf.grown'); await shot('p-grown' + tag); await fits('grown'); await go(); }
  return { ...x, kind, act };
}
const over = async () => (await S('.w-list').count()) > 0;
/** A whole round, up to the list at the end. */
async function round({ miss = -1, tag = '' } = {}) {
  const out = [], n = await S('.dots i').count();
  for (let i = 0; i < n; i++) out.push(await one(null, { miss: i === miss, tag }));
  await quick(tag); await wait('.w-list'); await shot('p-end' + (miss >= 0 ? '-missed' : '') + tag); await fits('end'); assert.ok(await over());
  return out;
}

await page.goto(`http://localhost:${server.address().port}/kalaami/`);
await page.locator('.games .card-box').nth(2).waitFor();
// Same size as the other game cards, and on the left of its own line
const box = i => page.locator('.games .card-box').nth(i).boundingBox();
const [a, , c] = [await box(0), await box(1), await box(2)];
assert.ok(Math.abs(a.width - c.width) < 1 && Math.abs(a.height - c.height) < 1 && Math.abs(a.x - c.x) < 1 && c.y > a.y);
await page.locator('.home').evaluate(e => { e.scrollTop = 9999; }); await shot('p-home');
await page.locator('.games .card-box').nth(2).tap(); // works before any word is added
await wait('.g-hero'); await shot('p-picker');
assert.equal(await S('.g-roots button').count(), 49);

// One root from nothing to learned: every way of asking, wrong answers, and one word that comes back later
const r0 = data.roots[0], common = r0.words.filter(w => !w.rare);
assert.ok(await S('.g-mode.shut').count()); await S('.g-mode.shut').tap(); assert.match(await page.locator('#toast').innerText(), /3 more roots/);
assert.equal(await S('.g-roots.mine').count(), 0);
await S('.g-roots button').first().tap(); await wait('.tag'); await shot('p-tree-new'); assert.equal(await title(), 'A new tree');
await go();
const first = await round({ miss: 1 });
let state = await saved(); assert.equal(Object.keys(state.words).length, 4); assert.deepEqual(Object.keys(state.misses), [first[1].w.id]);
await S('.g-foot .quiet').tap(); await wait('.tag'); await shot('p-tree'); assert.match(await title(), /4 of 20 on the tree/);
await S('.tag.on').first().tap(); await wait('.line'); await shot('p-branch');
await S('.line').first().tap(); await page.locator('.g-sheet').waitFor(); await shot('p-word'); await fits('sheet');
await page.locator('.g-sheet .main').tap();
assert.equal(await page.evaluate(async () => (await import('/kalaami/js/store.js')).state.words.length), 1);
await page.waitForTimeout(350); await S('.bar-top button').tap(); await go();
for (let k = 0; ; k++) { assert.ok(k < 9); await round(); state = await saved(); if (common.every(w => state.words[w.id])) break; await go(); }
assert.match(await title(), /You’ve learned/); await shot('p-learned');
await S('.g-foot .quiet').tap(); assert.equal(await title(), 'You’ve learned this root'); await shot('p-tree-learned');
while (await title() !== 'Tree complete') { await go(); await round(); await S('.g-foot .quiet').tap(); await wait('.tag'); }
await shot('p-complete'); assert.equal(Object.keys((await saved()).words).length, 28); await S('.bar-top button').tap();
await wait('.g-roots.mine .full'); await shot('p-picker-1');

// Every way of asking gets a wrong answer once
const set = f => page.evaluate(`(async () => { const s = await import('/kalaami/js/store.js'), x = structuredClone(s.state.settings.trees); ${f}; s.set({ trees: x }); })()`);
const reopen = async () => { await S('.bar-top button').tap(); await page.locator('.games .card-box').nth(2).tap(); await wait('.g-hero'); };
await set(`${JSON.stringify(data.roots.slice(1, 3).flatMap(r => r.words.filter(w => !w.rare).map(w => w.id)))}.slice(0, -1).forEach(k => { x.words[k] = 1; })`);
await reopen(); assert.match(await S('.g-mode.shut').innerText(), /2 so far/);
await S('.g-mode').first().tap(); const lastOne = await round(); assert.equal(lastOne.length, 5); assert.match(await S('.g-say p').innerText(), /Mixed roots is open/); await shot('p-opened');
await go(); await wait('.g-hero'); assert.equal(await S('.g-mode.shut').count(), 0); await shot('p-picker-open');
const kinds = new Set();
for (let k = 0; k < +(process.env.MIXED || 4); k++) { await S('.g-mode.second').tap(); const list = await round({ miss: k % 5, tag: k ? '' : '-mix' }); list.forEach(x => kinds.add(x.kind)); assert.ok(new Set(list.map(x => x.root.id)).size >= 3); await S('.g-foot .quiet').tap(); await wait('.g-hero'); }
assert.ok(kinds.has('solve') && kinds.has('build') && kinds.has('pick'));
state = await saved(); assert.ok(Object.keys(state.misses).every(id => state.words[id])); // a miss never takes a word off its tree

// Three days later the missed words are back, first in the next round
const backs = Object.keys(state.misses).slice(0, 2);
await set(`Object.keys(x.misses).forEach(k => { if (${JSON.stringify(backs)}.includes(k)) x.misses[k] -= 4 * 864e5; else delete x.misses[k]; })`);
await reopen(); await wait('.g-back'); await shot('p-back'); await S('.g-mode.second').tap(); assert.match(await title(), /This one is back|Make|Which root/); await shot('p-is-back');
await S('.leave').tap(); await wait('.g-hero'); await set('x.misses = {}');

// Words already in the list start on their tree
await page.evaluate(async () => { const s = await import('/kalaami/js/store.js'); s.change({ put: [s.newWord('to travel', 'سافر'), s.newWord('traveler', 'مسافر')] }); });
await reopen(); await S(`.g-roots [data-v="${data.roots[4].id}"]`).tap(); await wait('.tag'); await shot('p-known'); assert.match(await title(), /You already know/);
await S('.tag.on').first().tap(); await wait('.g-own'); await shot('p-known-branch'); await S('.bar-top button').tap(); await S('.bar-top button').tap();

// Roots all the way. ALL=1-48 plays them all; a smaller range makes it quicker to split up.
const [lo, hi] = (process.env.ALL || '1-0').split('-').map(Number);
for (let i = lo; i <= hi; i++) {
  const r = data.roots[i];
  await S(`.g-roots [data-v="${r.id}"]`).tap(); await wait('.tag');
  for (let k = 0; k < 9 && await title() !== 'Tree complete'; k++) { await go(); await round(); await S('.g-foot .quiet').tap(); await wait('.tag'); await fits('tree ' + r.id); }
  assert.equal(await title(), 'Tree complete', r.id);
  for (const b of await S('.tag').evaluateAll(e => e.map(x => x.dataset.v))) { await S(`.tag[data-v=${b}]`).tap(); await wait('.line'); await fits(r.id + b); await S('.bar-top button').tap(); await wait('.tag'); }
  await S('.bar-top button').tap(); await wait('.g-hero');
}
if (process.env.ALL) { assert.deepEqual(errors, []); await browser.close(); server.close(); console.log('Roots', process.env.ALL, 'played to the end'); process.exit(0); }

// The patterns: learn them all, one mistake included
await S('.g-learn').tap(); assert.equal(await title(), 'All 30 patterns'); assert.equal(await S('.tag.on').count(), 5); await shot('p-learn');
let lessons = 0, wrongOnce = false;
await go();
while (true) {
  if (await S('.tag').count()) { if (await S('[data-do=all]').count()) break; if (lessons === 3) await shot('p-learn-2'); await go(); continue; }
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
assert.ok(await S('[data-do=all]').count());
const kept = await saved(); assert.equal(Object.values(kept.patterns).filter(x => x[0] === 2).length, 5);

// It is still there after closing the app, and with no internet
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(500);
await ctx.setOffline(true); await page.reload();
await page.locator('.games .card-box').nth(2).tap(); await wait('.g-hero');
assert.equal(await S('.g-roots .full').count(), 3); assert.deepEqual(await saved(), kept);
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
await page.locator('.games .card-box').nth(2).tap(); await wait('.g-hero'); await shot('p-ar-picker');
await S('.g-mode').first().tap(); const arOne = await round({ miss: 0, tag: '-ar' }); assert.equal(arOne.length, 5);
await S('.g-foot .quiet').tap(); await wait('.tag'); await shot('p-ar-tree'); await S('.tag.on').first().tap(); await wait('.line'); await S('.line').first().tap(); await shot('p-ar-word'); await page.locator('.g-sheet .plain').tap(); await page.waitForTimeout(350); await S('.bar-top button').tap(); await S('.bar-top button').tap();
for (let k = 0; k < 2; k++) { await wait('.g-hero'); await S('.g-mode.second').tap(); await round({ miss: 1 + k, tag: '-ar' }); assert.ok(!/[A-Za-z]{3}/.test((await S('.g-say').innerText()).replace(/«[^»]*»/g, ''))); await S('.g-foot .quiet').tap(); }
await wait('.g-hero');
await S('.g-learn').tap(); await shot('p-ar-learn'); await S('.tag[data-v=ideas]').tap(); await shot('p-ar-ideas'); await S('.line').nth(4).tap(); await shot('p-ar-pattern'); await page.locator('.g-sheet .main').tap(); await shot('p-ar-lesson'); await go(); await S('.opt').first().tap(); await shot('p-ar-try');
assert.ok(!/[A-Za-z]{3}/.test((await S('.g-say').innerText()).replace(/«[^»]*»/g, '')));

assert.deepEqual(errors, []);
await browser.close(); server.close();
console.log('Word patterns: all checks passed');
