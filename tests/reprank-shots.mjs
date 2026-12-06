// Screenshots Wettbewerbe › International › Ruf (views/stats/RepRankPage.tsx): ganze Liste, Filter
// Südamerika, Klick auf ein Land öffnet das Länderprofil (Ruf im Kopf = Wert der Tabelle). Meldet JS-Fehler.
//   npm run build && node tests/reprank-shots.mjs [ordner]   (TEMPLATE="Test 25 Jahre", VIEW=1366x768)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/reprank';
await mkdir(outDir, { recursive: true });
const TEMPLATE = process.env.TEMPLATE || 'Test 50 Jahre';
const VIEWS = process.env.VIEW ? [process.env.VIEW] : ['1920x1080', '1366x768'];
const { server, url } = serveDist();
const browser = await chromium.launch();
const errors = [];
for (const view of VIEWS) {
  const [W, H] = view.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => errors.push(`${view} JS-Fehler: ${e.message}`));
  await page.goto(url());
  await page.click('text=Spiel laden');
  await page.locator(`.svb-row:has-text("${TEMPLATE}") button:has-text("Laden")`).first().click();
  await page.locator('.svb').waitFor({ state: 'detached', timeout: 120000 });
  await page.waitForTimeout(1200);
  await closeAll(page);
  for (let k = 0; k < 3 && await page.locator('.pm-root').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
  await page.locator('.hd-nav-item:has-text("Wettbewerbe")').first().click();
  await page.locator('.tn-sub-item:has-text("International")').first().click();
  await page.waitForTimeout(400);
  await page.locator('[role=tab]:visible', { hasText: /^Ruf$/ }).first().click();
  await page.waitForSelector('.rkx-row', { timeout: 8000 }).catch(() => errors.push(`${view}: keine Zeilen`));
  await page.waitForTimeout(400);
  const n = await page.locator('.rkx-row').count();
  if (n < 100) errors.push(`${view}: nur ${n} Länder`);
  await page.screenshot({ path: `${outDir}/ruf_${W}_alle.png` });
  await page.locator('.rkx-box .seg3 button:has-text("Südamerika"), .rkx-box button:has-text("Südamerika")').first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/ruf_${W}_suedamerika.png` });
  const first = page.locator('.rkx-row').first();
  const val = (await first.locator('.rkx-rep b').textContent())?.trim();
  await first.locator('.cfx-dim').first().click();
  await page.waitForSelector('.cnx-modal', { timeout: 5000 }).catch(() => errors.push(`${view}: Klick öffnet kein Länderprofil`));
  await page.waitForTimeout(400);
  const head = (await page.locator('.cnx-modal .pp2-kv').first().locator('b').textContent())?.trim();
  if (head !== val) errors.push(`${view}: Ruf Tabelle ${val} ≠ Profil ${head}`);
  await page.screenshot({ path: `${outDir}/ruf_${W}_profil.png` });
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'OK');
process.exit(errors.length ? 1 : 0);
