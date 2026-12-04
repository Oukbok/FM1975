// Newscenter-Geräterahmen (Zentrale ab 1980): je Epoche 1980–2020 und Größe 1366/1920/3840 prüfen, dass
// die helle Bildschirmfläche das durchsichtige Loch im Rahmenbild ganz abdeckt (kein Holz sichtbar) und
// Bild und Box dasselbe Seitenverhältnis haben. Epoche wird per data-frame umgeschaltet (Vorlage 10 Jahre).
//   npm run build && node tests/frames-shots.mjs [ordner]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
const out = process.argv[2] || 'test-output/frames'; await mkdir(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); } }).listen(0);
const raw = await readFile('public/saves/test-10-jahre.txt', 'utf8');
const browser = await chromium.launch();
const errors = [];
for (const [w, h] of [[1366, 768], [1920, 1080], [3840, 2160]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(2500);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
  await page.waitForTimeout(800);
  for (const y of ['1980', '1990', '2000', '2010', '2020']) {
    const r = await page.evaluate(async (y) => {
      const slot = document.querySelector('.dz-news-slot'), news = document.querySelector('.dz-news');
      if (!slot) return { err: 'kein Slot' };
      slot.dataset.frame = y; news.dataset.frame = y;
      await new Promise((r) => setTimeout(r, 300));
      // Bild laden und Loch (durchsichtige Fläche) im Bild messen
      const url = getComputedStyle(news, '::after').backgroundImage.slice(5, -2);
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
      const tr = (x, yy) => d[(yy * W + x) * 4 + 3] < 250;
      let l = W >> 1, rr = W >> 1, t = H >> 1, b = H >> 1; const cy = H >> 1, cx = W >> 1;
      while (l > 0 && tr(l - 1, cy)) l--; while (rr < W - 1 && tr(rr + 1, cy)) rr++;
      while (t > 0 && tr(cx, t - 1)) t--; while (b < H - 1 && tr(cx, b + 1)) b++;
      const nb = news.getBoundingClientRect(), k = nb.width / W;
      const hole = { l: nb.left + l * k, r: nb.left + (rr + 1) * k, t: nb.top + t * k, b: nb.top + (b + 1) * k };
      const cs = getComputedStyle(news, '::before');
      const s = nb.width / news.offsetWidth; const sc = { l: nb.left + s * parseFloat(cs.left), t: nb.top + s * parseFloat(cs.top) }; sc.r = sc.l + s * parseFloat(cs.width); sc.b = sc.t + s * parseFloat(cs.height);
      const arImg = W / H, arBox = nb.width / nb.height;
      return { img: `${W}x${H}`, url: url.split('/').pop(), arImg: arImg.toFixed(4), arBox: arBox.toFixed(4),
        uncovered: { l: +(sc.l - hole.l).toFixed(1), t: +(sc.t - hole.t).toFixed(1), r: +(hole.r - sc.r).toFixed(1), b: +(hole.b - sc.b).toFixed(1) } };
    }, y);
    await page.waitForTimeout(200);
    const el = page.locator('.dz-news');
    await el.screenshot({ path: `${out}/${y}_${w}.png` });
    console.log(w, y, JSON.stringify(r));
    if (r.err) errors.push(`${w} ${y}: ${r.err}`);
    else { for (const [s, v] of Object.entries(r.uncovered)) if (v > 0) errors.push(`${w} ${y}: Bildschirmfläche ${s} ${v}px nicht abgedeckt`);
      if (Math.abs(r.arImg - r.arBox) > 0.01) errors.push(`${w} ${y}: Seitenverhältnis Bild ${r.arImg} ≠ Box ${r.arBox}`); }
  }
  await page.close();
}
await browser.close(); server.close();
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
