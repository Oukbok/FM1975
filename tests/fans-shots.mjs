// Screenshots Verein › Fans (Überblick, Rivalitäten, Fanszene) bei 1920×1080 und 1366×768.
//   npm run build && node scripts/run-ts.mjs tests/fans-prep.ts public/saves/test-25-jahre.txt test-output/fans/fans.txt
//   SAVE=test-output/fans/fans.txt node tests/fans-shots.mjs [ausgabeordner]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/fans';
const views = (process.env.VIEWS || '1920x1080,1366x768').split(',').map((v) => v.split('x').map(Number));
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  // Vorbereiteter Stand ersetzt die Vorlage „Test 25 Jahre“ (zu groß für localStorage).
  const file = path === '/saves/test-25-jahre.txt' ? (process.env.SAVE || 'test-output/fans/fans.txt') : join('dist', path);
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(file)); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const errors = [];
for (const [W, H] of views) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(`${W}: JS-Fehler: ${e.message}`));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.click('text=Spiel laden');
  await page.waitForTimeout(800);
  await page.locator('.svb-row:has-text("25 Jahre") button:has-text("Laden")').first().click();
  await page.waitForTimeout(6000);
  for (let i = 0; i < 4; i++) for (const sel of ['.bf-continue', '.aw-close', '.modal-close']) if (await page.locator(sel).count()) await page.locator(sel).first().click().catch(() => {});
  await page.keyboard.press('Escape').catch(() => {});
  await page.locator('.hd-nav-item:has-text("Verein")').click();
  await page.waitForTimeout(300);
  await page.locator('.tn-sub-item:has-text("Fans")').first().click();
  await page.waitForTimeout(800);
  for (const [id, label] of [['1-ueberblick', 'Überblick'], ['2-rivalitaeten', 'Rivalitäten'], ['3-fanszene', 'Fanszene']]) {
    await page.locator(`.sub3-tabs .tab:has-text("${label}")`).first().click();
    await page.waitForTimeout(700);
    const s = await page.evaluate(() => { const m = document.querySelector('.app-main'); return m ? m.scrollHeight - m.clientHeight : 0; });
    if (s > 2) errors.push(`${W} ${label}: Seite scrollt (${s}px)`);
    await page.screenshot({ path: `${outDir}/${id}_${W}.png` });
  }
  await page.close();
}
await browser.close(); server.close();
console.log(errors.length ? errors.join('\n') : 'keine Fehler');
process.exit(errors.length ? 1 : 0);
