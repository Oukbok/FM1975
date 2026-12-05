// Screenshots der Pressekonferenz (screens/pressConf/) bei 1920×1080 und 1366×768.
//   npm run build && node tests/pressconf-shots.mjs [ordner] [anzahl=2]
//   Lädt „Test 10 Jahre“ (SAVE=… für andere), spielt Spieltage durch, bis Pressekonferenzen kommen.
// Prüft: kein Überlauf im Fenster, Antworten per Klick/Taste, Abschluss mit „Weiter“, JS-Fehler.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/pressconf';
const WANT = Number(process.argv[3] || 2);
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.addInitScript(() => { window.__FM_PRESS__ = true; });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);

async function check(name) {
  const rep = await page.evaluate(() => {
    const out = [];
    const root = document.querySelector('.pcf');
    if (!root) return ['Fenster fehlt'];
    const rr = root.getBoundingClientRect();
    for (const el of root.querySelectorAll('.pcf-stage, .pcf-ans, .pcf-card, .pcf-foot, .pcf-q')) {
      if (el.scrollHeight > el.clientHeight + 2) out.push(`${el.className}: senkrechter Überlauf ${el.scrollHeight - el.clientHeight}px`);
      const r = el.getBoundingClientRect();
      if (r.bottom > rr.bottom + 1 || r.right > rr.right + 1) out.push(`${el.className} ragt aus dem Fenster`);
    }
    return out;
  });
  console.log(`${name}: ${rep.length ? rep.join('; ') : 'ok'}`);
  errors.push(...rep.map((r) => `${name}: ${r}`));
}
async function shoot(name) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/${name}.png` });
  await check(name);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${name}_1366.png` });
  await check(`${name}@1366`);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(300);
}

let got = 0;
const t0 = Date.now();
while (got < WANT && Date.now() - t0 < 8 * 60_000) {
  if (await page.locator('.pcf-root').isVisible().catch(() => false)) {
    got++;
    console.log(`Pressekonferenz ${got}: ${(await page.locator('.pcf .pmw-c').innerText()).trim()}`);
    await shoot(`pk${got}_frage1`);
    await page.locator('.pcf-card').nth(1).click();
    await page.waitForTimeout(500);
    if (got === 1) await shoot(`pk${got}_reaktion`);
    await page.waitForTimeout(1200);
    await page.keyboard.press('1'); await page.waitForTimeout(1800);
    if (await page.locator('.pcf-card').count() && !(await page.locator('.pcf-go').count())) { await page.keyboard.press('3'); await page.waitForTimeout(1800); }
    if (!(await page.locator('.pcf-go').count())) errors.push('Kein Abschluss nach drei Antworten');
    else { await shoot(`pk${got}_ende`); await page.click('.pcf-go'); await page.waitForTimeout(500); }
    if (await page.locator('.pcf-root').count()) errors.push('Fenster bleibt nach „Weiter“ offen');
    continue;
  }
  if (await page.locator('.pm-root:not(.pcf-root)').isVisible().catch(() => false)) {
    await page.click('.pm-go-btn:has-text("Simulieren")'); await page.waitForTimeout(900);
  }
  for (const sel of ['.dr-root:not(.rt-root) .dg-skip', '.dr-root button:has-text("Schließen")', 'button:has-text("Schließen")', '.modal-overlay .modal-close']) {
    const b = page.locator(sel).first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
  }
  for (const sh of ['.gb-root', '.rb2-overlay']) if (await page.locator(sh).count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  if (!(await page.locator('.pm-root').count())) {
    const w = page.locator('button.hd-continue').filter({ hasText: /^\s*Weiter\s*$/i }).first();
    if (await w.isVisible().catch(() => false)) await w.click().catch(() => {});
    await page.waitForSelector('.pm-root, .modal-overlay, .dr-root', { timeout: 20_000 }).catch(() => {});
  }
  await page.waitForTimeout(300);
}
if (got < WANT) errors.push(`nur ${got} von ${WANT} Pressekonferenzen erreicht`);
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
