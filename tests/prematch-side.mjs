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
    const cards = [...side.querySelectorAll('.pm-scard')].map((el) => [el.className, el.getBoundingClientRect(), el]);
    if (cards.length !== 3) errs.push(`${cards.length} statt 3 Papierkarten`);
    cards.forEach(([n, b, el], i) => {
      if (b.bottom > sb.bottom + 1) errs.push(`${n} ragt unten aus der Spalte`);
      if (i + 1 < cards.length && b.bottom > cards[i + 1][1].top + 1) errs.push(`${n} überlappt ${cards[i + 1][0]}`);
      for (const k of el.querySelectorAll('*')) {
        const kb = k.getBoundingClientRect();
        if (kb.height && kb.bottom > b.bottom + 1 && !k.closest('.pm-about-txt, svg')) { errs.push(`${n}: ${k.className || k.tagName} läuft unten heraus`); break; }
      }
    });
    // Stadttext mit 3 Zeilen passt ohne Bildlauf (Wunsch Pascal 12/2026).
    const at = side.querySelector('.pm-about-txt'), ap = side.querySelector('.pm-about p');
    if (at && ap) {
      const lines = Math.round(ap.getBoundingClientRect().height / parseFloat(getComputedStyle(ap).lineHeight) / (side.getBoundingClientRect().width / side.offsetWidth));
      if (lines <= 3 && at.scrollHeight > at.clientHeight + 1) errs.push(`Stadttext (${lines} Zeilen) scrollt (${at.scrollHeight - at.clientHeight} px)`);
    }
    const mb = side.querySelector('.pm-map')?.getBoundingClientRect();
    if (!mb || mb.height < 150) errs.push(`Karte zu klein (${Math.round(mb?.height ?? 0)} px)`);
    for (const pin of side.querySelectorAll('.pm-pin-ring')) {
      const pb = pin.getBoundingClientRect();
      if (pb.left < mb.left || pb.right > mb.right || pb.top < mb.top || pb.bottom > mb.bottom) errs.push('Ortsnadel außerhalb der Karte');
    }
    return errs;
  });
  if (r.length) { bad++; console.log(`${w}x${h}: ${r.join('; ')}`); } else console.log(`${w}x${h}: ok`);
  await page.locator('.pmw').screenshot({ path: `${out}/prematch-${w}.png` });
}
await browser.close(); server.close();
process.exit(bad ? 1 : 0);
