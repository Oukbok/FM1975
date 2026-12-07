// Mockups Vorschaubilder Grundideen + feste Plätze rechts. node tests/idea-preview-shots.mjs <ordner>
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
const out = process.argv[2]; await mkdir(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; try { res.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); } }).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('JS', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForTimeout(1500);
await page.click('text=Spiel laden'); await page.waitForTimeout(1500);
await page.locator('.svb-row', { hasText: 'Test 50 Jahre' }).locator('button:has-text("Laden")').first().click();
await page.waitForSelector('.hd-nav-item', { timeout: 120000 }); await page.waitForTimeout(2000);
for (let i = 0; i < 6 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(300); }
for (let i = 0; i < 4 && await page.locator('.pm-root, .modal').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
await page.locator('.hd-nav-item:has-text("Aufstellung")').click(); await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Taktik")').click(); await page.waitForTimeout(600);
await page.click('[data-act="tactic-wizard"]'); await page.waitForTimeout(500);
const modal = page.locator('.twz-modal');
const VARS = (process.env.VARS || 'sym,symlabel,sketch,sketchbig,sliders,words,sketchwords,none').split(',');
await page.locator('.twz-idea[data-idea="konter"]').click(); await page.waitForTimeout(200);
let n = 1;
for (const v of VARS) {
  await page.evaluate((x) => localStorage.setItem('ideaVariant', x), v);
  await page.locator('.twz-mid .seg3 button, .twz-mid [role="radio"]').filter({ hasText: 'Empfohlen' }).first().click(); await page.waitForTimeout(100);
  await page.locator('.twz-mid .seg3 button, .twz-mid [role="radio"]').filter({ hasText: 'Alle' }).first().click(); await page.waitForTimeout(300);
  await modal.screenshot({ path: `${out}/${n++}-${v}.png` });
}
if (process.env.FIX) for (const id of (process.env.IDS || 'neutral,konter,ballbesitz').split(',')) {
  await page.locator(`.twz-idea[data-idea="${id}"]`).click(); await page.waitForTimeout(250);
  await page.locator('.twz-detail-idea').screenshot({ path: `${out}/rechts-${id}.png` });
}
await browser.close(); server.close();
