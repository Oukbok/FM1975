// Ironman im Browser (game/ironman.ts): Wahl im Schritt Epoche, Spielstand gleich nach dem Start,
// Menü ohne „Laden“, „Speichern“ ohne Fenster, Verlassen speichert, Etikett in „Spiel laden“.
//   npm run test:ironmanui   (baut vorher)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { if (!res.headersSent) res.writeHead(404).end(); } }).listen(0);
let errors = 0;
const fail = (m) => { console.error('FEHLER', m); errors++; };
const ok = (c, m) => (c ? console.log('OK  ', m) : fail(m));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => fail(`JS ${e.message}`));
page.on('dialog', (d) => d.accept());
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const metas = () => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('fm1975-saves'); r.onsuccess = () => { const q = r.result.transaction('meta').objectStore('meta').getAll(); q.onsuccess = () => res(q.result); }; r.onerror = () => res([]); }));

await startNewGame(page, { ironman: true });
await page.waitForTimeout(1500);
let m = (await metas()).filter((x) => x.ironman);
ok(m.length === 1 && m[0].slot.startsWith('iron-'), `Ironman-Stand gleich nach dem Start (${m.map((x) => x.slot)})`);
const saved0 = m[0]?.savedAt;

await page.click('.hd-gear');
ok(await page.locator('.menu-dd-item:has-text("Laden")').count() === 0, 'Menü ohne „Laden“');
await page.click('.menu-dd-item:has-text("Speichern")');
await page.waitForTimeout(800);
ok(await page.locator('.svb').count() === 0, '„Speichern“ öffnet kein Fenster');
m = (await metas()).filter((x) => x.ironman);
ok(m.length === 1 && m[0].savedAt !== saved0, 'Speichern schreibt an denselben Platz');

// Über das Menü verlassen (speichert vorher).
await page.click('.hd-gear');
await page.click('.menu-dd-item:has-text("Hauptmenü")');
await page.waitForSelector('text=Spiel laden', { timeout: 10000 });
m = (await metas()).filter((x) => x.ironman);
ok(m.length === 1, `Nach dem Verlassen weiter genau ein Ironman-Stand (${m[0]?.gameDate})`);

await page.click('text=Spiel laden');
ok(await page.locator('.svb-row .svb-tag:has-text("Ironman")').count() === 1, 'Etikett „Ironman“ in Spiel laden');
await page.click('.svb-row:has(.svb-tag:has-text("Ironman")) button:has-text("Laden")');
await page.waitForSelector('.hd-gear', { timeout: 20000 });
await page.waitForTimeout(800);
m = (await metas()).filter((x) => x.ironman);
ok(m.length === 1, 'Nach dem Laden kein zweiter Stand');

await browser.close(); server.close();
if (errors) { console.error(`${errors} Fehler`); process.exit(1); }
console.log('Ironman-Oberfläche: alles in Ordnung');
