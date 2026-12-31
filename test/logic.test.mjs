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
    if (f !== 'lang.js') for (const m of code.matchAll(/'([^'\n]*\{[a-z]\w*\}[^'\n]*)'/g)) if (!/[<$;]|^\{\w+\}$/.test(m[1])) used.add(m[1]);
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
  assert.equal(d.roots.length, 49); assert.equal(d.patterns.length, 30);
  const all = d.roots.flatMap(r => r.words), first = xs => new Set(xs).size === xs.length, plain = s => s.replace(/[\u064B-\u0652ـ]/g, '');
  assert.ok(first(all.map(w => w.id))); assert.ok(first(all.map(w => w.ar))); assert.ok(first(d.roots.map(r => r.id))); assert.ok(first([...d.byId.keys()]));
  for (const r of d.roots) {
    const got = {}, seen = { solve: 0, build: 0, pick: 0, choose: 0 };
    let n = 0;
    while (!T.isComplete(r, got)) {
      const list = T.oneRoot(d, r, { words: got });
      assert.equal(list.length, Math.min(5, r.words.length)); assert.ok(first(list.map(x => x.w.id))); assert.ok(list.some(x => !got[x.w.id])); assert.ok(n++ < 12);
      for (const x of list) { if (x.w.rare && !got[x.w.id]) assert.ok(T.isLearned(r, got)); seen[x.kind]++; } // rare words come last
      for (const x of list) got[x.w.id] = 1;
    }
    assert.ok(seen.solve + seen.build, r.id); assert.equal(seen.pick, 0);
    for (const w of r.words) {
      assert.equal(T.letters(w.ar, r.letters).filter(p => p.root).length, 3, w.ar);
      if (w.pattern) assert.equal(w.pattern.replace(/[فعل]/g, c => r.letters['فعل'.indexOf(c)]), w.ar);
      assert.equal(plain(T.joined(w.ar, r.letters).map(p => p.text).join('')), plain(w.ar));
      const three = T.choices(r, w, 3);
      assert.ok(three.length === 3 && three.includes(w) && first(three.map(x => x.en)), w.ar);
      if (T.canBuild(r, w)) {
        const list = T.added(w.ar, r.letters), pieces = T.tray(r, w);
        assert.equal(T.madeWith(r, list), w); assert.ok(pieces.length === 4 && list.every(x => pieces.includes(x[1])), w.ar);
      }
      if (T.canSolve(d, r, w)) {
        const p = T.patternOf(d, w), o = T.clueChoices(d, p), pair = T.alikeIn(d, r, w);
        assert.ok(o.length === 3 && o.includes(p) && first(o.map(x => T.shortOf(x)[0])), w.ar); assert.ok(first([w.en, ...pair.map(x => x.en)]));
        const roots = T.rootChoices(d, r, w); assert.ok(roots.length === 3 && roots.some(x => x.root === r) && first(roots.map(x => x.root.id)));
      }
    }
  }
  // Mixed roots: only from learned roots, all different while there are enough
  const some = Object.fromEntries(d.roots.slice(0, 6).flatMap(r => r.words.filter(w => !w.rare)).map(w => [w.id, 1]));
  for (let i = 0; i < 30; i++) {
    const list = T.mixedRoots(d, { words: { ...some, [d.roots[9].words[0].id]: 1 } });
    assert.equal(list.length, 5); assert.ok(first(list.map(x => x.root.id)) && first(list.map(x => x.w.pattern))); assert.ok(list.every(x => d.roots.indexOf(x.root) < 6));
  }
  // A missed word comes back on the third day, first in the round
  const at = new Date(2026, 11, 31, 22).getTime(), id = d.roots[3].words[4].id, miss = { [id]: at };
  assert.equal(T.dueWords(d, miss, new Date(2027, 0, 2, 23).getTime()).length, 0); assert.equal(T.dueWords(d, miss, new Date(2027, 0, 3, 0, 1).getTime())[0].w.id, id);
  assert.equal(T.oneRoot(d, d.roots[0], { words: {}, misses: miss }, new Date(2027, 0, 5).getTime())[0].w.id, id);
  assert.ok(!T.oneRoot(d, d.roots[3], { words: {}, misses: miss }, at).some(x => x.w.id === id));
  // Words already on the list: the same letters are not enough, the meaning has to fit too
  assert.deepEqual(T.ownWords(d, [{ en: 'to write', ar: 'كتب' }, { en: 'an office, desk', ar: 'مكتب/مكاتب' }, { en: 'zebra', ar: 'كتاب' }, { en: 'library', ar: '' }]).map(w => w.ar), ['كَتَبَ', 'مَكْتَب']);
  for (const p of d.patterns) {
    for (const e of [...p.examples, ...(p.try ? [p.try] : [])]) assert.equal(p.ar.replace(/[فعل]/g, c => e.letters['فعل'.indexOf(c)]), e.ar);
    const x = T.tryOut(d, p); assert.ok(x.options.length === 3 && x.options.includes(x.word.ar));
    assert.equal(T.meanings(d, p).length, 3);
  }
  const day = 864e5;
  let p = T.reviewed(undefined, true, 0); assert.ok(!T.isFading(p, 3 * day)); assert.ok(T.isFading(p, 3 * day + 1));
  p = T.reviewed(p, true, 0); assert.ok(!T.isFading(p, 6 * day)); assert.deepEqual(T.reviewed(p, false, 5), [1, 5]);
  const mine = { words: { 'k-t-b.1': 5 }, misses: { 'k-t-b.2': 7 }, patterns: { faa3il: [2, 50] } };
  assert.deepEqual(L.readBackup(L.makeBackup([], {}, new Date(), [], mine)).trees, mine);
  assert.deepEqual(L.readBackup(JSON.stringify({ app: 'kalaaMi', words: [] })).trees, T.NOTHING); // from before v1.4
  assert.deepEqual(T.readTrees({ words: { a: 'x', b: 1 }, patterns: { c: [9, 1], d: 4 } }), { words: { b: 1 }, misses: {}, patterns: {} });
  assert.deepEqual(T.joinTrees(mine, { words: { z: 1 }, misses: {}, patterns: { faa3il: [1, 10] } }), { words: { 'k-t-b.1': 5, z: 1 }, misses: { 'k-t-b.2': 7 }, patterns: { faa3il: [2, 50] } });
});

test('calligraphy: one piece a day, 7 a week, and none comes back before the rest', async () => {
  const { week } = await import('../docs/js/rotation.js'), C = await import('../docs/js/letters.js'), read = f => JSON.parse(readFileSync(new URL('../docs/online/calligraphy/' + f, import.meta.url), 'utf8'));
  const { runs, pieces } = read('index.json'), day = n => new Date(2026, 11, 27 + n, 23, 59);
  for (const r of runs) assert.equal(new Date(r.from + 'T12:00').getDay(), 0);
  const order = Array.from({ length: 42 }, (_, n) => { const w = week(runs, day(n)); assert.equal(w.ids.length, 7); assert.equal(w.today, n % 7); return w.ids[w.today]; });
  assert.equal(new Set(order.slice(0, 21)).size, 21); assert.deepEqual(order.slice(21), order.slice(0, 21));
  assert.deepEqual(week(runs, day(0), 1).ids, week(runs, day(7)).ids);
  assert.equal(week(runs, new Date(2026, 5, 1)).ids.length, 7); // a phone with the wrong date
  const more = [...runs, { from: '2027-01-10', ids: ['x', ...order.slice(0, 13)] }];
  assert.equal(week(more, day(13)).ids[6], order[13]); assert.equal(week(more, day(14)).ids[0], 'x');
  for (let w = 0; w < 3; w++) { const k = week(runs, day(w * 7)).ids.map(id => pieces.find(p => p.id === id).kind); assert.ok(k.includes('quran') && k.includes('daily')); }
  for (const { id, letters, v } of pieces) {
    const p = read(id + '.json'); assert.equal(p.v, v); assert.equal(p.letters.length, letters); assert.match(p.url, /^https:\/\/freesvg\.org\//);
    assert.equal(p.kind === 'quran', !!p.verse);
    const plain = p.text.replace(/[\u064b-\u0652\u0670\u06d6-\u06ed]/g, '').replace(/ +/g, ' ').split(' '), words = [];
    p.letters.forEach(l => { words[l.w] = (words[l.w] || '') + l.c; assert.ok(l.p.length && l.p.every(([n]) => p.paths[n][2] === 1)); });
    assert.deepEqual(words, plain, id);
    for (const { c } of p.letters) { const o = C.letterChoices(c); assert.ok(o.length === 4 && new Set(o).size === 4 && o.includes(c), c); for (const s of ['اأإ', 'يى', 'هة']) assert.ok(o.filter(x => s.includes(x)).length < 2, c + o); }
  }
  assert.ok(!C.isFind(0, 4) && !C.isFind(2, 4) && C.isFind(3, 4));
  assert.deepEqual(L.readBackup(L.makeBackup([], {}, new Date(), [], undefined, {}, { 'ya-rabb': 5 })).pieces, { 'ya-rabb': 5 });
  assert.deepEqual(L.readBackup(JSON.stringify({ app: 'kalaaMi', words: [], pieces: { 'a b': 1, x: 'y' } })).pieces, {});
});
