// Screenshots Jugend › Jugendcamps › „Talente in den Camps“ (Tabelle wie Transfermarkt, Auswahl,
// Profil per Doppelklick, Rechtsklick-Menü). Braucht einen Stand mit Camp-Talenten:
//   npm run build && node tests/campkids-shots.mjs [ordner]   (VIEW=1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/campkids';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.click('text=Spiel laden');
// Test-Vorlage (Standard „Test 2020“, VORLAGE=1980|1990|2000|2010|2020|2030): Stand mit Camp-Talenten
await page.click(`.svb-row:has(.svb-name:has-text("${process.env.VORLAGE || '2020'}")) button:has-text("Laden")`);
await page.waitForTimeout(8000);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
for (let i = 0; i < 6 && await page.locator('.modal-overlay, .pm-root').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
await page.locator('.hd-nav-item:has-text("Jugend")').first().click();
await page.waitForTimeout(300);
await page.locator('.tn-sub-item:has-text("Jugendcamps")').first().click();
await page.waitForTimeout(800);
const shot = (n) => page.screenshot({ path: `${outDir}/${VW}_${n}.png` });
await shot('1-tabelle');
const rows = page.locator('.ycx-talents tbody tr');
console.log('Zeilen:', await rows.count());
await rows.nth(2).click(); await page.waitForTimeout(200);
await rows.nth(4).click({ modifiers: ['Control'] }); await rows.nth(5).click({ modifiers: ['Control'] });
await page.waitForTimeout(200); await shot('2-auswahl');
await rows.nth(1).click({ button: 'right' }); await page.waitForTimeout(300); await shot('3-menue');
await page.keyboard.press('Escape'); await page.locator('.pcm-layer').click({ position: { x: 3, y: 3 } }).catch(() => {});
await rows.nth(1).dblclick(); await page.waitForTimeout(800); await shot('4-profil');
const tabs = page.locator('.modal-overlay button:has-text("Details")');
if (await tabs.count()) { await tabs.first().click(); await page.waitForTimeout(400); await shot('5-profil-details'); }
console.log(errors.length ? errors.join('\n') : 'keine JS-Fehler');
await browser.close(); server.close();
