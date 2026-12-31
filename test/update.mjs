// Checks that a new version reaches an installed app by itself, and never interrupts anything. Run: node test/update.mjs
import { createServer } from 'node:http';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const dir = mkdtempSync(join(tmpdir(), 'kalaami-')), repo = fileURLToPath(new URL('..', import.meta.url));
const start = process.argv[2]; // a folder with an older version to start from
const make = (name, version) => {
  const root = join(dir, name);
  for (const d of ['docs', 'tools']) cpSync(join(repo, d), join(root, d), { recursive: true });
  writeFileSync(join(root, 'docs/js/version.js'), `export const VERSION = '${version}';\n`);
  execFileSync('node', [join(root, 'tools/stamp.mjs')]);
  return join(root, 'docs');
};
const versions = { a: start ? join(start, 'docs') : make('a', 'A'), b: make('b', 'B'), c: make('c', 'C') };
let live = 'a', stale = '';
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', ttf: 'font/ttf', png: 'image/png', webmanifest: 'application/json' };
const server = createServer((q, r) => {
  const f = new URL(q.url, 'http://x').pathname.replace('/kalaami/', '') || 'index.html';
  const root = versions[stale && f === stale ? 'c' : live];
  let body;
  try { body = readFileSync(join(root, f)); } catch { return r.writeHead(404).end(); }
  r.writeHead(200, { 'content-type': types[f.split('.').pop()] }).end(body);
}).listen(0);
const url = `http://localhost:${server.address().port}/kalaami/`;
const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 440, height: 894 } });
let page;
const open = async () => { await page?.close(); page = await ctx.newPage(); page.setDefaultTimeout(8000); await page.goto(url); await page.locator('.about').waitFor(); };
const shown = () => page.locator('.about div').first().innerText();
const version = v => page.getByText('v' + v, { exact: true }).waitFor();
const settle = () => page.waitForTimeout(start ? 5000 : 900); // a browser's own check can take a few seconds
// Coming back from the background, with the once-a-minute limit out of the way.
const comeBack = () => page.evaluate(() => { const now = Date.now; Date.now = () => now() + 120000; document.dispatchEvent(new Event('visibilitychange')); Date.now = now; });

await open(); await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await settle();
if (start) { // how an older version picks up a new one
  live = 'b';
  const seen = [await shown()];
  await comeBack(); await settle(); seen.push('coming back: ' + await shown());
  for (let i = 1; i < 4; i++) { await open(); const at = await shown(); await settle(); seen.push(`reopen ${i}: ${at}, then ${await shown()}`); }
  console.log(seen.join('\n'));
} else {
  assert.equal(await shown(), 'vA');
  live = 'b'; await comeBack(); await version('B'); console.log('ok: updates by itself when the app comes back');
  live = 'c'; await open(); await version('C'); console.log('ok: updates by itself on one reopen');

  await page.getByText('Add your first word').click(); await page.keyboard.type('sky');
  live = 'b'; await comeBack(); await settle();
  assert.equal(await page.locator('.add input').first().inputValue(), 'sky');
  await page.keyboard.press('Enter'); await page.keyboard.type('سماء'); await page.keyboard.press('Enter'); await settle();
  assert.equal(await page.locator('.words-list .row').count(), 1); console.log('ok: waits while a word is being typed');
  await page.evaluate(() => document.activeElement.blur()); await settle();
  await page.locator('#tabs button').first().click(); await version('B');
  await page.getByText('1 word', { exact: false }).first().waitFor(); console.log('ok: switches on Home, and the word is kept');

  await page.getByText('Start', { exact: true }).click(); live = 'c'; await comeBack(); await settle();
  assert.equal(await page.locator('.r-top h2').innerText(), '1 of 1'); console.log('ok: waits during a round');
  await page.locator('[data-do=leave]').click(); await version('C'); console.log('ok: switches after the round');

  // The web host sends one old file with an otherwise new release.
  const art = join(versions.b, 'js/art.js');
  writeFileSync(art, readFileSync(art, 'utf8') + '\n// changed\n');
  execFileSync('node', [join(versions.b, '../tools/stamp.mjs')]);
  live = 'b'; stale = 'js/art.js';
  await comeBack(); await settle(); assert.equal(await shown(), 'vC'); console.log('ok: refuses a half-released version');
  stale = ''; await comeBack(); await version('B'); console.log('ok: takes it once it is complete');
  await ctx.setOffline(true); await open(); assert.equal(await shown(), 'vB'); await settle();
  await page.getByText('1 word', { exact: false }).first().waitFor(); console.log('ok: still opens with no internet');
}
await browser.close(); server.close();
