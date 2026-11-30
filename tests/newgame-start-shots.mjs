// Zusatz-Screenshots zum neuen Spielstart (Wunsch Pascal 11/2026): Epoche 2027, Land DDR 1982, Saison-Auftakt
// nach dem Start (Schlagzeile der Saison getrennt vom Verein, Eckdaten ohne Pillen) bei 1920×1080 und 1366×768.
//   npm run build && node tests/newgame-start-shots.mjs [ordner]
// Prüft: kein waagerechter Überlauf im Assistenten, keine Kapselformen (border-radius ≥ 999px) in .ng-root/.si-stage.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const out = process.argv[2] || 'test-output/newgame-start';
await mkdir(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const errors = [];
const pills = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} *`)]
  .filter((e) => { const r = parseFloat(getComputedStyle(e).borderTopLeftRadius); const b = e.getBoundingClientRect(); return r >= 999 || (b.width > b.height * 2.2 && r >= b.height / 2 - 0.5 && b.height > 14); })
  .map((e) => `${e.className}`).slice(0, 5), sel);
const overflow = (page) => page.evaluate(() => { const r = document.querySelector('.ng-root'); return r ? r.scrollWidth > r.clientWidth + 1 : false; });
const runs = [
  { w: 1920, h: 1080, year: 2027, tag: '2027' },
  { w: 1366, h: 768, year: 1982, country: 'gdr', tag: 'ddr1982' },
  { w: 1366, h: 768, year: 2027, tag: '2027' },
];
for (const r of runs) {
  const page = await browser.newPage({ viewport: { width: r.w, height: r.h } });
  page.on('pageerror', (e) => errors.push(`${r.w} ${r.tag}: ${e.message}`));
  await page.goto(url);
  await startNewGame(page, {
    year: r.year, country: r.country, keepBriefing: true,
    shots: async (n) => {
      if (await overflow(page)) errors.push(`${r.w} ${r.tag} ${n}: waagerechter Überlauf`);
      const p = await pills(page, '.ng-root');
      if (p.length) errors.push(`${r.w} ${r.tag} ${n}: Kapselformen ${p.join(' | ')}`);
      if (['3_epoche', '4_land', '5_verein'].includes(n)) await page.screenshot({ path: `${out}/${r.w}x${r.h}_${r.tag}_${n}.png` });
    },
  });
  // Saison-Auftakt: warten, bis Verein und Eckdaten eingeblendet sind.
  const intro = await page.locator('.si-stage').waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
  if (intro) {
    await page.waitForTimeout(4600);
    await page.screenshot({ path: `${out}/${r.w}x${r.h}_${r.tag}_intro.png` });
    const p = await pills(page, '.si-stage');
    if (p.length) errors.push(`${r.w} ${r.tag} Auftakt: Kapselformen ${p.join(' | ')}`);
  } else errors.push(`${r.w} ${r.tag}: keine Auftakt-Animation`);
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
process.exit(errors.length ? 1 : 0);
