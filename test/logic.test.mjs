import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as L from '../docs/js/logic.js';
import { AR } from '../docs/js/lang.js';

const w = (en, ar, x = {}) => ({ id: en + ar, en, ar, marked: false, ...x });
const cut = (t, q) => { const r = L.findIn(t, q); return r && t.slice(...r); };

test('search ignores vowel marks, hamza and capitals', () => {
  assert.equal(cut('كِتَابٌ', 'كتاب'), 'كِتَابٌ');
  assert.equal(cut('كتاب', 'كِتا'), 'كتا');
  assert.equal(cut('أحمر', 'احم'), 'أحم');
  assert.equal(cut('The Moon', 'moo'), 'Moo');
  assert.equal(L.findIn('moon', 'sun'), null);
  assert.equal(L.findIn('moon', '  '), null);
});

test('duplicates: same Arabic counts, same English alone does not', () => {
  const list = [w('house', 'بيت')];
  assert.ok(L.findDuplicate(list, 'House ', 'بَيت'));
  assert.ok(L.findDuplicate(list, 'home', 'بيت'));
  assert.equal(L.findDuplicate(list, 'house', 'منزل'), null);
  assert.ok(L.findDuplicate(list, 'house', ''));
});

test('answers: brackets optional, either side of a slash', () => {
  const has = (t, ...a) => a.forEach(x => assert.ok(L.answers(t).includes(x), `${t} -> ${x}: ${L.answers(t)}`));
  has('book(s)', 'book', 'books');
  has('كتاب/كتب', 'كتاب', 'كتب');
  has('سيارة/ات', 'سيارة', 'سيارات');
  assert.ok(!L.answers('سيارة/ات').includes('ات'));
  has('🇪🇬 عربية', 'عربية');
  has('run (in a race)', 'run');
  has('قمر ()', 'قمر');
  has('(only this)', 'only this');
  assert.ok(L.answers('🎉').length);
});

test('checking what was typed', () => {
  const r = (t, a, more) => L.checkAnswer(t, a, more).result;
  assert.equal(r('مدرسة', 'مَدْرَسَة'), 'correct');
  assert.equal(r('Go', 'to go'), 'correct');
  assert.equal(r("doesnt", 'doesn’t'), 'correct');
  assert.equal(r('مدرسه', 'مدرسة'), 'close');
  assert.equal(r('احمر', 'أحمر'), 'close');
  assert.equal(r('منزل', 'بيت'), 'miss');
  assert.equal(r('منزل', 'بيت', ['منزل']), 'correct');
  const miss = L.checkAnswer('مكتبح', 'مكتبة');
  assert.deepEqual([miss.result, miss.wrong], ['miss', [4]]);
  assert.deepEqual(L.checkAnswer('schol', 'school').missing.length, 1);
  assert.deepEqual(L.checkAnswer('مَكتبح', 'مكتبة').wrong, [5]);
});

test('a round takes the words practiced longest ago', () => {
  const list = Array.from({ length: 30 }, (_, i) => w('w' + i, 'ك' + i, { seen: i < 10 ? 100 : 0 }));
  const ids = L.pickRound(list, 20).map(x => x.en);
  assert.equal(new Set(ids).size, 20);
  assert.ok(ids.every(x => +x.slice(1) >= 10));
  assert.equal(L.pickRound(list.slice(0, 3), 24).length, 3);
});

test('no board has two cards that could both be right', () => {
  const list = [w('allowed', 'مسموح'), w('allowed', 'يجوز'), w('house', 'بيت'), w('home/house', 'منزل'), ...Array.from({ length: 20 }, (_, i) => w('n' + i, 'رقم' + i))];
  const boards = L.makeBoards(list);
  assert.equal(boards.flat().length, list.length);
  for (const b of boards) {
    assert.ok(b.length <= 6);
    b.forEach((x, i) => b.slice(i + 1).forEach(y => assert.ok(!L.clash(x, y))));
  }
});

test('backup round trip, and refusing other files', () => {
  const list = [w('sun', 'شمس', { marked: true, order: 2, seen: 5 }), w('moon', '', { order: 1 })];
  const b = L.readBackup(L.makeBackup(list, { 24: 90 }));
  assert.deepEqual(b.words, list.map(({ order, ...x }) => x));
  assert.deepEqual(b.best, { 24: 90 });
  const sets = [{ id: 'a', name: 'Egyptian', idea: 'Egyptian' }];
  const c = L.readBackup(L.makeBackup([w('sun', 'شمس', { sets: ['a', 'gone'], tries: '010' }), w('sea', 'بحر', { tries: 'x' })], {}, new Date(), sets));
  assert.deepEqual([c.sets, c.words[0].sets, c.words[0].tries, c.words[1].tries], [sets, ['a'], '010', undefined]);
  assert.deepEqual(L.joinSets([{ id: 'b', name: 'egyptian' }], [...sets, { id: 'z', name: 'Slang' }]), { sets: [{ id: 'b', name: 'egyptian' }, { id: 'z', name: 'Slang' }], to: { a: 'b', z: 'z' } });
  for (const bad of ['', '[]', 'null', '{"words":[]}', '{"app":"kalaaMi","format":2,"words":[]}']) assert.throws(() => L.readBackup(bad));
  assert.deepEqual(L.missingFrom([w('Sun', 'شَمس')], b.words).map(x => x.en), ['moon']);
});

test('text is escaped, and Arabic stays joined across a highlight', () => {
  assert.equal(L.wrapParts('<b>', () => false, 'x'), '&#60;b&#62;');
  assert.equal(L.wrapParts('بيت', i => i === 1, 'x'), 'ب\u200D<span class="x">\u200Dي\u200D</span>\u200Dت');
  assert.equal(L.wrapParts('دار', i => i === 1, 'x'), 'د<span class="x">ا</span>ر');
});

test('tricky: missed at least twice and half the time, and right answers bring a word back', () => {
  let x = w('sun', 'شمس');
  x = L.tried(x, false); assert.ok(!L.isTricky(x)); assert.ok(!x.marked);
  x = L.tried(x, false); assert.ok(L.isTricky(x)); assert.ok(x.marked);
  x = L.tried({ ...x, marked: false }, false); assert.ok(!x.marked); // a star tapped off stays off while the word is still tricky
  for (let i = 0; i < 3; i++) x = L.tried({ ...x, marked: true }, true);
  assert.ok(L.isTricky(x)); assert.equal(L.misses(x), 3);
  x = L.tried(x, true); assert.ok(!L.isTricky(x)); assert.ok(x.marked); assert.equal(x.tries.length, 6);
});

test('mastered: right 5 times in a row over 3 days, and one miss ends it', () => {
  let x = w('sun', 'شمس', { marked: true });
  for (let i = 0; i < 9; i++) x = L.tried(x, true, '2026-12-01');
  assert.ok(!L.isMastered(x)); // one long day is not enough
  x = L.tried(x, true, '2026-12-02'); assert.ok(!L.isMastered(x));
  x = L.tried(x, true, '2026-12-05'); assert.ok(L.isMastered(x)); assert.ok(L.isReady(x)); assert.ok(x.marked); // the star stays
  const kept = L.readBackup(L.makeBackup([x])).words[0]; assert.ok(L.isMastered(kept));
  assert.ok(!L.isMastered(L.readBackup(L.makeBackup([{ ...x, day: 'x' }])).words[0]));
  x = L.tried(x, false, '2026-12-06'); assert.ok(!L.isMastered(x)); assert.ok(!L.isReady(x)); assert.ok(x.marked);
  for (const d of [6, 7, 8]) x = L.tried(x, true, '2026-12-0' + d);
  assert.ok(!L.isMastered(x)); // 3 days, but only 3 in a row
  assert.equal(L.dayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('every text on screen has an Arabic version with the same blanks', () => {
  const dir = new URL('../docs/js/', import.meta.url), used = new Set();
  for (const f of readdirSync(dir)) {
    const code = readFileSync(new URL(f, dir), 'utf8');
    // Every quoted text inside a t(...) call, up to its variables. Joined texts like 'Add ' + name are listed below.
    for (const m of code.matchAll(/\bt\(([^{}`]*?)(?:, \{|\))/g)) for (const s of m[1].matchAll(/'([^']*)'|"([^"]*)"/g)) used.add(s[1] ?? s[2]);
  }
  const parts = /^(|en|ar|all|marked|tricky|mastered|Show the |Add |Go to |Type it in )$/;
  for (const p of ['Show the ', 'Add ', 'Go to ', 'Type it in ']) for (const l of ['English', 'Arabic']) used.add(p + l);
  const missing = [...used].filter(s => !parts.test(s) && !AR[s]);
  assert.deepEqual(missing, []);
  assert.ok(used.size > 100);
  const blanks = s => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [en, ar] of Object.entries(AR)) if (en !== 'Practice these {n}' ) assert.ok(!en.includes('Here ') ? blanks(en) === blanks(ar) : ar.includes('{got}'), en);
});

test('word patterns: every root can be played to the end, and progress survives', async () => {
  const T = await import('../docs/js/trees.js');
  const d = T.index(JSON.parse(readFileSync(new URL('../docs/data/roots.json', import.meta.url), 'utf8')));
  assert.equal(d.roots.length, 30); assert.equal(d.patterns.length, 30);
  const all = d.roots.flatMap(r => r.words), first = xs => new Set(xs).size === xs.length;
  assert.ok(first(all.map(w => w.id))); assert.ok(first(all.map(w => w.ar))); assert.ok(first([...d.byId.keys()]));
  for (const r of d.roots) {
    const got = {};
    let n = 0;
    for (let b; (b = T.nextBranch(r, got)); n++) for (const w of T.sitting(r, b, got)) {
      assert.ok(!w.rare || r.words.every(x => x.rare || got[x.id])); // rare words come last
      got[w.id] = 1;
    }
    assert.ok(T.isComplete(r, got) && n < 15);
    for (const w of r.words) {
      assert.equal(T.letters(w.ar, r.letters).filter(p => p.root).length, 3, w.ar);
      if (w.pattern) assert.equal(w.pattern.replace(/[فعل]/g, c => r.letters['فعل'.indexOf(c)]), w.ar);
      const three = T.choices(r, w, 3);
      assert.ok(three.length === 3 && three.includes(w) && first(three.map(x => x.en)), w.ar);
    }
  }
  for (const p of d.patterns) {
    for (const e of [...p.examples, ...(p.try ? [p.try] : [])]) assert.equal(p.ar.replace(/[فعل]/g, c => e.letters['فعل'.indexOf(c)]), e.ar);
    const x = T.tryOut(d, p); assert.ok(x.options.length === 3 && x.options.includes(x.word.ar));
    assert.equal(T.meanings(d, p).length, 3);
  }
  for (let i = 0; i < 40; i++) for (const g of T.guesses(d, {})) assert.notEqual(g.known.en, g.word.en);
  const day = 864e5;
  let p = T.reviewed(undefined, true, 0); assert.ok(!T.isFading(p, 3 * day)); assert.ok(T.isFading(p, 3 * day + 1));
  p = T.reviewed(p, true, 0); assert.ok(!T.isFading(p, 6 * day)); assert.deepEqual(T.reviewed(p, false, 5), [1, 5]);
  const mine = { words: { 'k-t-b.1': 5 }, patterns: { faa3il: [2, 50] } };
  assert.deepEqual(L.readBackup(L.makeBackup([], {}, new Date(), [], mine)).trees, mine);
  assert.deepEqual(L.readBackup(JSON.stringify({ app: 'kalaaMi', words: [] })).trees, { words: {}, patterns: {} }); // from before v1.4
  assert.deepEqual(T.readTrees({ words: { a: 'x', b: 1 }, patterns: { c: [9, 1], d: 4 } }), { words: { b: 1 }, patterns: {} });
  assert.deepEqual(T.joinTrees(mine, { words: { z: 1 }, patterns: { faa3il: [1, 10] } }), { words: { 'k-t-b.1': 5, z: 1 }, patterns: { faa3il: [2, 50] } });
});
