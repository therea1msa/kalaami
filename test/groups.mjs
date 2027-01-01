// Walks through subsets, tricky words and the app in Arabic, the way a freshly added icon shows them.
// Uses made-up sample words only. Pictures go to test-output/ with a "g-" in front.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const docs = new URL('../docs/', import.meta.url), out = new URL('../test-output/', import.meta.url).pathname;
await mkdir(out, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webmanifest: 'application/manifest+json', png: 'image/png', json: 'application/json', ttf: 'font/ttf' };
const server = createServer(async (q, r) => {
  const p = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html';
  try { const b = await readFile(new URL(p, docs)); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] }); r.end(b); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const PAIRS = [['library', 'مكتبة'], ['bridge', 'جسر'], ['🇪🇬 how are you', 'إزيك'], ['coffee', 'قهوة'], ['stubborn', 'عنيد'], ['notebook', 'دفتر'], ['🇪🇬 now', 'دلوقتي'], ['traveler', 'مسافر'], ['good morning', 'صباح الخير'], ['patience', 'صبر'], ['river', 'نهر'], ['garden', 'حديقة']];
const SAMPLE = JSON.stringify({ app: 'kalaaMi', format: 1, words: [...PAIRS.map(([en, ar], i) => ({ id: 's' + i, en, ar, marked: i === 3 })), { id: 'h', en: 'fog', ar: '' }] });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 440, height: 894 }, deviceScaleFactor: +process.env.SCALE || 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
page.setDefaultTimeout(5000);
await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 34, left: 0, right: 0 } });
const shot = async n => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}g-${n}.png` }); };
const tap = s => page.locator(s).first().tap();
const say = (t, exact = true) => page.getByText(t, { exact }).first();
const chip = name => page.locator('.chip-slot .chip', { hasText: name }).first().tap();
const row = text => page.locator('#screen .row', { hasText: text }).first();
const rows = () => page.locator('#screen .row:visible').count();
const enter = () => page.keyboard.press('Enter');
const type = t => page.keyboard.type(t);
const store = fn => page.evaluate(async f => (0, eval)(f)((await import('./js/store.js')).state), `(${fn})`);
const tab = i => page.locator('#tabs button').nth(i).tap();

await page.goto(`http://localhost:${server.address().port}/`);
await tab(1);
await page.locator('.links button').nth(1).tap();
await page.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(SAMPLE) });
await say('Restore my words').tap();
await page.waitForTimeout(500);

// The diamond between the links sits on the center line
const mid = async s => { const b = await page.locator(s).first().boundingBox(); return b.x + b.width / 2; };
assert.ok(Math.abs(await mid('.links > svg') - await mid('.row .mark')) < .6);

// A new subset: a suggested name, with the flagged words already ticked
await say('+ New').tap(); await shot('01-new-subset');
await page.locator('.naming .chip', { hasText: 'Egyptian' }).tap(); await say('Create, then choose words').tap();
assert.equal(await page.locator('.choose [aria-pressed=true]').count(), 2);
await page.fill('.find input', 'bri'); assert.equal(await rows(), 1); await page.fill('.find input', '');
await row('bridge').locator('.open').tap({ position: { x: 15, y: 20 } }); await shot('02-choose');
await say('Done').tap(); await say('New words go in Egyptian').waitFor(); assert.equal(await rows(), 3); await shot('03-subset');

// Adding while it is open: new words go in it, and a pair already on the list can join it
await tap('.add .l-en'); await type('moon'); await enter(); await type('قمر'); await enter();
assert.equal(await rows(), 4);
await tap('.add .l-en'); await page.fill('.add .l-en input', 'river'); await page.fill('.add .l-ar input', 'نهر'); await tap('.plus');
await say('Add to Egyptian').tap(); await page.waitForTimeout(200); assert.equal(await rows(), 5);
await page.locator('.links button').first().tap(); await say('Add to Egyptian').waitFor();
for (const [i, [en, ar]] of [['star', 'نجمة'], ['garden', 'حديقة'], ['moon', 'قمر']].entries()) { const b = page.locator('.b-row').nth(i); await b.locator('input').first().fill(en); await b.locator('input').last().fill(ar); }
await page.evaluate(() => document.activeElement.blur()); await say('1 complete, 1 joining, 1 skipped').waitFor(); await shot('04-bulk');
await say('Add 2 words').tap(); await say('1 added, 1 joined, 1 skipped').waitFor(); assert.equal(await rows(), 7);
assert.equal(await store(s => s.words.length), 15);

// Subsets while editing a word, and a word in two of them
await chip('All'); await row('coffee').locator('.t').first().tap();
await page.locator('.edit .chip', { hasText: 'Egyptian' }).tap(); await shot('05-edit');
await page.locator('.edit .chip', { hasText: 'New' }).tap(); await page.fill('.name-box', 'egyptian'); await tap('.naming .main'); await say('You already have that subset').waitFor();
await page.fill('.name-box', 'Drinks'); await tap('.naming .main'); await page.locator('.edit').waitFor(); await say('Save').tap();
assert.deepEqual(await store(s => s.words.find(w => w.en === 'coffee').sets.length), 2);
await chip('Drinks'); assert.equal(await rows(), 1);

// Rename, delete, undo
await say('Choose words').tap(); await say('Rename').tap(); await page.fill('.name-box', 'Café'); await tap('.naming .main'); await page.waitForTimeout(350);
await say('Delete').tap(); await say('Delete subset').tap(); await say('Deleted Café').waitFor(); assert.equal(await rows(), 14);
await tap('#toast button'); await page.waitForTimeout(200); assert.equal(await rows(), 1);

// Home practices the chosen group, in flashcards and in the games
await tab(0); await chip('Café'); await say('1 word', false).waitFor(); await page.locator('.games button').first().tap();
await say('Board 1 of 1').waitFor(); assert.equal(await page.locator('.m').count(), 2); await tap('.leave');
await chip('Tricky'); await say('No tricky words yet').waitFor(); assert.ok(await page.locator('.games button').first().isDisabled()); assert.ok(await say('Start').isDisabled());

// Two misses make a word tricky and mark it, right answers bring it back and the star stays
await chip('Café');
const once = async ok => { await say('Start').tap(); await tap('.stage'); await page.waitForTimeout(100); await say(ok ? 'Got it' : 'Still learning').tap(); await say('Round finished').waitFor(); await say('Back to Home').tap(); };
await once(false); await once(false); await chip('Tricky'); await say('1 word', false).waitFor(); await shot('06-home');
await say('Start').tap(); await say('Tricky: missed 2 of the last 2 times').waitFor(); await shot('07-tricky-card'); await tap('.leave');
await tab(1); await chip('All'); assert.equal(await page.locator('.row.tricky .mark[aria-pressed=true]').count(), 1); await shot('08-tricky-row');
await tab(0); await chip('Café'); await once(true); await once(true); await once(true);
assert.deepEqual(await store(s => { const w = s.words.find(x => x.en === 'coffee'); return [w.tries, w.marked]; }), ['00111', true]);
await tab(1); await chip('All'); assert.equal(await page.locator('.row.tricky').count(), 0);

// Mastered: the crown, the hollow star, taking stars off one by one, all at once, and after a round
await page.evaluate(async () => {
  const s = await import('./js/store.js'), L = await import('./js/logic.js');
  const near = { tries: '1111', streak: 4, days: 2, day: '2020-01-01' }, there = { tries: '11111', streak: 5, days: 3, day: '2020-01-01' }, by = en => s.state.words.find(x => x.en === en);
  s.change({ put: [{ ...by('coffee'), ...near, marked: true }, { ...by('river'), ...there }, ...['bridge', 'patience', 'library'].map(en => ({ ...by(en), ...there, marked: true }))] });
});
await tab(0); await tab(1); await chip('Mastered'); assert.equal(await rows(), 4); await chip('All'); await shot('10-mastered-row');
await chip('Marked'); await say('3 mastered words are ready to unmark').waitFor(); await shot('11-ready');
const firstRows = await page.locator('#screen .row .s-en').allInnerTexts(); assert.deepEqual(firstRows.slice(0, 3).sort(), ['bridge', 'library', 'patience']);
await row('bridge').locator('.mark').tap(); await say('2 mastered words are ready to unmark').waitFor();
await say('Unmark both').tap(); await say('Stars taken off').waitFor(); assert.equal(await store(s => s.words.filter(x => x.marked && x.streak === 5).length), 0);
await tap('#toast button'); await say('Unmark both').waitFor();
await tab(0); await chip('Café'); await say('Start').tap(); await tap('.stage'); await page.waitForTimeout(100); await say('Got it').tap(); await say('You mastered “coffee”').waitFor(); await shot('12-mastered-now');
await say('Unmark it').tap(); assert.equal(await page.locator('.ready').count(), 0); assert.deepEqual(await store(s => { const x = s.words.find(y => y.en === 'coffee'); return [x.marked, x.streak, x.days]; }), [false, 5, 3]);
await say('Back to Home').tap(); await chip('Mastered'); await say('5 words', false).waitFor(); await shot('13-home-mastered');
await chip('Café'); await say('Start').tap(); await tap('.stage'); await page.waitForTimeout(100); await say('Got it').tap(); await say('Round finished').waitFor(); assert.equal(await page.locator('.ready').count(), 0); await say('Back to Home').tap(); // already mastered, so it does not ask
await once(false); assert.equal(await store(s => s.words.find(y => y.en === 'coffee').streak), 0); // a miss takes the crown off

// Arabic: nothing in English is left on screen, apart from your words, names you typed, and the app's name
await store(s => { s.words[1].tries = '00'; });
await tab(0); await tap('.lang [lang=ar]'); await say('ابدأ').waitFor();
const english = async where => {
  const left = await page.evaluate(() => {
    const w = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT), out = [];
    while (w.nextNode()) { const n = w.currentNode, el = n.parentElement; if (/[A-Za-z0-9]/.test(n.data) && !el.closest('[lang=en]:not(html)') && !el.closest('.ghost, #toast:not(.on)') && !/Café|kalaaMayn/.test(n.data)) out.push(n.data); }
    document.querySelectorAll('#app [aria-label],#app [placeholder]').forEach(e => { for (const a of ['aria-label', 'placeholder']) { const v = e.getAttribute(a); if (v && /[A-Za-z]/.test(v) && !e.closest('[lang=en]:not(html):not(input)') && !e.closest('.choose')) out.push(v); } });
    return out;
  });
  assert.deepEqual(left, [], where);
};
const see = async n => { await page.waitForTimeout(500); await english(n); await shot(n); };
await chip('الكل'); await see('20-ar-home');
await page.reload(); await say('ابدأ').waitFor(); // the choice is kept
await tab(1); await see('21-ar-words');
await chip('المميّزة'); await see('21b-ar-ready'); await chip('المتقنة'); await see('21c-ar-mastered');
await chip('مصري'); await see('22-ar-subset'); await say('اختيار الكلمات').tap(); await see('23-ar-choose'); await say('إلغاء').tap();
await say('+ جديدة').tap(); await see('24-ar-new'); await tap('.sheet .plain'); await page.waitForTimeout(400);
await chip('الكل'); await row('bridge').locator('.t').first().tap(); await see('25-ar-edit'); await say('حفظ').tap();
await tap('.inc-tab'); await see('26-ar-incomplete');
const p = await page.locator('.panel header').boundingBox(); assert.equal(Math.round(p.x), 0);
await page.mouse.move(300, 60); await page.mouse.down(); await page.mouse.move(120, 62, { steps: 5 }); await page.mouse.up(); await page.locator('.panel').waitFor({ state: 'detached' });
await page.locator('.links button').first().tap(); await see('27-ar-bulk'); await say('إلغاء').tap();
await page.locator('.links button').nth(1).tap(); await see('28-ar-backup'); await say('تم').tap();
await row('library').locator('.open').tap({ position: { x: 130, y: 24 } }); await see('29-ar-pop'); await page.touchscreen.tap(20, 40); await page.waitForTimeout(400);
await tab(0); await say('ابدأ').tap(); await tap('.stage'); await see('30-ar-card');
// In Arabic, a swipe to the left means "I know it", the side its button is on
const s = await page.locator('.stage').boundingBox(), firstId = await page.evaluate(() => document.querySelector('.stage .word[lang=en]').textContent);
await page.mouse.move(s.x + 300, s.y + 200); await page.mouse.down(); await page.mouse.move(s.x + 120, s.y + 200, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(300);
assert.equal((await page.evaluate(async en => (await import('./js/store.js')).state.words.find(w => w.en === en).tries, firstId)).at(-1), '1');
await tap('.leave');
await page.locator('.games button').first().tap(); await tap('.m.en'); await see('31-ar-match'); await tap('.leave');
await page.locator('.games button').nth(1).tap(); await see('32-ar-type'); await say('إظهار الإجابة').tap(); await see('33-ar-type-shown'); await tap('.leave');
await page.evaluate(async () => { const s = await import('./js/store.js'), x = s.state.words.find(y => y.en === 'coffee'); s.change({ put: [{ ...x, marked: true, streak: 4, days: 2, day: '2020-01-01' }] }); });
await chip('Café'); await say('ابدأ').tap(); await tap('.stage'); await say('أعرفها').tap(); await say('إبقاء النجمة').waitFor(); await see('33b-ar-mastered'); await say('إبقاء النجمة').tap(); await say('العودة إلى الرئيسية').tap();
await chip('Café'); await say('ابدأ').tap(); await tap('.stage'); await say('ما زلت أتعلمها').tap(); await say('انتهت الجولة').waitFor(); await see('34-ar-finished'); await say('العودة إلى الرئيسية').tap();
await tap('.lang [lang=en]'); await say('Start').waitFor(); await shot('40-back-to-english');

// Backup and restore keep subsets, tricky words and marks
await tab(1); await page.locator('.links button').nth(1).tap(); await page.evaluate(() => { navigator.canShare = undefined; });
const before = await store(s => JSON.stringify([s.settings.sets, s.words.map(w => [w.id, w.sets || [], w.tries || '', w.marked, w.streak || 0, w.days || 0])]));
const [dl] = await Promise.all([page.waitForEvent('download'), say('Save a backup').tap()]), file = await readFile(await dl.path());
await page.evaluate(() => { indexedDB.deleteDatabase('kalaami'); }); await page.reload(); await say('Add your first word').waitFor();
await tab(1); await page.locator('.links button').nth(1).tap(); await page.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: file }); await say('Restore my words').tap();
await chip('Café'); assert.equal(await store(s => JSON.stringify([s.settings.sets, s.words.map(w => [w.id, w.sets || [], w.tries || '', w.marked, w.streak || 0, w.days || 0])])), before);

assert.deepEqual(errors, []);
await browser.close();
server.close();
console.log('Subsets, tricky words and Arabic: all checks passed');
