// Lists every app file in docs/sw.js with a fingerprint of its contents, and a version made from all of them.
// docs/online/ is left out: those words are fetched when needed, so they never need a new version of the app.
// Run "npm run stamp" after changing anything in docs/. "--check" only reports.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

const root = fileURLToPath(new URL('../docs/', import.meta.url)), sw = join(root, 'sw.js');
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
  .map(f => relative(root, join(f.parentPath, f.name)))
  .filter(f => f !== 'sw.js' && !f.startsWith('.') && !f.startsWith('online/') && !f.endsWith('.txt')).sort();
const old = readFileSync(sw, 'utf8');
const listed = old.replace(/^const VERSION = .*$/m, "const VERSION = '';").replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(Object.fromEntries(files.map(f => [f, createHash('sha256').update(readFileSync(join(root, f))).digest('hex').slice(0, 16)])))};`);
const hash = createHash('sha256').update(listed);
for (const f of files) hash.update(readFileSync(join(root, f)));
const text = listed.replace("const VERSION = '';", `const VERSION = '${hash.digest('hex').slice(0, 12)}';`);
if (!process.argv.includes('--check')) writeFileSync(sw, text);
else if (text !== old) { console.error('docs/ changed. Run: npm run stamp'); process.exit(1); }
