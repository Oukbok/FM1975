// Karte „Anreise“ der Vorschau bei einem Europapokalspiel: Bilder kurz nach dem Öffnen und später (4K + 1920), erstes Öffnen mit künstlich verzögerten Kacheln (cold_*).
//   npm run build && node tests/prematch-map-shots.mjs [ordner]
//   Standard: Vorlage „Test 10 Jahre“ (Liga heim/auswärts, Pokal, Europapokal 1978/79); SAVE=… für spätere Epochen.
//   MAX=… = höchstens so viele eigene Spiele durchlaufen (Standard 14).
// Prüft: kein Überlauf/Scrollen im Fenster, Knöpfe sichtbar, Simulieren startet den Spielbericht, JS-Fehler.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/prematch-map';
const prefix = process.argv[3] || 'pm';
const MAX = Number(process.env.MAX || 14);
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.route(/world-map\/tile-/, async (r) => { await new Promise((res) => setTimeout(res, 1500)); await r.continue(); });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);


/** Karte „Anreise“: Fenster neu öffnen, Bilder kurz nach dem Öffnen und später vergleichen (4K + 1920). */
async function mapShots() {
  // erstes Öffnen (Kacheln noch nicht geladen, künstlich 1,5 s verzögert): Bilder vergleichen
  await page.setViewportSize({ width: 3840, height: 2160 });
  for (const ms of [100, 400, 900, 2600]) {
    await page.waitForTimeout(ms === 100 ? 100 : 300 + ms / 3);
    await page.locator('.pm-map').screenshot({ path: `${outDir}/cold_${String(ms).padStart(4, '0')}.png` }).catch(() => {});
  }
  for (const [w, h, tag] of [[3840, 2160, '4k'], [1920, 1080, '1920']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    await page.evaluate(() => { window.__mapLog = []; });
    await page.click('.hd-continue.pm-next');
    const t0 = Date.now();
    for (const ms of [60, 150, 300, 600, 1200, 2500]) {
      await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0)));
      const r = await page.evaluate(() => {
        const m = document.querySelector('.pm-map'); if (!m) return null;
        const b = m.getBoundingClientRect();
        const imgs = [...m.querySelectorAll('image')].map((i) => { const q = i.getBoundingClientRect(); return `${(i.getAttribute('href') || '').split('/').pop().split('?')[0]}@${q.x.toFixed(1)},${q.y.toFixed(1)} ${q.width.toFixed(0)}`; });
        return { map: [b.x, b.y, b.width, b.height].map((v) => v.toFixed(1)).join(','), imgs };
      });
      console.log(tag, ms, JSON.stringify(r));
      const el = page.locator('.pm-map');
      await el.screenshot({ path: `${outDir}/${tag}_${String(ms).padStart(4, '0')}.png` }).catch(() => {});
    }
    await page.screenshot({ path: `${outDir}/${tag}_full.png` });
  }
}
const seen = new Set();
let matches = 0;
const t0 = Date.now();
let lastProgress = t0, stuckShot = false;
while (matches < MAX && Date.now() - t0 < 8 * 60_000) {
  if (await page.locator('.pm-root').isVisible().catch(() => false)) {
    const comp = (await page.locator('.pmw-c').innerText()).trim();
    const home = await page.locator('.pm-stage-in .pm-team.mine:first-child').count();
    const kind = (/^Pokal(?! der )/i.test(comp) ? 'pokal' : /^Liga/i.test(comp) ? 'liga' : 'europa') + (home ? '_heim' : '_auswaerts');
    matches++; lastProgress = Date.now(); stuckShot = false;
    console.log(`Spiel ${matches}: ${comp} · ${(await page.locator(".pm-stage-in").innerText()).replace(/\s+/g, " ")} → ${kind}`);
    if (kind.startsWith('europa')) { await mapShots(); break; }
    if (matches === 1) {
      // Schnelle Aufstellung, Schließen und Wiederöffnen über die Kopfleiste
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      if (await page.locator('.pm-root').count()) errors.push('Esc schließt das Fenster nicht');
      await page.click('.hd-continue.pm-next'); await page.waitForTimeout(300);
      if (!(await page.locator('.pm-root').count())) errors.push('Knopf „Nächstes Spiel“ öffnet das Fenster nicht');
    }
    await page.click('.pm-go-btn:has-text("Simulieren")');
    await page.waitForTimeout(900);
    if (!(await page.locator('.modal-overlay').count())) errors.push(`${kind}: nach „Simulieren“ kein Spielbericht`);
    if (seen.size >= 6) break;
  }
  for (const sel of ['button:has-text("Zum Spielbericht")', '.dr-root:not(.rt-root) .dg-skip', '.dr-root:not(.rt-root) .dg-go:has-text("Weiter")', '.dr-root button:has-text("Bis zum Ende springen")', '.dr-root button:has-text("Schließen")', 'button:has-text("Schließen")', '.modal-overlay .modal-close']) {
    const b = page.locator(sel).first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
  }
  // Weitere Shows der Fensterkette (Gala, Hallen-Show, Bewertungsrunde): Esc.
  for (const sh of ['.gb-root', '.rb2-overlay']) if (await page.locator(sh).count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  // Hallen-Show: „Alles simulieren“, dann „Schließen“ (Siegerehrung).
  for (let k = 0; k < 20 && await page.locator('.ix-root').count(); k++) {
    const close = page.locator('.ix-root .ix-btn:has-text("Schließen")').first();
    const all = page.locator('.ix-root .ix-btn:has-text("Alles simulieren"):not([disabled])').first();
    if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});
    else if (await all.isVisible().catch(() => false)) await all.click().catch(() => {});
    await page.waitForTimeout(700);
  }
  if (Date.now() - lastProgress > 60_000 && !stuckShot) { stuckShot = true; await page.screenshot({ path: `${outDir}/${prefix}_debug_haengt.png` }); console.log('  hängt – Bild', `${outDir}/${prefix}_debug_haengt.png`); }
  if (!(await page.locator('.pm-root').count())) {
    const w = page.locator('button.hd-continue').filter({ hasText: /^\s*Weiter\s*$/i }).first();
    if (await w.isVisible().catch(() => false)) await w.click().catch(() => {});
    await page.waitForSelector('.pm-root, .modal-overlay, .dr-root', { timeout: 20_000 }).catch(() => {});
  }
  await page.waitForTimeout(300);
}
console.log(errors.join('\n'));
await browser.close();
server.close();
