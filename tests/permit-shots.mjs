// Screenshots Arbeitserlaubnis (Wunsch Pascal): Spielerinfo-Box mit „ja“/„nein“ + Tooltip, Verhandlungstisch.
//   npm run build && SAVE=… node tests/permit-shots.mjs [ordner]   (VIEW=1366x768, PREFIX=…)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/permit';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const pre = (process.env.PREFIX || '') + `${vw}_`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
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
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
await page.locator('.hd-nav-item:has-text("Transfermarkt")').first().click();
await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Transfermarkt")').first().click();
// Spieler mit „Arbeitserlaubnis ja“ und „nein“ in der Spielerinfo-Box suchen (Transfermarkt, dann Spielerpool).
async function overflow() {
  return page.evaluate(() => {
    const out = [];
    const mi = document.querySelector('.mib');
    if (mi && mi.scrollHeight > mi.clientHeight + 1) out.push(`Box zu hoch ${mi.scrollHeight} > ${mi.clientHeight}`);
    for (const el of document.querySelectorAll('.mib-permit b, .vt-permit b')) if (el.scrollWidth > el.clientWidth + 1) out.push(`gekürzt: „${el.textContent}“`);
    if (document.scrollingElement.scrollHeight > document.scrollingElement.clientHeight + 1) out.push('Seite scrollt');
    return out;
  });
}
const found = {};
for (const tab of ['Transfermarkt', 'Spielerpool']) {
  await page.locator(`.tn-sub-item:has-text("${tab}")`).first().click();
  await page.waitForTimeout(900);
  for (const sub of tab === 'Spielerpool' ? ['Weltbeste', 'Talente', 'Ausland'] : ['']) {
  if (sub) { const w = page.locator(`button:has-text("${sub}"), .st-tab:has-text("${sub}")`).first(); if (await w.isVisible().catch(() => false)) { await w.click(); await page.waitForTimeout(800); } }
  const n = Math.min(80, await page.locator('.mk-table tbody tr').count());
  for (let i = 0; i < n && !(found.ok && found.bad); i++) {
    await page.locator('.mk-table tbody tr').nth(i).click({ position: { x: 120, y: 10 } });
    await page.waitForTimeout(150);
    const st = await page.evaluate(() => { const b = document.querySelector('.mib-permit b'); return b ? (b.classList.contains('ok') ? 'ok' : 'bad') : null; });
    if (st && !found[st]) {
      found[st] = true;
      await page.locator('.mib-permit').hover(); await page.waitForTimeout(350);
      await page.screenshot({ path: `${outDir}/${pre}info_${st}.png` });
      console.log(`Spielerinfo ${st}:`, await page.locator('.mib-permit').textContent(), JSON.stringify(await overflow()));
      if (st === 'ok') {
        const btn = page.locator('.mib-deal:has-text("Mit Verein verhandeln")');
        if (await btn.isEnabled()) {
          await btn.click(); await page.waitForTimeout(1200);
          await page.screenshot({ path: `${outDir}/${pre}verhandlung.png` });
          console.log('Verhandlung:', await page.locator('.vt-permit').textContent().catch(() => 'keine Zeile'), JSON.stringify(await overflow()));
          await page.keyboard.press('Escape'); await page.waitForTimeout(300);
          const close = page.locator('.vt-close, button:has-text("Schließen"), button:has-text("Zurück")').first();
          if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});
          await page.waitForTimeout(400);
          await page.locator('.hd-nav-item:has-text("Transfermarkt")').first().click().catch(() => {});
          await page.waitForTimeout(300);
          await page.locator(`.tn-sub-item:has-text("${tab}")`).first().click().catch(() => {});
          await page.waitForTimeout(600);
        }
      }
    }
  }
  }
}
console.log('gefunden', JSON.stringify(found), errors.length ? errors.join(' | ') : 'keine JS-Fehler');
await browser.close(); server.close();
