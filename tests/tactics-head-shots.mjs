// MOCKUP: Kopfzeile Taktikseite in Varianten. node tests/tactics-head-shots.mjs <ordner>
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
// erst eine Taktik mit Grundidee anlegen
await page.locator('.hd-nav-item:has-text("Aufstellung")').click(); await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Taktik")').click(); await page.waitForTimeout(600);
await page.click('[data-act="tactic-wizard"]'); await page.waitForTimeout(400);
await page.locator('.twz-idea[data-idea="ballbesitz"]').click(); await page.waitForTimeout(200);
await page.click('[data-act="wizard-next"]'); await page.waitForTimeout(300);
await page.click('[data-act="wizard-next"]'); await page.waitForTimeout(300);
await page.locator('.twz-shape:not([data-formation="wie-mit-ball"])').nth(1).click(); await page.waitForTimeout(200);
await page.click('[data-act="tactic-apply"]'); await page.waitForTimeout(600);
const BVS = (process.env.BVS || 'seg,cards,tabs,pill').split(',');
let n = 1;
for (const bv of BVS) {
  await page.evaluate((x) => { localStorage.setItem('headVariant', 'cols'); localStorage.setItem('btnVariant', x); }, bv);
  await page.locator('.tn-sub-item:has-text("Aufstellung")').first().click(); await page.waitForTimeout(300);
  await page.locator('.tn-sub-item:has-text("Taktik")').click(); await page.waitForTimeout(700);
  if (await page.locator('.tpb-b').count()) { await page.locator('.tpb-b').nth(0).click(); await page.waitForTimeout(300); }
  await page.screenshot({ path: `${out}/${n++}-${bv}.png` });
  if (process.env.DEF) { await page.locator('.tpb-b').nth(1).click(); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/${n - 1}-${bv}-defensiv.png` }); }
}
await browser.close(); server.close();
