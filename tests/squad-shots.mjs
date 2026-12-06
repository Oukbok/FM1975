// Screenshots Kader › Kader (Kadertabelle zur Planung, Wunsch Pascal 12/2026).
//   npm run build && node tests/squad-shots.mjs [ordner]   (SAVE=…, VIEW=1920x1080, NAME=kader)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/squad';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: Number(process.env.DPR || 1) });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
await page.locator('.hd-nav-item:has-text("Kader")').first().click();
await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Kader")').first().click().catch(() => {});
await page.waitForTimeout(800);
const name = process.env.NAME || 'kader';
await page.screenshot({ path: `${outDir}/${name}_${vw}.png` });
// Abgeschnittene Zellen melden (Inhalt breiter als die Zelle)
const clipped = await page.evaluate(() => [...document.querySelectorAll('.sq-pl table.pl-table td, .sq-pl table.pl-table th')]
  .filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => `${el.className}: ${el.textContent.slice(0, 40)}`).slice(0, 15));
console.log(`${vw}x${vh}: abgeschnitten ${clipped.length}`, clipped);
if (errors.length) { console.log(errors.join('\n')); process.exitCode = 1; }
await browser.close(); server.close();
