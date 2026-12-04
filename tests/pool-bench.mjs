// Ladezeit Transfermarkt › Spielerpool im Browser (Wunsch Pascal: „Spielerpool lädt sehr langsam“).
// Lädt einen Spielstand und misst vom Klick auf „Spielerpool“ bis die Tabelle steht:
//   kalt  = sofort nach dem Laden (kein Leerlauf zum Vorrechnen),
//   warm  = nach WAIT ms Leerlauf (game/poolMarket.ts rechnet vor),
//   erneut = zweiter Besuch am selben Tag, Reiterwechsel „Talente“ und zurück.
//   npm run build && SAVE=public/saves/test-50-jahre.txt node tests/pool-bench.mjs   (DIST=… anderer Build, WAIT=8000, RUNS=2)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

if (!process.env.SAVE) { console.error('SAVE=… fehlt'); process.exit(2); }
const DIST = process.env.DIST ?? 'dist';
const WAIT = Number(process.env.WAIT ?? 8000);
const RUNS = Number(process.env.RUNS ?? 2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join(DIST, path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const raw = await readFile(process.env.SAVE, 'utf8');
const browser = await chromium.launch();

async function session(waitMs) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(url + 'saves/index.json');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.goto(url);
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForSelector('.hd-bar', { state: 'visible', timeout: 120000 });
  for (let i = 0; i < 6; i++) {
    for (const sel of ['button:has-text("Schließen")', 'button:has-text("Weiter zum")', 'button:has-text("Bestätigen")', 'button:has-text("OK")', '.modal-close']) {
      const b = page.locator(sel).first();
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    }
    await page.waitForTimeout(150);
  }
  // Transfermarkt öffnen (Seite selbst nicht gemessen), danach Leerlauf.
  await page.locator('.hd-nav-item', { hasText: 'Transfermarkt' }).first().click();
  await page.waitForTimeout(400);
  await page.waitForTimeout(waitMs);
  const open = (label) => page.evaluate(async (label) => {
    const el = [...document.querySelectorAll('.tn-sub-item, .sub3-tab, [role="tab"], button')].find((b) => b.textContent.trim() === label);
    if (!el) return null;
    const frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    // Fertig = Seitenzähler des Spielerpools da und erste Tabellenzeile neu (MarketTable `.mk-table`).
    const firstRow = () => document.querySelector('.sub3-page-n') ? document.querySelector('.mk-table tbody tr')?.textContent ?? null : null;
    const before = firstRow();
    const t0 = performance.now();
    el.click();
    await frame();
    const limit = t0 + 60000;
    while ((document.querySelector('.lazy-page, .lazy-overlay') || !firstRow() || firstRow() === before) && performance.now() < limit) await frame();
    return Math.round(performance.now() - t0);
  }, label);
  const first = await open('Spielerpool');
  const other = await open('Talente bis 21');
  const back = await open('Weltbeste');
  await page.locator('.hd-nav-item', { hasText: 'Zentrale' }).first().click();
  await page.waitForTimeout(300);
  await page.locator('.hd-nav-item', { hasText: 'Transfermarkt' }).first().click();
  await page.waitForTimeout(300);
  const again = await open('Spielerpool');
  const rows = await page.locator('.mk-table tbody tr').count();
  const firstName = await page.locator('.mk-table tbody tr').first().innerText().catch(() => '');
  await ctx.close();
  return { first, other, back, again, rows, firstName: firstName.replace(/\s+/g, ' ').slice(0, 60), errors };
}

for (let r = 0; r < RUNS; r++) {
  const cold = await session(0);
  const warm = await session(WAIT);
  console.log(`Lauf ${r + 1} · ${DIST} · ${process.env.SAVE}`);
  for (const [k, v] of [['kalt', cold], ['warm', warm]]) {
    console.log(`  ${k.padEnd(5)} Spielerpool ${String(v.first).padStart(6)} ms · Reiter Talente ${String(v.other).padStart(6)} ms · zurück Weltbeste ${String(v.back).padStart(6)} ms · zweiter Besuch ${String(v.again).padStart(6)} ms · ${v.rows} Zeilen · erste: ${v.firstName}${v.errors.length ? ` · JS-Fehler: ${v.errors.slice(0, 2).join(' | ')}` : ''}`);
  }
}
await browser.close();
server.close();
