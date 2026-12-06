// Prüft, dass Filter/Umschalter beim An-/Ausschalten nicht verrutschen (Wunsch Pascal 12/2026):
// Kalender-Kopf (Kästchen + Raster/Liste + Pfeile) wird in beiden Zuständen gemessen und fotografiert.
//   npm run build && node tests/filter-shift-shots.mjs [ordner] [präfix]   (SAVE=…)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/filter-shift';
const prefix = process.argv[3] || 'filter';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), process.env.SAVE || 'public/saves/test-10-jahre.txt');
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
await page.locator('.tn-sub-item:has-text("Kalender")').first().click();
await page.waitForSelector('.calx-ctrl');
const ctrl = page.locator('.calx-ctrl');
const pos = () => page.$$eval('.calx-ctrl > *, .calx-ctrl .seg3 > button', (els) => els.map((e) => Math.round(e.getBoundingClientRect().left * 10) / 10));
const filters = page.locator('.cal-filter');
const away = () => page.mouse.move(5, 1075);
// Alle an
for (let i = 0; i < await filters.count(); i++) if ((await filters.nth(i).getAttribute('aria-pressed')) !== 'true') await filters.nth(i).click();
await page.waitForTimeout(250);
const a = await pos();
await away(); await page.waitForTimeout(200);
await ctrl.screenshot({ path: `${outDir}/${prefix}-1-alle-an.png` });
// Jugend + Sonstiges aus
await filters.nth(1).click(); await filters.nth(2).click();
await page.waitForTimeout(250);
const b = await pos();
await away(); await page.waitForTimeout(200);
await ctrl.screenshot({ path: `${outDir}/${prefix}-2-zwei-aus.png` });
// Liste statt Raster
await page.locator('.calx-ctrl .seg3 > button:has-text("Liste")').click();
await page.waitForTimeout(250);
const c = await pos();
await page.locator('.calx-ctrl .seg3 > button:has-text("Raster")').click();
for (let i = 1; i < 3; i++) await filters.nth(i).click();
const moved = a.map((x, i) => Math.max(Math.abs(x - b[i]), Math.abs(x - c[i]))).reduce((m, x) => Math.max(m, x), 0);
console.log(JSON.stringify({ a, b, c }));
console.log(moved > 0.5 ? `VERRUTSCHT um ${moved} px` : 'OK: keine Verschiebung');
await browser.close(); server.close();
if (moved > 0.5) process.exitCode = 1;
