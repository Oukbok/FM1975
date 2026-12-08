// Screenshots der Auf-/Abwertungsrunde (Mockup 10): erstes Ereignis, Karten, Pause,
// Weiter, Ende, Rückblick, danach Spielerprofil › Entwicklung. Spult per Zeitlauf bis zur
// nächsten Runde (Winter 2.1., Saison nach allen regulären Vereinsspielen).
//   npm run build && node tests/rating-shots.mjs [ausgabeordner] [präfix]
//   SAVE=… (Standard: public/saves/test-10-jahre.txt, Stand 10.12.1978 → Winter-Bewertung 2.1.1979)
//   SPEED=schnell|normal|langsam   VIEW=1366x768 (Fenstergröße)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { closeBriefing } from './newgame-flow.mjs';

const outDir = process.argv[2] || 'test-output/rating';
const prefix = process.argv[3] || 'rt';
const savePath = process.env.SAVE || 'public/saves/test-10-jahre.txt';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(savePath, 'utf8');
await page.evaluate(({ r, speed }) => {
  localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim']));
  try { const k = Object.keys(localStorage).find((x) => /settings/i.test(x)); const s = k ? JSON.parse(localStorage.getItem(k)) : null; if (s && speed) { s.ratingSpeed = speed; localStorage.setItem(k, JSON.stringify(s)); } } catch { /* egal */ }
}, { r: raw, speed: process.env.SPEED || '' });
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
await closeBriefing(page);

async function shot(name) {
  await page.screenshot({ path: `${outDir}/${prefix}_${name}.png` });
  const rep = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('.rs-main, .rs-list, .rs-cards, .rs-foot')) {
      if (el.scrollWidth > el.clientWidth + 2) out.push(`${el.className.split(' ')[0]}: waagerechter Überlauf ${el.scrollWidth - el.clientWidth}px`);
    }
    const st = document.querySelector('.rs-main');
    const inner = st?.querySelector('.rs-stage');
    if (st && inner) { const a = st.getBoundingClientRect(), b = inner.getBoundingClientRect(); if (b.top < a.top - 1 || b.bottom > a.bottom + 1) out.push(`Bühne abgeschnitten (${Math.round(b.height)} > ${Math.round(a.height)})`); }
    return out;
  });
  console.log(`${name}: ${rep.length ? rep.join('; ') : 'ok'}`);
}

// Zeitlauf bis zur Show
const t0 = Date.now();
let last = '';
while (!(await page.locator('.rv-overlay').count()) && Date.now() - t0 < 6 * 60_000) {
  for (const sel of ['button:has-text("Simulieren")', 'button:has-text("Nächster Platz")', '.b3-primary:has-text("Weiter")', 'button:has-text("Zum Spielbericht")', '.dr-root .dg-skip', '.dr-root .dg-go:has-text("Weiter")', '.dr-root button:has-text("Schließen")', 'button:has-text("Schließen")', '.modal-overlay .modal-close', 'button[aria-label="Schließen"]']) {
    const b = page.locator(sel).first();
    if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
  }
  if (await page.locator('.rv-overlay').count()) break;
  const w = page.locator('button').filter({ hasText: /^\s*Weiter\s*$/i }).first();
  if (await w.isVisible().catch(() => false)) await w.click().catch(() => {});
  await page.waitForTimeout(1500);
  const d = await page.locator('body').innerText().then((t) => t.match(/\w+, \d{1,2}\. \w+ (19|20)\d\d/)?.[0]).catch(() => '?');
  if (d !== last) { console.log(`  Zeitlauf: ${d}`); last = d; }
}
if (!(await page.locator('.rv-overlay').count())) { console.log('Bewertungs-Show nicht erschienen.'); await page.screenshot({ path: `${outDir}/${prefix}_debug.png` }); process.exit(1); }

await page.waitForTimeout(1200);
await shot('01_erstes_ereignis');
await page.waitForTimeout(2500); await shot('02_karten');
await page.locator('.rv-overlay .tm-spd button').first().click(); await page.waitForTimeout(400); await shot('03_pause');
await page.locator('.rv-ok').click(); await page.waitForTimeout(900); await shot('04_weiter');
await page.locator('.rv-overlay button:has-text("Zum Ende")').click(); await page.waitForTimeout(700); await shot('05_ende');
await page.locator('.rs-li').nth(2).click().catch(() => {}); await page.waitForTimeout(600); await shot('06_rueckblick');
await page.keyboard.press('Escape'); await page.waitForTimeout(600);
// Spielerprofil › Entwicklung
for (let k = 0; k < 4 && await page.locator('.modal-overlay').count(); k++) { await page.locator('.modal-overlay .modal-close, .modal-overlay button:has-text("Schließen")').first().click().catch(() => {}); await page.waitForTimeout(300); }
await page.locator('.hd-nav-item:has-text("Kader")').first().click(); await page.waitForTimeout(300);
await page.locator('.tn-sub-item:has-text("Kader")').first().click().catch(() => {}); await page.waitForTimeout(500);
await page.locator('.app-main tbody tr').nth(4).click().catch(() => {});
await page.waitForTimeout(500);
if (await page.locator('.pp-modal').count()) {
  await page.locator('.pp-tabs .tab:has-text("Entwicklung")').click(); await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${prefix}_09_profil_entwicklung.png` });
  console.log('09_profil_entwicklung: ok');
} else console.log('Spielerprofil nicht geöffnet.');
console.log(errors.length ? errors.join('\n') : 'Keine JS-Fehler.');
await browser.close();
server.close();
