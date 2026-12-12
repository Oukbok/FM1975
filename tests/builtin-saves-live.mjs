// Test-Vorlagen wie in der Live-Fassung (Cloudflare): Die ganzen Dateien saves/*.txt fehlen dort
// (public/.assetsignore, 25-MiB-Grenze je Datei). Das Spiel lädt zuerst die gzip-Fassung (saves/<name>.json.gz,
// Leistung 12/2026) und sonst die Stücke aus saves/parts/ – beides wird geprüft.
// Fehler 12/2026: „Spiel laden“ zeigte online gar keine Test-Vorlagen, nachdem saves/ ganz ausgeschlossen war.
//   npm run build && node tests/builtin-saves-live.mjs
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { gunzipSync } from 'node:zlib';
import lz from 'lz-string';

const fail = (m) => { console.error('FEHLER', m); process.exitCode = 1; };
const ok = (m) => console.log('OK  ', m);

// 1) Was Cloudflare hochlädt: jede Datei außer den ignorierten bleibt unter 25 MiB.
const ignore = (await readFile('public/.assetsignore', 'utf8')).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
if (!ignore.includes('saves/*.txt') || ignore.includes('saves/')) fail(`.assetsignore soll genau saves/*.txt ausschließen: ${ignore.join(', ')}`);
const ignored = (rel) => /^saves\/[^/]+\.txt$/.test(rel);
const LIMIT = 25 * 1024 * 1024;
async function walk(dir, rel = '') {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) await walk(join(dir, e.name), r);
    else if (!ignored(r) && (await stat(join(dir, e.name))).size > LIMIT) fail(`${r} ist größer als 25 MiB`);
  }
}
await walk('dist');
const index = JSON.parse(await readFile('dist/saves/index.json', 'utf8'));
if (index.length !== 6) fail(`index.json: ${index.length} Vorlagen statt 6`);
for (const b of index) {
  if (!b.parts?.length) { fail(`${b.file}: keine Stücke`); continue; }
  const whole = await readFile(join('dist/saves', b.file), 'utf8');
  const joined = (await Promise.all(b.parts.map((p) => readFile(join('dist/saves', p), 'utf8')))).join('');
  if (joined !== whole) fail(`${b.file}: Stücke ergeben nicht die ganze Datei`);
  if (!b.gz) { fail(`${b.file}: keine gzip-Fassung`); continue; }
  const json = gunzipSync(await readFile(join('dist/saves', b.gz))).toString('utf8');
  if (json !== (whole.startsWith('LZ1:') ? lz.decompressFromUTF16(whole.slice(4)) : whole)) fail(`${b.file}: gzip-Fassung weicht ab`);
}
const TPL = process.env.TPL || "1990"; // TPL=2030 lädt die größte Vorlage
const tpl = index.find((b) => b.file === `test-${TPL}.txt`) ?? index[0];
ok(`Upload-Größen und Stücke (${index.map((b) => `${b.file}: ${b.parts?.length}`).join(', ')})`);

// 2) Live-Server nachgestellt: saves/*.txt → 404.
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const requested = [];
let noGz = false; // zweiter Durchgang: gzip-Fassung fehlt → Stücke
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  if (p.startsWith('/saves/')) requested.push(p);
  if (ignored(p.slice(1)) || (noGz && p.endsWith('.json.gz'))) { res.writeHead(404).end(); return; }
  try { res.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); }
  catch { if (!res.headersSent) res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
for (const pass of ['gzip', 'Stücke']) {
  noGz = pass !== 'gzip';
  requested.length = 0;
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fail(`JS ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.click('text=Spiel laden');
  const rows = page.locator('.svb-row:has-text("Test ")');
  try { await rows.nth(5).waitFor({ timeout: 10000 }); ok(`${pass}: Spiel laden zeigt ${await rows.count()} Test-Vorlagen`); }
  catch { fail(`${pass}: Spiel laden zeigt keine 6 Test-Vorlagen: ${(await page.locator('.svb').innerText()).replace(/\s+/g, ' ')}`); }
  await page.locator(`.svb-row:has-text("Test ${TPL}") button:has-text("Laden")`).first().click();
  try {
    await page.locator('.svb').waitFor({ state: 'detached', timeout: 60000 });
    await page.waitForSelector('.hd-bar', { state: 'visible', timeout: 60000 });
    ok(`${pass}: Vorlage „Test ${TPL}“ geladen`);
  } catch { fail(`${pass}: Laden hängt/fehlgeschlagen: ${(await page.locator('.svb-err').allInnerTexts()).join(' ')}`); }
  const parts = requested.filter((p) => p.startsWith(`/saves/parts/test-${TPL}.`));
  const gz = requested.filter((p) => p === `/saves/${tpl.gz}`);
  if (pass === 'gzip') {
    if (!gz.length || parts.length) fail(`gzip: geladen ${requested.join(', ')}`); else ok('gzip: aus der gzip-Fassung geladen, keine Stücke');
  } else if (parts.length !== tpl.parts.length) fail(`Stücke geladen: ${parts.join(', ') || 'keine'}`); else ok(`aus ${parts.length} Stücken geladen`);
  await ctx.close();
}
await browser.close(); server.close();
if (!process.exitCode) console.log('Vorlagen-Test (live) bestanden.');
