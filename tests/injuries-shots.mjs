// Screenshots Verletzungen & Medizin: Arztmeldung mit Entscheidung im Newscenter,
// „Früher zurückholen“, Spielerprofil › Details.
//   npm run build && node scripts/run-ts.mjs tests/injuries-prep.ts public/saves/test-25-jahre.txt <stand.txt>
//   SAVE=<stand.txt> node tests/injuries-shots.mjs [ordner]   (Stand wird als Vorlage „Test 25 Jahre“ untergeschoben)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/injuries';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);

const raw = await readFile(process.env.SAVE, 'utf8');
const browser = await chromium.launch();
const errors = [];
for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${w}: JS-Fehler: ${e.message}`));
  // Großer Stand passt nicht in localStorage: als Test-Vorlage „Test 25 Jahre“ ausliefern.
  await page.route(/saves\/test-25-jahre\.txt/, (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: raw }));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.click('text=Spiel laden');
  await page.locator('.svb-row:has-text("Test 25 Jahre") button:has-text("Laden")').first().click();
  await page.waitForTimeout(6000);
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
  await page.waitForTimeout(600);
  const shot = async (n) => { await page.waitForTimeout(300); await page.screenshot({ path: `${outDir}/${n}_${w}.png` }); };
  const step = async (n, fn) => { try { await fn(); } catch (e) { errors.push(`${w} ${n}: ${e.message.split('\n')[0]}`); } };
  await step('behandlung', async () => {
    await page.locator('.dz-msg:has-text("Mittelfuß")').first().click();
    await shot('1-behandlung');
  });
  await step('frueh', async () => {
    await page.locator('.dz-msg:has-text("drängt")').first().click();
    await shot('2-frueh');
  });
  await step('profil', async () => {
    await page.locator('.dz-msg:has-text("Mittelfuß")').first().click();
    await page.locator('.dz-read button:has-text("Spielerprofil")').first().click({ timeout: 4000 });
    await page.waitForTimeout(600);
    await page.locator('.modal button:has-text("Details"), [role=dialog] button:has-text("Details")').first().click({ timeout: 4000 });
    await shot('3-profil');
  });
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
