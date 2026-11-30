// Spielstart Schritt 3 „Epoche“: feste Plätze prüfen (Pascal 30.11.). Schaltet alle Startjahre 1975…2025 durch
// und misst bei 1920×1080 und 1366×768, dass sich kein Bereich verschiebt (Bounding Boxes identisch) und
// sich nichts überlappt. Braucht dist/ (npm run build).
//   node tests/epoch-layout-check.mjs [ausgabeordner]
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { fillCharacter, NG_NEXT } from './newgame-flow.mjs';

const out = process.argv[2] || 'test-output/epoch-layout';
await mkdir(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const fails = [];
const SHOT_YEARS = [1980, 1990];

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => fails.push(`${w}: JS ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(url);
  await page.click('text=Neues Spiel');
  await fillCharacter(page);
  await page.click(NG_NEXT);
  await page.waitForSelector('.ng-rcards');
  await page.click(NG_NEXT);
  await page.waitForSelector('.ng-epoch');
  await page.waitForTimeout(700); // Einblende-Animation des Schritts abwarten
  let base = null;
  for (let y = 1975; y <= 2025; y++) {
    await page.locator('.ng-year-range').fill(String(y));
    await page.waitForTimeout(40);
    const m = await page.evaluate(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); };
      const q = (s) => [...document.querySelectorAll(s)];
      const leaves = {
        label: q('.ng-epoch-label'), minus: q('.ng-year .ng-btn:first-child'), num: q('.ng-year-num'), plus: q('.ng-year .ng-btn:last-child'),
        sub: q('.ng-year-sub'), range: q('.ng-year-range'), stops: q('.ng-stops'), text: q('.ng-epoch-text'),
        head: q('.ng-epoch-side .ng-h-row'), rule: q('.ng-rule'), head2: q('.ng-epoch-side .ng-h-gap'), coming: q('.ng-coming > li'),
      };
      const boxes = {};
      for (const [k, els] of Object.entries(leaves)) els.forEach((el, i) => { boxes[els.length > 1 ? `${k}${i}` : k] = box(el); });
      const panels = { art: box(document.querySelector('.ng-epoch-art')), hero: box(document.querySelector('.ng-epoch-hero')), side: box(document.querySelector('.ng-epoch-side')) };
      const overflow = [...document.querySelectorAll('.ng-year-num, .ng-rule b, .ng-rule span, .ng-coming span')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').length;
      return { boxes, panels, overflow, rules: q('.ng-rule:not(.empty)').length, coming: q('.ng-coming li:not(.empty):not(.note)').length };
    });
    const all = { ...m.boxes, ...m.panels };
    if (!base) base = all;
    for (const k of Object.keys(base)) if (JSON.stringify(base[k]) !== JSON.stringify(all[k])) fails.push(`${w} ${y}: ${k} verschoben ${base[k]} → ${all[k]}`);
    const ks = Object.keys(m.boxes);
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
      const [ax, ay, aw, ah] = m.boxes[ks[i]], [bx, by, bw, bh] = m.boxes[ks[j]];
      if (ax < bx + bw - 0.5 && bx < ax + aw - 0.5 && ay < by + bh - 0.5 && by < ay + ah - 0.5) fails.push(`${w} ${y}: ${ks[i]} überlappt ${ks[j]}`);
    }
    // Alles innerhalb der Flächen
    const inside = (b, p) => b[0] >= p[0] - 0.5 && b[1] >= p[1] - 0.5 && b[0] + b[2] <= p[0] + p[2] + 0.5 && b[1] + b[3] <= p[1] + p[3] + 0.5;
    for (const k of ['label', 'minus', 'num', 'plus', 'sub']) if (!inside(m.boxes[k], m.panels.art)) fails.push(`${w} ${y}: ${k} ragt aus dem Bild`);
    for (const k of ks) if (!inside(m.boxes[k], m.panels.hero) && !inside(m.boxes[k], m.panels.side)) fails.push(`${w} ${y}: ${k} ragt aus der Fläche`);
    if (m.overflow) fails.push(`${w} ${y}: ${m.overflow} Texte laufen über`);
    if (y === 1975) console.log(`${w}×${h}: Regeln ${m.rules}/8, Erwartet ${m.coming}/4, Seite ${m.panels.side}, letzte Zeile ${m.boxes.coming3}`);
    if (SHOT_YEARS.includes(y)) await page.screenshot({ path: `${out}/${w}x${h}_${y}.png` });
  }
  await page.close();
}
await browser.close();
server.close();
console.log(fails.length ? `FEHLER (${fails.length}):\n${[...new Set(fails)].slice(0, 40).join('\n')}` : 'Epoche: 51 Jahre × 2 Größen – keine Verschiebung, keine Überlappung.');
process.exit(fails.length ? 1 : 0);
