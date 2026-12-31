// Writes the Level up words that go online: only the ones a speaker has checked, and only sets with enough to play.
// "--check" only reports. "--all --out <folder>" writes every word, for the tests.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canPlay, goals } from '../../docs/js/levels.js';

const args = process.argv.slice(2), out = args.includes('--out') ? args[args.indexOf('--out') + 1] : fileURLToPath(new URL('../../docs/online/level/', import.meta.url));
const { sets } = JSON.parse(readFileSync(new URL('meanings.json', import.meta.url), 'utf8'));
const ready = sets.map(s => ({ id: s.id, en: s.en, ar: s.ar, words: s.words.filter(w => w.ok || args.includes('--all')).map(({ place, ar, also }) => ({ place, ar, also })) }))
  .filter(s => s.words.filter(w => !['standard', 'news', 'official'].includes(w.place)).length >= 2 && canPlay(s));
const files = { 'index.json': { sets: ready.map(s => ({ id: s.id, en: s.en, ar: s.ar, goals: goals(s) })) }, ...Object.fromEntries(ready.map(s => [s.id + '.json', s])) };
const old = existsSync(out) ? readdirSync(out) : [], text = f => JSON.stringify(files[f]) + '\n';
if (args.includes('--check')) {
  if (old.length !== Object.keys(files).length || Object.keys(files).some(f => !old.includes(f) || readFileSync(join(out, f), 'utf8') !== text(f))) { console.error('Level up words changed. Run: npm run level'); process.exit(1); }
} else {
  mkdirSync(out, { recursive: true });
  old.filter(f => !files[f]).forEach(f => unlinkSync(join(out, f)));
  Object.keys(files).forEach(f => writeFileSync(join(out, f), text(f)));
  console.log(`${ready.length} of ${sets.length} sets, ${ready.reduce((n, s) => n + s.words.length, 0)} words`);
}
