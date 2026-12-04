// Zurück/Vor-Knöpfe im Bereichskopf: Lage beim Drücken (Maus unten) und nach dem Klick.
//   npm run build && node tests/navbtn-probe.mjs [ordner]   (VIEWS=3840x2160,1920x1080,1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/navbtn';
await mkdir(outDir, { recursive: true });
const VIEWS = (process.env.VIEWS || '3840x2160,1920x1080,1366x768').split(',').map((v) => v.split('x').map(Number));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const raw = await readFile('public/saves/test-10-jahre.txt', 'utf8');
let bad = 0;
const measure = (page) => page.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: +b.top.toFixed(2), bottom: +b.bottom.toFixed(2) }; };
  const box = document.querySelector('.ah-left');
  const bar = document.querySelector('.top-nav');
  return { box: r(box), bar: r(bar), btns: [...document.querySelectorAll('.tn-back')].map(r), name: r(document.querySelector('.ah-name')) };
});
for (const [W, H] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto(url);
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.goto(url);
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForSelector('.hd-nav-item', { timeout: 20000 });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 4 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(250); }
  for (const m of ['Kader', 'Finanzen', 'Verein']) { await page.locator(`.hd-nav-item:has-text("${m}")`).first().click(); await page.waitForTimeout(300); }
  await page.locator('.tn-back').first().click(); await page.waitForTimeout(300); // Vorwärts wird aktiv
  const rest = await measure(page);
  const report = [];
  for (const [i, label] of [[0, 'zurueck'], [1, 'vor']]) {
    const b = page.locator('.tn-back').nth(i);
    const bb = await b.boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(150);
    const down = await measure(page);
    await page.screenshot({ path: `${outDir}/${W}-${label}-gedrueckt.png`, clip: { x: 0, y: rest.bar.top - 4, width: Math.min(W, 600), height: rest.bar.bottom - rest.bar.top + 8 } });
    await page.mouse.up();
    await page.waitForTimeout(300);
    const after = await measure(page);
    const d = (a) => a.btns.map((x, k) => +(x.top - rest.btns[k].top).toFixed(2));
    report.push(`${label}: gedrückt Δ=${d(down)} nach Klick Δ=${d(after)}`);
    for (const s of [down, after]) for (const x of s.btns) if (Math.abs(x.top - rest.btns[0].top) > 0.01 || x.bottom > s.box.bottom + 0.01) bad++;
  }
  console.log(`${W}×${H}: Kasten ${rest.box.top}–${rest.box.bottom}, Knöpfe ${rest.btns[0].top}–${rest.btns[0].bottom} | ${report.join(' | ')}`);
  await page.close();
}
await browser.close(); server.close();
console.log(bad ? `FEHLER: ${bad} verschobene Knöpfe` : 'OK: Knöpfe bleiben stehen');
process.exit(bad ? 1 : 0);
