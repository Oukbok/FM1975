// Screenshots Trainerteam › Aufgaben (Aufgaben an Mitarbeiter übertragen, game/delegation.ts).
//   npm run build && node tests/delegation-shots.mjs [ordner]   (SAVE=…, VIEW=1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/delegation';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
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
await page.locator('.hd-nav-item:has-text("Training")').first().click();
await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Trainerteam")').first().click();
await page.waitForTimeout(600);
await page.locator('.sf-headr button:has-text("Aufgaben")').click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/1-aufgaben-selbst.png` });
const box = page.locator('.sf-left');
const h0 = (await box.boundingBox())?.height;
for (const t of ['friendlies', 'contracts', 'youth', 'press']) {
  const b = page.locator(`.sf-duty[data-task="${t}"] button:has-text("Übertragen")`);
  if (await b.isEnabled()) await b.click(); else console.log(`${t}: niemand im Stab`);
  await page.waitForTimeout(150);
}
await page.screenshot({ path: `${outDir}/2-aufgaben-uebertragen.png` });
const h1 = (await box.boundingBox())?.height;
if (h0 !== h1) errors.push(`Box ändert die Höhe: ${h0} → ${h1}`);
const on = await page.locator('.sf-duty.on').count();
console.log(`übertragen: ${on} von 4`);
await page.locator('.sf-duty-list').evaluate((el) => { el.scrollTop = el.scrollHeight; });
await page.waitForTimeout(150);
await page.screenshot({ path: `${outDir}/3-aufgaben-unten.png` });
console.log(errors.length ? errors.join('\n') : 'keine Fehler');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
