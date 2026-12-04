// Screenshots der Registrierung (Wunsch Pascal): Kader › Kader mit Box „Registrierung“, Popup je
// Wettbewerb, Hinweis-Nachricht des Co-Trainers in der Zentrale; 1920×1080 und 1366×768.
// Prüft: Popup im Fenster, kein Überlauf in Box/Popup, Zähler vorhanden, JS-Fehler.
//   node scripts/run-ts.mjs tests/registration-prep.ts ger 1975 3 test-output/registration/ger.txt
//   npm run build && node tests/registration-shots.mjs [ordner]   (SAVES=a.txt,b.txt)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, basename } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/registration';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const saves = (process.env.SAVES || 'test-output/registration/ger.txt,test-output/registration/esp.txt').split(',');
const browser = await chromium.launch();
const errors = [];
const problems = [];

async function open(raw, w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${w}: JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  for (let k = 0; k < 6 && await page.locator('.modal-overlay').count(); k++) {
    const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK"), button:has-text("Weiter")').first();
    if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
    await page.waitForTimeout(250);
  }
  return page;
}
async function overflow(page, sel) {
  return page.evaluate((sel) => {
    const out = [];
    for (const root of document.querySelectorAll(sel)) {
      const r = root.getBoundingClientRect();
      if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`${sel} ragt aus dem Fenster`);
      for (const el of root.querySelectorAll('.rgb-name, .rgb-row, .rgm-name, .rgm-cnt, .rgm-p, .rgm-head, .rgm-foot, .dbox-body')) {
        if (el.scrollWidth > el.clientWidth + 2 && !el.classList.contains('rgm-name') && !el.classList.contains('rgb-name')) out.push(`${el.className.split(' ')[0]}: waagerecht ${el.scrollWidth - el.clientWidth}px`);
      }
      if (root.classList.contains('rgb-box')) { const b = root.querySelector('.dbox-body'); if (b && b.scrollHeight > b.clientHeight + 2) out.push(`Box: senkrecht ${b.scrollHeight - b.clientHeight}px`); }
    }
    return out;
  }, sel);
}

for (const file of saves) {
  const raw = await readFile(file, 'utf8');
  const tag = basename(file, '.txt');
  for (const [w, h] of [[1920, 1080], [1366, 768]]) {
    const page = await open(raw, w, h);
    await page.locator('.hd-nav-item:has-text("Kader")').first().click();
    await page.waitForTimeout(250);
    await page.locator('.tn-sub-item:has-text("Kader")').first().click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${outDir}/${tag}_${w}_kader.png` });
    problems.push(...(await overflow(page, '.rgb-box')).map((x) => `${tag} ${w} Box: ${x}`));
    await page.locator('.rgb-row[data-comp="league"] button').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${outDir}/${tag}_${w}_popup.png` });
    problems.push(...(await overflow(page, '.rgm-panel')).map((x) => `${tag} ${w} Popup: ${x}`));
    if (!(await page.locator('.rgm-cnt').count())) problems.push(`${tag} ${w}: keine Zähler im Popup`);
    // Automatisch auswählen + Melden
    await page.locator('.rgm-foot button:has-text("Automatisch auswählen")').click();
    await page.waitForTimeout(200);
    const save = page.locator('.rgm-foot .b3-primary');
    if (await save.isEnabled()) { await save.click(); await page.waitForTimeout(300); }
    await page.screenshot({ path: `${outDir}/${tag}_${w}_popup_gemeldet.png` });
    await page.locator('.rgm-foot button:has-text("Schließen")').click();
    await page.waitForTimeout(300);
    const st = await page.locator('.rgb-row[data-comp="league"] .rgb-st').textContent();
    if (!/gemeldet/.test(st ?? '') && !/Fehler/.test(st ?? '')) problems.push(`${tag} ${w}: Status nach dem Melden „${st}“`);
    await page.screenshot({ path: `${outDir}/${tag}_${w}_kader_gemeldet.png` });
    if (w === 1920) {
      // Hinweis-Nachricht in der Zentrale
      await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
      await page.waitForTimeout(400);
      const msg = page.locator('text=Hinweis zur Meldung').first();
      if (await msg.count()) { await msg.click().catch(() => {}); await page.waitForTimeout(500); }
      else problems.push(`${tag}: Hinweis-Nachricht nicht gefunden`);
      await page.screenshot({ path: `${outDir}/${tag}_${w}_hinweis.png` });
    }
    await page.close();
  }
}
await browser.close();
server.close();
for (const x of [...errors, ...problems]) console.log('FEHL', x);
console.log(errors.length + problems.length ? `${errors.length + problems.length} Befunde.` : 'Registrierung: Screenshots ohne Befund.');
