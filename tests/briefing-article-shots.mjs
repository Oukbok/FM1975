// Screenshots: Zentrale › Briefing – Artikel im Popup (views/office/briefing/ArticleModal.tsx).
//   npm run build && node tests/briefing-article-shots.mjs [ordner]
//   Spielstand mit SAVE=… (Standard: Vorlage „Test 50 Jahre“), Saison im Archiv mit SEASON=… (z. B. 1985/86).
// Je Auflösung 3840×2160, 1920×1080, 1366×768: Seite, Aufmacher, Nebenthema (Pfeil rechts), Karte „Neu im Spiel“.
// Meldet JS-Fehler, springende Artikelliste, Fenster außerhalb des Bildes, Größenänderung beim Blättern und Esc/Klick-daneben.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/briefing-article';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);

const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
const errors = [];

for (const [w, h] of [[3840, 2160], [1920, 1080], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${w}: JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  if (process.env.SAVE) {
    const raw = await readFile(process.env.SAVE, 'utf8');
    await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
    await page.reload();
    await page.click('text=Spiel laden');
    await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  } else {
    // große Vorlagen passen nicht in localStorage: über Spiel laden › Test-Vorlagen
    await page.waitForTimeout(1500);
    await page.click('text=Spiel laden');
    await page.waitForTimeout(1500);
    await page.locator('.svb-row', { hasText: 'Test 50 Jahre' }).locator('button:has-text("Laden")').first().click();
    await page.waitForSelector('.hd-nav-item', { timeout: 90000 });
  }
  await page.waitForTimeout(2000);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
  await page.waitForTimeout(400);
  await page.locator('button:has-text("Briefing")').first().click();
  await page.waitForTimeout(600);
  if (process.env.SEASON) { await page.locator(`.bf2-arch-item:has-text("${process.env.SEASON}")`).first().click(); await page.waitForTimeout(400); }
  const shot = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: `${outDir}/${n}_${w}.png` }); };
  const box = () => page.evaluate(() => { const r = document.querySelector('.bfa-win')?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null; });
  await shot('0-seite');

  await page.locator('.bf2-lead').click();
  await page.waitForTimeout(450); // Öffnen-Animation
  const b1 = await box();
  if (!b1) { errors.push(`${w}: Artikel öffnet nicht`); await page.close(); continue; }
  if (b1[0] < 0 || b1[1] < 0 || b1[0] + b1[2] > w + 1 || b1[1] + b1[3] > h + 1) errors.push(`${w}: Fenster ragt aus dem Bild ${b1}`);
  await shot('1-aufmacher');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  const b2 = await box();
  if (String(b1) !== String(b2)) errors.push(`${w}: Fenstergröße ändert sich beim Blättern ${b1} → ${b2}`);
  await shot('2-nebenthema');
  // Artikelliste rechts bleibt beim Blättern an derselben Stelle (Wunsch Pascal 12/2026).
  const listTop = () => page.evaluate(() => Math.round(document.querySelector('.bfa-more-item')?.getBoundingClientRect().top ?? -1));
  const tops = new Set();
  for (let i = 0; i < 12; i++) { tops.add(await listTop()); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(120); }
  if (tops.size !== 1) errors.push(`${w}: Artikelliste springt beim Blättern (${[...tops].join(', ')})`);
  for (let i = 0; i < 12; i++) { await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(60); }
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  if (await box()) errors.push(`${w}: Esc schließt nicht`);
  await page.locator('.bf2-card').first().click();
  await page.waitForTimeout(200);
  if (await page.locator('.bfw').count()) errors.push(`${w}: Karte öffnet das ganze Briefing statt des Artikels`);
  await shot('3-karte');
  await page.mouse.click(5, Math.round(h / 2));
  await page.waitForTimeout(200);
  if (await box()) errors.push(`${w}: Klick daneben schließt nicht`);
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'OK – keine Fehler');
