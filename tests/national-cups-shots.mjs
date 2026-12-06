// Bildschirmfotos Landespokale je Land (Wettbewerbe › Nationale Pokale, Länderwahl) und Pokal-Spalte im Länderprofil.
//   npm run build && SAVE=… node tests/national-cups-shots.mjs [ordner]   (Spielstand mitten in der Saison, z. B. DUMP/UNTIL aus scripts/sim.mjs)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption, optionsOf } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/national-cups';
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join('dist', path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { if (!res.headersSent) res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE, 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(2500);
for (let k = 0; k < 10; k++) {
  if (await page.locator('.bf-continue').count()) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); continue; }
  if (await page.locator('.gb-root').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue; }
  const x = page.locator('.modal-overlay .modal-close, .modal-overlay button:has-text("Schließen"), .modal-overlay button:has-text("OK")').first();
  if (await page.locator('.modal-overlay').count() && await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await page.waitForTimeout(300); continue; }
  break;
}
const shot = async (n) => { await page.waitForTimeout(400); await page.screenshot({ path: `${outDir}/${n}.png` }); console.log('Bild', `${outDir}/${n}.png`); };
await page.locator('.hd-nav-item:has-text("Wettbewerbe")').first().click();
await page.locator('.tn-sub-item:has-text("Pokal")').first().click();
await page.waitForTimeout(600);
const countrySel = () => page.locator('.cmp-select .sel3').nth(0);
const compSel = () => page.locator('.cmp-select .sel3').nth(1);
await shot('0-heimat');
{ // Heimatpokal auch als Rundenliste (Feld, Hin/Rück, Gesetzte)
  const rb0 = page.locator('.cmp-main button:has-text("Runden")');
  if (await rb0.count()) { await rb0.click(); await shot('0-heimat-runden'); await page.locator('.cmp-main button:has-text("Turnierbaum")').click().catch(() => {}); }
}
// LANDS=- = nur das Heimatland
const want = process.env.LANDS === '-' ? [] : (process.env.LANDS || 'esp,ita,eng,aut,tur,Brasilien').split(',');
const have = (await optionsOf(page, countrySel())).map((o) => o.value);
let i = 1;
for (const cc of want) {
  if (!have.includes(cc)) { errors.push(`Land ${cc} fehlt`); continue; }
  await pickOption(page, countrySel(), cc);
  await page.waitForTimeout(400);
  const comps = (await optionsOf(page, compSel())).map((o) => o.value);
  if (comps.includes('xcup')) { await pickOption(page, compSel(), 'xcup'); await shot(`${i++}-${cc}-pokal`); }
  const rb = page.locator('.cmp-main button:has-text("Runden")');
  if (await rb.count()) { await rb.click(); await shot(`${i++}-${cc}-runden`); await page.locator('.cmp-main button:has-text("Turnierbaum")').click().catch(() => {}); }
  if (comps.includes('xlcup')) { await pickOption(page, compSel(), 'xlcup'); await shot(`${i++}-${cc}-ligapokal`); }
}
console.log(errors.length ? errors.join('\n') : 'ohne Fehler');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
