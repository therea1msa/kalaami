// Walks through the whole app at iPhone 16 Pro Max size and saves pictures in test-output/.
// Needs Playwright with Chromium. Uses made-up sample words only.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const docs = new URL('../docs/', import.meta.url), out = new URL('../test-output/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webmanifest: 'application/manifest+json', png: 'image/png', json: 'application/json', ttf: 'font/ttf' };
// Served from a subfolder, like GitHub Pages does.
const server = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname.replace('/kalaami/', '') || 'index.html';
  try { const b = await readFile(new URL(p, docs)); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/kalaami/`;

const PAIRS = [['sun', 'شمس'], ['moon', 'قمر'], ['book', 'كتاب'], ['school', 'مدرسة'], ['house', 'بيت'], ['door', 'باب'], ['window', 'نافذة'], ['river', 'نهر'], ['mountain', 'جبل'],
  ['sea', 'بحر'], ['tree', 'شجرة'], ['bread', 'خبز'], ['milk', 'حليب'], ['apple', 'تفاحة'], ['to write', 'يكتب'], ['to read', 'يقرأ'], ['big', 'كبير'], ['small', 'صغير'], ['new', 'جديد'],
  ['a very long walk along the river at night', 'نزهة طويلة على ضفة النهر في الليل'], ['car(s)', 'سيارة/ات'], ['red', 'أحمر'], ['library', 'مكتبة'], ['teacher(s)', 'معلم/معلمون'], ['clock', 'ساعة'], ['garden', 'حديقة']];
const SAMPLE = JSON.stringify({ app: 'kalaaMi', format: 1, savedAt: '2026-12-24T12:00:00Z', words: [...PAIRS.map(([en, ar], i) => ({ id: 's' + i, en, ar, marked: i % 9 === 2 })), { id: 'h1', en: '', ar: 'قطار' }, { id: 'h2', en: 'bridge', ar: '' }] });
await writeFile(out + 'sample.json', SAMPLE);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: +process.env.SCALE || 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
page.setDefaultTimeout(5000);
await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 62, bottom: 34, left: 0, right: 0 } }).catch(() => console.log('no safe area override'));
const shot = async n => { await page.waitForTimeout(420); await page.screenshot({ path: `${out}${n}.png` }); };
const tap = (s, o) => page.locator(s).first().tap(o);
const say = (t, exact = true) => page.getByText(t, { exact }).first();
const texts = s => page.locator(s).allTextContents();
const chip = name => page.locator('.chips .chip', { hasText: name }).first().tap();
const enter = () => page.keyboard.press('Enter');
const type = t => page.keyboard.type(t);
const focused = () => page.evaluate(() => document.activeElement.dataset.side || document.activeElement.tagName);

await page.goto(url);
await say('Add your first word').waitFor();
await shot('01-home-empty');

// Adding: the first letter picks the half, Next crosses over, Done saves
await say('Add your first word').tap();
await page.locator('.add input').first().waitFor();
await tap('.add .l-en');
await type('سماء');
assert.equal(await focused(), 'ar');
assert.equal(await page.inputValue('.add .l-ar input'), 'سماء');
await enter(); assert.equal(await focused(), 'en');
await type('sky'); assert.ok(await page.locator('.plus.ready').count());
await enter();
assert.deepEqual(await texts('.row .t'), ['sky', 'سماء']);
assert.equal(await focused(), 'en');
await type('the sky'); await enter(); await type('سَماء'); await enter();
await say('is already on your list', false).waitFor();
assert.equal(await page.locator('.row').count(), 1);
await page.fill('.add .l-ar input', ''); await page.fill('.add .l-en input', 'rain'); await tap('.plus');
await say('Saved to Incomplete').waitFor();
await tap('#toast button');
assert.equal(await page.locator('.inc-tab').count(), 0);

// Restore, both ways
const restore = async text => { await page.locator('.links button').nth(1).tap(); await page.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) }); };
await restore('{"x":1}'); await say('That file isn’t a kalaaMayn backup').waitFor();
await say('Done').tap();
await restore(SAMPLE); await say('Restore this backup?').waitFor(); await shot('30-restore');
await say('Add only the missing words').tap();
assert.equal(await page.locator('.row').count(), 27);
assert.equal((await texts('.row .t'))[0], 'sky');
await restore(SAMPLE); await say('Replace my whole list').tap();
assert.equal(await page.locator('.row').count(), 26);
await shot('02-words');

// Search, mark, hide, edit, delete, undo
await tap('.find input'); await type('مدرسه');
assert.deepEqual(await texts('.row .t[lang=en]'), ['school']);
await page.fill('.find input', 'ar'); await shot('03-search'); await tap('.clear'); await page.evaluate(() => document.activeElement.blur());
await tap('.row .mark'); assert.equal(await page.locator('.mark[aria-pressed=true]').count(), 4);
await chip('Marked'); assert.equal(await page.locator('.row').count(), 4); await shot('04-marked'); await chip('All');
await say('Hide Arabic').tap(); await tap('.row:nth-child(3) .bar'); await shot('05-hidden');
await say('Show both').tap();
await say('moon').tap(); assert.equal(await focused(), 'en');
await type('light'); await shot('06-edit'); await enter(); await say('moonlight').waitFor();
await say('moonlight').tap(); await say('Delete').tap(); await say('Deleted “moonlight”').waitFor(); await shot('07-deleted');
assert.equal(await page.locator('.row').count(), 25);
await tap('#toast button'); assert.equal((await texts('.row .t[lang=en]'))[1], 'moonlight');
const long = page.locator('.row', { hasText: 'very long walk' }); await long.scrollIntoViewIfNeeded(); await shot('08-long');
// The free gap on a long line still opens the card
const b = await long.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2 - 27, b.y + b.height / 2);
await page.locator('.pop').waitFor(); await shot('09-card-long'); await tap('.pop .stage'); await shot('10-card-flipped');
await page.touchscreen.tap(20, 90); await page.locator('.pop').waitFor({ state: 'detached' });

// Incomplete
await tap('.inc-tab', { position: { x: 8, y: 25 } }); await shot('11-incomplete');
await say('Add Arabic').tap(); assert.equal(await focused(), 'ar'); await type('جسر'); await enter();
await say('Complete, and moved to your words').waitFor();
assert.equal((await texts('.row .t'))[0], 'bridge');

// Bulk Add
await page.locator('.links button').first().tap();
await page.locator('.cols button').nth(1).tap();
for (const t of ['غيمة', 'مطر', 'بيت', 'ريح']) { await type(t); await enter(); }
assert.equal(await focused(), 'ar');
await page.setViewportSize({ width: 440, height: 598 }); await shot('12-bulk-typing'); await page.setViewportSize({ width: 440, height: 956 });
await say('Go to English').tap();
for (const t of ['cloud', 'rain', 'house']) { await type(t); await enter(); }
await page.locator('.b-typing .main').tap(); await say('2 complete, 1 incomplete, 1 skipped').waitFor(); await shot('13-bulk-check');
await page.waitForTimeout(500); await page.reload(); await tap('#tabs button:last-child'); await page.locator('.links button').first().tap();
await say('Add 3 words').tap(); await say('2 added, 1 incomplete, 1 skipped').waitFor(); await shot('14-bulk-added');
assert.deepEqual((await texts('.row .t[lang=en]')).slice(0, 3), ['cloud', 'rain', 'bridge']);

// Home and flashcards
await tap('#tabs button'); assert.equal(await page.locator('.about').innerText(), 'v1.7.0\n© 2026 kalaaMayn, a Red Ace Venture'); await shot('15-home');
await say('Start').tap(); await shot('16-card'); await tap('.stage'); await shot('17-card-back');
const starred = () => page.evaluate(async () => (await import('./js/store.js')).state.words.filter(w => w.marked).length);
const before = await starred(); await page.evaluate(async () => { const s = await import('./js/store.js'); const n = document.querySelector('.stage .word').textContent; const w = s.state.words.find(x => x.en === n); window.wasMarked = w.marked; });
await say('Still learning').tap(); await page.waitForTimeout(300);
assert.equal(await starred(), before + (await page.evaluate(() => window.wasMarked) ? 0 : 1));
const swipeRight = async () => { const s = await page.locator('.stage').boundingBox(); await page.mouse.move(s.x + 150, s.y + 200); await page.mouse.down(); await page.mouse.move(s.x + 300, s.y + 200, { steps: 4 }); await page.mouse.up(); };
await swipeRight(); assert.equal(await page.locator('.r-top h2').textContent(), '2 of 24'); // no swiping before the flip
await tap('.stage'); await page.waitForTimeout(400); await swipeRight(); await page.waitForTimeout(250);
assert.equal(await page.locator('.r-top h2').textContent(), '3 of 24');
for (let i = 3; i <= 24; i++) { await say('Flip card').tap(); await say('Got it').tap(); await page.waitForTimeout(250); }
await say('Practice this 1').waitFor(); await shot('18-finished'); await say('Back to Home').tap();

// Match up
await tap('.games button'); await shot('19-match');
const words = await page.evaluate(async () => (await import('./js/store.js')).state.words);
let missedOne = false;
while (await page.locator('.board').count()) {
  const en = page.locator('.m.en').first(); if (!await en.count()) { await page.waitForTimeout(100); continue; }
  const id = await en.getAttribute('data-id'); await en.tap();
  if (!missedOne) { missedOne = true; await shot('20-match-pick'); await page.locator(`.m.ar:not([data-id="${id}"])`).first().tap(); await shot('21-match-miss'); await page.waitForTimeout(700); await page.locator(`.m.en[data-id="${id}"]`).tap(); }
  await page.locator(`.m.ar[data-id="${id}"]`).tap(); await page.waitForTimeout(620);
}
await say('first best time', false).waitFor(); await shot('22-match-done'); await say('Back to Home').tap();

// Type it
await page.locator('.games button').nth(1).tap(); assert.equal(await focused(), 'INPUT');
const L = await import('../docs/js/logic.js');
const now = async () => { const p = await page.locator('.prompt .txt').textContent(); return words.find(w => w.en === p || w.ar === p); };
await page.setViewportSize({ width: 440, height: 598 }); await shot('23-type');
let w = await now(); await type(L.answers(w.ar)[0]); await enter(); await say('Correct').waitFor(); await shot('24-type-right'); await enter();
w = await now(); await type(L.answers(w.ar)[0].slice(0, -1) + 'ظ'); await enter(); await say('Correct answer').waitFor(); await shot('25-type-miss'); await enter();
await say('Switch').tap(); w = await now(); await type(L.answers(w.en)[0]); await enter(); await say('Correct').waitFor(); await enter();
await say('Show answer').tap(); await shot('26-type-shown'); await enter();
await page.setViewportSize({ width: 440, height: 956 }); await tap('.leave');

// Backup file, then offline with everything still there
await tap('#tabs button:last-child'); await page.locator('.links button').nth(1).tap(); await shot('27-backup');
await page.evaluate(() => { navigator.canShare = undefined; });
const [dl] = await Promise.all([page.waitForEvent('download'), say('Save a backup').tap()]);
const saved = L.readBackup(await readFile(await dl.path(), 'utf8'));
assert.equal(saved.words.length, 31); assert.equal(saved.words[0].en, 'cloud');
await page.waitForFunction(async () => (await navigator.serviceWorker.ready) && (await caches.keys()).length === 1);
await page.reload(); server.close(); server.closeAllConnections(); await ctx.setOffline(true);
await page.reload(); await say('Flashcards').waitFor(); await say('29 words', false).waitFor(); await shot('28-offline');
assert.ok(await page.evaluate(() => document.fonts.check('600 20px "El Messiri"')));

assert.deepEqual(errors, []);
await browser.close();
console.log('All app checks passed');
