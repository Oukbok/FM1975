// Screenshots Wettbewerbe › Liga › Ligaansehen (früher unter Ligensystem) (Wunsch Pascal 11/2026): Tabelle aller Ligen mit
// Ansehen/Vorsaison/Trend/Kaufkraft + Box Investoren; dazu Wettbewerbe › Liga einer Übersee-Liga.
//   node scripts/run-ts.mjs tests/leaguerep-prep.ts test-output/leaguerep/stand.txt
//   npm run build && SAVE=test-output/leaguerep/stand.txt node tests/leaguerep-shots.mjs [ordner] [präfix]
//   VIEW=1366x768 für kleine Bildschirme. Prüft Überlauf in den Zeilen, abgeschnittene Spalten, Scrollen, JS-Fehler.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';
import { pickOption, optionsOf } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/leaguerep';
const prefix = process.argv[3] || 'lr';
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const tag = `${prefix}_${vw}`;
if (process.env.SAVE) {
  const raw = await readFile(process.env.SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1800);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  // Offene Fenster (Gala, Auszeichnungen, Budget …) schließen.
  for (let k = 0; k < 8; k++) {
    if (await page.locator('.gb-root').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue; }
    const x = page.locator('.modal-overlay .modal-close, .modal-overlay button:has-text("Schließen"), .modal-overlay button:has-text("OK")').first();
    if (await page.locator('.modal-overlay').count() && await x.isVisible().catch(() => false)) { await x.click().catch(() => {}); await page.waitForTimeout(300); continue; }
    break;
  }
} else {
  await startNewGame(page);
}

await page.locator('.hd-nav-item:has-text("Wettbewerbe")').first().click();
await page.locator('.tn-sub-item:has-text("Liga")').first().click();
await page.waitForTimeout(600);
await page.locator('.app-main .sub3-tabs .tab:has-text("Ligaansehen")').first().click();
await page.waitForTimeout(800);
const r = await page.evaluate(() => {
  const rows = [...document.querySelectorAll('.lrp-list .lrp-row')];
  const cut = rows.flatMap((row) => [...row.children].filter((c) => c.scrollWidth > c.clientWidth + 1 && !c.classList.contains('lrp-league')).map((c) => c.className)).length;
  const out = rows.filter((row) => { const q = row.getBoundingClientRect(); return [...row.querySelectorAll('*')].some((e) => e.getBoundingClientRect().right > q.right + 1); }).length;
  const boxes = [...document.querySelectorAll('.app-main .dbox')].map((b) => b.getBoundingClientRect()).filter((b) => b.bottom > window.innerHeight + 1).length;
  const small = [...document.querySelectorAll('.lrp-box .dbox-body *, .lrp-inv .dbox-body *')].filter((e) => e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 11).length;
  return { n: rows.length, ovs: rows.filter((x) => x.textContent.includes('Übersee')).length, inv: document.querySelectorAll('.lrp-invlist li').length, cut, out, boxes, small, scroll: document.scrollingElement.scrollHeight > window.innerHeight + 2, pills: [...document.querySelectorAll('.lrp-box .dbox-body *')].filter((e) => parseFloat(getComputedStyle(e).borderRadius) > 6).length };
});
console.log(`Ligaansehen: ${r.n} Ligen, davon ${r.ovs} Übersee, ${r.inv} Investoren`);
if (!r.n) errors.push('keine Zeilen');
if (r.ovs < 5) errors.push(`nur ${r.ovs} Übersee-Ligen`);
if (r.cut) errors.push(`${r.cut} abgeschnittene Zellen`);
if (r.out) errors.push(`${r.out} Zeilen mit Überlauf`);
if (r.boxes) errors.push(`${r.boxes} Boxen ragen aus dem Fenster`);
if (r.small) errors.push(`${r.small} Texte unter 11 px`);
if (r.pills) errors.push(`${r.pills} Elemente mit Pillen-Radius`);
if (r.scroll) errors.push('Seite scrollt');
await page.screenshot({ path: `${outDir}/${tag}_ansehen.png` });
console.log('Bild', `${outDir}/${tag}_ansehen.png`);
// Übersee-Liga unter Wettbewerbe › Liga (Länderwahl).
await page.locator('.tn-sub-item:has-text("Liga")').first().click();
await page.waitForTimeout(800);
const csel = page.locator('.cmp-select .sel3').nth(0);
const opts = await optionsOf(page, csel);
const bra = opts.find((o) => o.label.includes('Brasilien')) ?? opts.find((o) => o.label.includes('Saudi'));
if (!bra) errors.push('Übersee-Land fehlt in der Länderwahl');
else { await pickOption(page, csel, bra.value); await page.waitForTimeout(900); await page.screenshot({ path: `${outDir}/${tag}_liga.png` }); console.log('Bild', `${outDir}/${tag}_liga.png`); }
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);
