// Screenshots des Lade-/Speicherfensters (Startbildschirm › Spiel laden, im Spiel › Laden/Speichern)
// und Prüfung, dass veraltete Test-Vorlagen beim Start entfernt werden.
//   npm run build && node tests/load-dialog-shots.mjs [ordner]   (SAVE=… eigener Stand, VIEW=1600x900)
// Legt einen eigenen Stand und eine alte Vorlage „Test 20 Jahre“ (vom 1.12.2026) an – wie bei Pascal.
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const out = process.argv[2] || 'test-output/load-dialog';
await mkdir(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { if (!res.headersSent) res.writeHead(404).end(); } }).listen(0);
const fail = (m) => { console.error('FEHLER', m); process.exitCode = 1; };
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
const [w, h] = (process.env.VIEW || '1600x900').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h } });
page.on('pageerror', (e) => fail(`JS ${e.message}`));
const url = `http://127.0.0.1:${server.address().port}/`;
await page.goto(url);
// Eigener Stand „sim“ + alte Vorlage „vorlage-test-20-jahre“ (gibt es nicht mehr in public/saves/index.json).
await page.evaluate((r) => {
  localStorage.setItem('fm1980_save_sim', r);
  const old = JSON.stringify({ meta: { slot: 'vorlage-test-20-jahre', name: 'Test 20 Jahre', managerName: 'Sim', clubName: 'Frankfurt Rot', clubId: 'fra', season: '1995/96', gameDate: '1995-12-10', savedAt: '2026-12-01T21:43:34.522Z', version: 11 }, game: {} });
  localStorage.setItem('fm1980_save_vorlage-test-20-jahre', old);
  localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim', 'vorlage-test-20-jahre']));
}, raw);
await page.reload();
await page.waitForTimeout(4000);
const slots = () => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('fm1975-saves'); r.onsuccess = () => { const q = r.result.transaction('meta').objectStore('meta').getAll(); q.onsuccess = () => res(q.result.map((m) => m.slot)); }; }));
let s = await slots();
for (let i = 0; i < 20 && s.includes('vorlage-test-20-jahre'); i++) { await page.waitForTimeout(500); s = await slots(); }
if (s.includes('vorlage-test-20-jahre')) fail(`alte Vorlage nicht entfernt: ${s}`); else console.log(`OK   alte Vorlage entfernt (${s.join(', ')})`);

await page.click('text=Spiel laden');
await page.waitForTimeout(1200);
await page.screenshot({ path: join(out, '1-start-laden.png') });
console.log('Bild 1-start-laden.png');
await page.locator('.svb-row:has-text("Frankfurt") button:has-text("Laden")').first().click();
await page.waitForTimeout(2000);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
for (const [mode, label] of [['laden', 'Laden'], ['speichern', 'Speichern']]) {
  await page.locator('.hd-gear').first().click().catch(() => {});
  await page.waitForTimeout(250);
  await page.locator('.menu-dd-item', { hasText: label }).first().click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, `${mode === 'laden' ? 2 : 3}-spiel-${mode}.png`) });
  console.log(`Bild ${mode === 'laden' ? 2 : 3}-spiel-${mode}.png`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  if (await page.locator('.svb').count()) await page.locator('.svb-close').first().click();
  await page.waitForTimeout(200);
}
await browser.close(); server.close();
if (!process.exitCode) console.log('Lade-Fenster: fertig.');
