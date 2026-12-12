// Import nach Bereichen im Browser (Wunsch Pascal 12.12.2026): Editor „Bereiche übernehmen“ und
// Spielstart „Datensätze kombinieren“. Kern-Test ohne Browser: tests/dataset-combine.ts.
//   node tests/dataset-combine-ui.mjs [ausgabeordner]     Voraussetzung: `npm run build`.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { goSec } from './editor-nav.mjs';
import { fillCharacter, NG_NEXT, toRealism } from './newgame-flow.mjs';

const out = process.argv[2] || 'test-output/combine';
await mkdir(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await ctx.newPage();
const errors = []; let n = 0;
const ok = (c, m) => { n++; if (!c) errors.push(m); };
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));

// --- Editor: Einrichtung umbenennen, speichern, dann nur diesen Bereich auf den Standard zurückholen.
await page.goto(base + 'editor/'); await page.waitForSelector('.ed-nav-item');
await goSec(page, 'facilities');
await page.locator('.ed-rp-list tbody tr').first().click();
const nameIn = page.locator('.ed-rpcard .ed-loc input').first();
const std = await nameIn.inputValue();
await nameIn.fill('Arena Nord'); await nameIn.blur();
await goSec(page, 'timeline');
await page.locator('.ed-rp-list tbody tr').first().click();
const tIn = page.locator('.ed-rpcard .ed-loc input').first();
await tIn.fill('Eigene Chronik'); await tIn.blur();
await page.click('[data-act=save]'); await page.waitForTimeout(1500);
await goSec(page, 'home');
await page.locator('tr[data-lib=builtin] [data-act=lib-merge]').click();
await page.waitForSelector('.ed-areas');
const pre = await page.locator('.ed-areas [data-area].on').evaluateAll((els) => els.map((e) => e.getAttribute('data-area')).sort().join(','));
ok(pre === 'facilities,timeline', `Vorauswahl = Unterschiede, ist „${pre}“`);
await page.screenshot({ path: `${out}/editor-areas.png` });
await page.click('.ed-areas [data-area=timeline]'); // Chronik behalten
await page.click('[data-act=areas-ok]');
await page.waitForTimeout(600);
ok(await page.locator('.ed-msg', { hasText: 'Einrichtungen' }).count() > 0, 'Meldung nach dem Übernehmen fehlt');
ok(await page.locator('[data-state=dirty]').count() > 0, 'Datensatz gilt nach dem Übernehmen nicht als ungespeichert');
await goSec(page, 'facilities'); await page.locator('.ed-rp-list tbody tr').first().click();
ok((await page.locator('.ed-rpcard .ed-loc input').first().inputValue()) === std, 'Einrichtungen nicht auf den Standard zurückgesetzt');
await goSec(page, 'timeline'); await page.locator('.ed-rp-list tbody tr').first().click();
ok((await page.locator('.ed-rpcard .ed-loc input').first().inputValue()) === 'Eigene Chronik', 'Chronik wurde mit überschrieben');

// --- Spielstart: Standard als Grundlage, aus „Mein Datensatz“ nur die Einrichtungen.
await page.goto(base); await page.waitForSelector('text=Neues Spiel');
await page.click('text=Neues Spiel');
await page.waitForSelector('.ng-epoch'); await page.click(NG_NEXT);
await fillCharacter(page, 'Test'); await toRealism(page); await page.click(NG_NEXT);
await page.waitForSelector('.ng-clist');
await page.click('[data-act=ds-combine]');
await page.waitForSelector('.dsc-modal');
await page.click('[data-act=dsc-add]');
const pre2 = await page.locator('.dsc-layer [data-area].on').evaluateAll((els) => els.map((e) => e.getAttribute('data-area')).sort().join(','));
ok(pre2 === 'facilities,timeline', `Spielstart: Vorauswahl = Unterschiede, ist „${pre2}“`);
await page.click('.dsc-layer [data-area=timeline]');
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/newgame-combine.png` });
await page.click('[data-act=dsc-ok]');
await page.waitForSelector('.dsc-modal', { state: 'detached', timeout: 20000 });
const on = await page.locator('.ng-datasets .ng-seg button.on').innerText();
ok(on.includes('+'), `Kombination nicht gewählt („${on}“)`);
ok(await page.locator('.ng-datasets .ng-seg button').count() === 3, 'Kombination liegt nicht in der Bibliothek');
await page.screenshot({ path: `${out}/newgame-chosen.png` });

await browser.close(); server.close();
if (errors.length) { console.log(`FEHLER (${errors.length} von ${n}):\n- ` + errors.join('\n- ')); process.exit(1); }
console.log(`Import nach Bereichen (Browser): ${n} Prüfungen bestanden.`);
