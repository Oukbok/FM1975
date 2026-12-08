// Screenshots Spielbericht „Stadionfoto“ (views/matchday/report/StadiumReport.tsx):
// bis zum nächsten eigenen Spiel, „Simulieren“, Bericht in 1920×1080 und 1366×768
// (Reiter Statistik/Aufstellungen/Einzelwerte, Ticker-Reiter Highlights/Tore),
// danach ein älteres Spiel aus Aufstellung › Spielplan (ohne Ticker: Spielereignisse).
//   npm run build && node tests/report-shots.mjs [ordner]   (SAVE=… Standard: neues Spiel)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { walkToPrematch } from './prematch-walk.mjs';
import { faceClips } from './face-clip-probe.mjs';

const outDir = process.argv[2] || 'test-output/report';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
if (process.env.SAVE) await loadSave(page, url(), process.env.SAVE);
else { await page.goto(url()); await startNewGame(page); }

const shot = (n) => page.screenshot({ path: `${outDir}/${n}.png` });
const size = async () => page.locator('.mrs').first().evaluate((el) => `${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`);
/** Ticker | Tabelle am Raster der Torkarten (Wunsch Pascal 12/2026): Lücke = Kartenlücke, Tabelle beginnt an der 3. Kartenspalte. */
const alignTable = () => page.evaluate(() => {
  const q = (s) => document.querySelector(s)?.getBoundingClientRect();
  const goals = q('.mrs-goals'), tk = q('.mrs-feed .tm-ticker'), tb = q('.mrs-feed .mrs-table');
  if (!goals || !tk || !tb) return { msg: 'keine Tabelle', bad: false };
  const cards = [...document.querySelectorAll('.mrs-gcs > .mrs-gc')].map((e) => e.getBoundingClientRect());
  const gap = tb.left - tk.right;
  const cardGap = cards.length > 1 && cards[0].width < goals.width / 2 ? cards[1].left - cards[0].right : gap;
  const cw = (goals.width - 2 * cardGap) / 3;
  const want = goals.left + 2 * (cw + cardGap);
  const d = Math.max(Math.abs(tb.left - want), Math.abs(gap - cardGap), Math.abs(tb.right - goals.right));
  return { msg: `Tabelle links ${tb.left.toFixed(1)} (soll ${want.toFixed(1)}), Lücke ${gap.toFixed(1)} / Karten ${cardGap.toFixed(1)}`, bad: d > 1.5 };
});
/** Bericht eines gespielten Spiels aus Aufstellung › Spielplan öffnen (nth = welcher „Bericht“). */
async function fromFixtures(name, nth = 0) {
  await page.keyboard.press('Escape').catch(() => {});
  await page.locator('.hd-nav-item:has-text("Aufstellung")').click();
  await page.locator('.tn-sub-item:has-text("Spielplan")').click();
  await page.waitForTimeout(600);
  const all = page.locator('.app-main :is(.fxp-rep, .dchip):has-text("Bericht")');
  const b = nth < 0 ? all.last() : all.nth(nth);
  if (!(await b.isVisible().catch(() => false))) { console.log(`${name}: kein Bericht im Spielplan`); return; }
  await b.click();
  await page.waitForSelector('.mrs', { timeout: 8000 });
  await page.waitForTimeout(500);
  console.log(`${name}: ${(await page.locator('.mrs-tags .on').isVisible()) ? 'Ticker-Bericht' : 'Spielereignisse'}, Flaggen ${await page.locator('.mrs .cflag').count()}`);
  await shot(name);
  await page.locator('.mrs-close').first().click();
  await page.waitForTimeout(300);
}
if (process.env.SAVE) await fromFixtures('00_alt_spielplan');
// COMP=Europa|Pokal: so lange eigene Spiele simulieren (höchstens 15), bis der Wettbewerb passt.
const want = process.env.COMP ? new RegExp(process.env.COMP, 'i') : null;
for (let n = 0; ; n++) {
  await walkToPrematch(page, 'Nächstes eigenes Spiel', 200);
  await page.click('.pm-go-btn:has-text("Simulieren")');
  await page.waitForSelector('.mrs', { timeout: 15000 });
  await page.waitForTimeout(700);
  const comp = await page.locator('.mrs-c').first().innerText().catch(() => '');
  if (!want || want.test(comp) || n >= 14) { console.log(`Bericht: ${comp.replace(/\s+/g, ' ')}`); break; }
  await page.locator('.mrs-close').first().click();
  await page.waitForTimeout(300);
}
const isNew = await page.locator('.mrs-tags .on').isVisible();
console.log(isNew ? 'Neuer Bericht (Ticker)' : 'Spielereignisse (ohne Ticker)');
const sizes = [await size()];
await shot('01_bericht');
// Spieler des Spiels: Kopf nie abgeschnitten (4K, 1920, 1366)
for (const [w, h] of [[3840, 2160], [1366, 768], [1920, 1080]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(400);
  const bad = await faceClips(page, '.mrs');
  console.log(`Köpfe ${w}×${h}: ${bad.length ? bad.join('; ') : 'nicht abgeschnitten'}`);
  if (bad.length) errors.push(`Kopf abgeschnitten ${w}×${h}: ${bad.join('; ')}`);
  const al = await alignTable();
  console.log(`Raster Ticker|Tabelle ${w}×${h}: ${al.msg}`);
  if (al.bad) errors.push(`Tabelle nicht am Kartenraster ${w}×${h}: ${al.msg}`);
  if (w !== 1920) await page.locator('.mrs-potm').screenshot({ path: `${outDir}/01_potm_${w}.png` });
}
await page.locator('.mrs-potm').screenshot({ path: `${outDir}/01_potm_1920.png` });
if (isNew) {
  const lines = await page.locator('.mrs .tm-tk-row').count();
  console.log(`Ticker-Szenen: ${lines}, Flaggen: ${await page.locator('.mrs .cflag').count()}`);
  await page.click('.mrs-tabs button:has-text("Aufstellungen")');
  sizes.push(await size());
  await page.click('.mrs .tm-ticker .tm-tabs button:has-text("Highlights")');
  await page.waitForTimeout(300);
  await shot('02_aufstellungen_highlights');
  await page.click('.mrs-tabs button:has-text("Einzelwerte")').catch(() => {});
  await page.click('.mrs .tm-ticker .tm-tabs button:has-text("Tore")');
  sizes.push(await size());
  await page.waitForTimeout(300);
  await shot('03_einzelwerte_tore');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.click('.mrs-tabs button:has-text("Statistik")');
  await page.click('.mrs .tm-ticker .tm-tabs button:has-text("Alles")');
  await page.waitForTimeout(500);
  await shot('04_bericht_1366');
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(300);
}
// Knopf „Weiter“ unten rechts: schließt den Bericht und lässt die Zeit laufen (Kopfleiste zeigt „Pause“).
const next = page.locator('.mrs-foot .hd-continue');
if (await next.isVisible().catch(() => false)) {
  await next.click();
  await page.waitForTimeout(400);
  const closed = !(await page.locator('.mrs').isVisible().catch(() => false));
  const lbl = (await page.locator('.hd-right > .hd-continue .hd-continue-lbl').first().innerText().catch(() => '')).trim();
  console.log(`Weiter im Bericht: Bericht ${closed ? 'zu' : 'NOCH OFFEN'}, Kopfleiste „${lbl}“`);
  if (!closed) errors.push('Weiter schließt den Bericht nicht');
  if (/pause/i.test(lbl)) await page.locator('.hd-right > .hd-continue').first().click();
  await page.waitForTimeout(600);
} else console.log('Weiter im Bericht: nicht sichtbar');
// Danach aus dem Spielplan: das eben simulierte Spiel hat den Ticker gespeichert
await page.locator('.mrs-close').first().click().catch(() => {});
await page.waitForTimeout(400);
await fromFixtures('05_spielplan_letztes', -1);
console.log(`Fenstergröße je Reiter: ${sizes.join(', ')}${new Set(sizes).size > 1 ? ' – ÄNDERT SICH' : ' (fest)'}`);
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);
