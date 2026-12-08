// Screenshots der Vorschau „Nächstes Spiel“ (screens/prematch/) bei 1920×1080 und 1366×768.
//   npm run build && node tests/prematch-shots.mjs [ordner] [präfix]
//   Standard: Vorlage „Test 10 Jahre“ (Liga heim/auswärts, Pokal, Europapokal 1978/79); SAVE=… für spätere Epochen,
//   TPL=25|50 lädt die große Test-Vorlage über Spiel laden › Test-Vorlagen. Öffnet je Bild auch den Gegnerbericht.
//   MAX=… = höchstens so viele eigene Spiele durchlaufen (Standard 14).
// Prüft: kein Überlauf/Scrollen im Fenster, Knöpfe sichtbar, Simulieren startet den Spielbericht, JS-Fehler.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/prematch';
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
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (process.env.TPL) {
  // Große Vorlagen passen nicht in localStorage: über Spiel laden › Test-Vorlagen (TPL=25|50).
  await page.click('text=Spiel laden');
  await page.click(`.svb-row:has-text("Test ${process.env.TPL} Jahre") button:has-text("Laden")`);
  await page.waitForSelector('.hd-nav-item', { timeout: 180000 });
  await page.waitForTimeout(1500);
} else {
  const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
}

/** Überläufe im Fenster melden (Bereiche, die abgeschnitten werden oder scrollen müssten). */
async function check(name) {
  const rep = await page.evaluate(() => {
    const out = [];
    const root = document.querySelector('.pm-root');
    if (!root) return ['Fenster fehlt'];
    const rr = root.getBoundingClientRect();
    for (const el of root.querySelectorAll('.pmw, .pmw-main, .pmw-side, .pm-stage, .pm-card:not(.pm-hist), .pm-frow, .pm-strip, .pm-go-btn, .pmw-foot, .pm-info, .pm-map')) {
      const r = el.getBoundingClientRect();
      if (el.scrollHeight > el.clientHeight + 2) out.push(`${el.className.split(' ').join('.')}: senkrechter Überlauf ${el.scrollHeight - el.clientHeight}px`);
      if (el.scrollWidth > el.clientWidth + 2) out.push(`${el.className.split(' ').join('.')}: waagerechter Überlauf ${el.scrollWidth - el.clientWidth}px`);
      if (r.bottom > rr.bottom + 1 || r.right > rr.right + 1) out.push(`${el.className.split(' ')[0]} ragt aus dem Fenster`);
    }
    const about = root.querySelector('.pm-about-txt');
    if (about && about.scrollHeight > about.clientHeight + 2) out.push(`Hinweis: „Über die Stadt“ scrollt intern (${about.scrollHeight - about.clientHeight}px)`);
    return out;
  });
  console.log(`${name}: ${rep.length ? rep.join('; ') : 'ok'}`);
  for (const r of rep) if (!r.startsWith('Hinweis')) errors.push(`${name}: ${r}`);
}

async function shoot(name) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${prefix}_${name}.png` });
  await check(name);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${outDir}/${prefix}_${name}_1366.png` });
  await check(`${name}@1366`);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(300);
  // Gegnerbericht (game/oppReport.ts): Blatt öffnen, Bild, Esc schließt nur das Blatt.
  if (await page.locator('.pm-report-btn').count()) {
    await page.click('.pm-report-btn');
    await page.waitForTimeout(400);
    if (!(await page.locator('.pmr').count())) errors.push(`${name}: Gegnerbericht öffnet nicht`);
    await page.screenshot({ path: `${outDir}/${prefix}_${name}_bericht.png` });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${outDir}/${prefix}_${name}_bericht_1366.png` });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(300);
    console.log(`${name} Gegnerbericht: ${(await page.locator('.pmr-kind').innerText()).trim()}`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    if (await page.locator('.pmr').count()) errors.push(`${name}: Esc schließt den Gegnerbericht nicht`);
    if (!(await page.locator('.pm-root').count())) errors.push(`${name}: Esc im Gegnerbericht schließt die ganze Vorschau`);
  } else errors.push(`${name}: Knopf „Gegnerbericht“ fehlt`);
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
    if (!seen.has(kind)) { seen.add(kind); await shoot(kind); }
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
console.log(`Gesehen: ${[...seen].join(', ') || '–'}`);
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);
