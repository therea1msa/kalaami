import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../docs/js/logic.js';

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
  for (const bad of ['', '[]', 'null', '{"words":[]}', '{"app":"kalaaMi","format":2,"words":[]}']) assert.throws(() => L.readBackup(bad));
  assert.deepEqual(L.missingFrom([w('Sun', 'شَمس')], b.words).map(x => x.en), ['moon']);
});

test('text is escaped, and Arabic stays joined across a highlight', () => {
  assert.equal(L.wrapParts('<b>', () => false, 'x'), '&#60;b&#62;');
  assert.equal(L.wrapParts('بيت', i => i === 1, 'x'), 'ب\u200D<span class="x">\u200Dي\u200D</span>\u200Dت');
  assert.equal(L.wrapParts('دار', i => i === 1, 'x'), 'د<span class="x">ا</span>ر');
});
