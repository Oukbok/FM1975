// Screenshots der Vorschau „Nächstes Spiel“ in mehreren Größen, mit längstem Wettertext
// (Regen) und langem Stadttext, damit Überlappungen in der rechten Spalte auffallen.
//   npm run test:prematchside  (oder: npm run build && node tests/prematch-side.mjs [ordner])
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { serveDist } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { walkToPrematch } from './prematch-walk.mjs';

const out = process.argv[2] || 'test-output/prematch-side';
mkdirSync(out, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const sizes = [[3840, 2160], [1920, 1080], [1366, 768]];
let bad = 0;
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.setDefaultTimeout(8000);
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(url());
await startNewGame(page);
await walkToPrematch(page, 'Erstes eigenes Spiel', 150, (m) => { console.log('FEHLER: ' + m); process.exit(1); });
// Schlimmster Fall: Regen-Hinweis und langer Stadttext.
await page.evaluate(() => {
  const n = document.querySelector('.pm-wx-n'); if (n) n.textContent = 'Nasser Rasen: mehr Fehler im Aufbau, Fernschüsse und Freistöße werden gefährlicher, auf offenen Plätzen bleiben Zuschauer weg.';
  const l = document.querySelector('.pm-wx-l'); if (l) l.textContent = 'Regen';
  const c = document.querySelector('.pm-about-city'); if (c) c.textContent = 'Wien';
  const p = document.querySelector('.pm-about p'); if (p) p.textContent = 'Wien an der Donau ist die Hauptstadt Österreichs. Stephansdom, Ringstraße, Kaffeehäuser und Musik prägen die Stadt; der Wiener Fußball hat eine lange Tradition.';
});
for (const [w, h] of sizes) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(600);
  // Überlappung: Unterkante jedes Abschnitts der rechten Spalte ≤ Oberkante des nächsten, alles in der Spalte.
  const r = await page.evaluate(() => {
    const side = document.querySelector('.pmw-side'); if (!side) return ['keine Seitenspalte'];
    const sb = side.getBoundingClientRect();
    const errs = [];
    const parts = ['.pm-map', '.pm-city', '.pm-about-txt', '.pm-info'].map((s) => [s, side.querySelector(s)?.getBoundingClientRect()]);
    for (let i = 0; i < parts.length; i++) {
      const [s, b] = parts[i]; if (!b) continue;
      if (b.bottom > sb.bottom + 1) errs.push(`${s} ragt unten aus der Spalte`);
      const nx = parts.slice(i + 1).find(([ns]) => ns !== '.pm-about-txt' || s !== '.pm-city');
      if (nx?.[1] && b.bottom > nx[1].top + 1 && !(s === '.pm-city' && nx[0] === '.pm-about-txt')) errs.push(`${s} überlappt ${nx[0]}`);
    }
    for (const el of side.querySelectorAll('.pm-info section, .pm-weather')) if (el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY === 'visible') errs.push('Wetter/Zuschauer läuft über');
    return errs;
  });
  if (r.length) { bad++; console.log(`${w}x${h}: ${r.join('; ')}`); } else console.log(`${w}x${h}: ok`);
  await page.locator('.pmw').screenshot({ path: `${out}/prematch-${w}.png` });
}
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
