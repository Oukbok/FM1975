// Regression (Meldung Pascal 6.12.2026: „ab Letzte Einstellungen hängt sich das Spiel auf“):
// Der Schritt „Feinschliff“ muss bedienbar bleiben – die Spielwelt (≈ 1–3 s, blockiert die Seite)
// wird erst im letzten Schritt „Anpfiff“ mit Ladeanzeige erzeugt, nicht schon hier und nicht bei
// jedem Klick auf einen Schalter. Danach muss das Spiel normal starten.
//   npm run build && npm run test:newgame-options [jahr …]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { NG_NEXT, fillCharacter, closeBriefing } from './newgame-flow.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const years = process.argv.slice(2).length ? process.argv.slice(2) : ['1987', '2020'];
const LIMIT = 800; // ms: so lange darf ein Klick im Feinschliff höchstens hängen
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
/** Zeit, bis die Seite nach einer Aktion wieder antwortet. */
const lagAfter = async (page, act) => { const t = Date.now(); await act(); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(0)))); return Date.now() - t; };

const browser = await chromium.launch();
for (const year of years) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.evaluate(() => { window.__FM_NEWGAME_SPEED__ = 300; });
  await page.click('text=Neues Spiel');
  await page.waitForSelector('.ng-epoch'); await page.locator('.ng-year-range').fill(year); await page.click(NG_NEXT);
  await fillCharacter(page);
  await page.click(NG_NEXT); await page.waitForSelector('.ng-rcards'); await page.click(NG_NEXT);
  await page.waitForSelector('.ng-clist'); await page.click(NG_NEXT);
  await page.waitForSelector('.ng-clubstep'); await page.click('.ng-league >> nth=0'); await page.click('.ng-club >> nth=0');
  const enter = await lagAfter(page, () => page.click(NG_NEXT));
  await page.waitForSelector('.ng-options');
  await page.waitForTimeout(300); // früher startete hier nach 60 ms der Bau der Welt
  const idle = await lagAfter(page, () => page.evaluate(() => 0));
  const toggle = await lagAfter(page, () => page.click('.ng-toggle:has-text("Verletzungen")'));
  await page.waitForTimeout(300);
  const toggle2 = await lagAfter(page, () => page.click('.ng-toggle:has-text("Verletzungen")'));
  await page.waitForTimeout(300);
  const worst = Math.max(enter, idle, toggle, toggle2);
  ok(worst < LIMIT, `${year}: Feinschliff bleibt bedienbar (längste Pause ${worst} ms, Grenze ${LIMIT})`);
  await page.click(NG_NEXT);
  await page.waitForSelector('.ng-skillstep');
  const t = Date.now();
  await page.click(NG_NEXT);
  await page.waitForSelector('.ng-welcome-hero', { timeout: 60000 });
  ok(true, `${year}: Anpfiff nach ${Date.now() - t} ms aufgebaut`);
  await page.click('.ng-foot button:has-text("Karriere starten")');
  await closeBriefing(page);
  const inGame = await page.waitForSelector('.hd-balance-val, .shell', { timeout: 30000 }).then(() => true).catch(() => false);
  ok(inGame, `${year}: Spiel gestartet`);
  ok(!errors.length, `${year}: keine JS-Fehler${errors.length ? ' – ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close(); server.close();
console.log(fails ? `${fails} Fehler` : 'Alles in Ordnung');
process.exit(fails ? 1 : 0);
