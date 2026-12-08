// Screenshots Sommertournee + Weihnachtsfeier (Kalender › Planen, Popups, Ergebnis-Fenster).
//   node scripts/run-ts.mjs tests/trips-prep.ts test-output/trips && npm run build && node tests/trips-shots.mjs [ordner]
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave } from './popup-probe.mjs';

const dir = process.argv[2] || 'test-output/trips';
const src = process.env.SRC || 'test-output/trips';
const W = Number(process.env.W || 1920), H = Number(process.env.H || 1080);
await mkdir(dir, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const errors = [];

async function open(file) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DSF || 1) });
  page.on('pageerror', (e) => errors.push(`${file}: JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await loadSave(page, url(), `${src}/${file}`);
  return page;
}
async function clearPopups(page, keep) {
  await page.waitForTimeout(2000);
  for (let i = 0; i < 12; i++) {
    if (await page.locator('.pm-root').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); continue; }
    if (keep && await page.locator(keep).count()) return;
    const b = page.locator('.bf-continue, .modal-overlay .modal-close, button:has-text("Verstanden"), button:has-text("Schließen")').first();
    if (!await b.count()) return;
    await b.click({ timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(300);
  }
}
async function calendar(page) {
  await clearPopups(page);
  await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
  await page.locator('.tn-sub-item:has-text("Kalender")').first().click();
  await page.waitForSelector('.pl8-grid');
  await page.waitForTimeout(400);
}
const shot = async (page, n) => { await page.waitForTimeout(300); await page.screenshot({ path: `${dir}/${n}.png` }); };

async function popup(file, kind, n, pickIdx) {
  const page = await open(file);
  await calendar(page);
  if (await page.locator('.pl8-tile').count() !== 10) errors.push(`${file}: nicht zehn Kacheln`);
  await shot(page, `${n}-kacheln`);
  const btn = page.locator(`.pl8-tile-${kind} .pl8-tb .b3:last-child`);
  if (await btn.isDisabled()) { errors.push(`${file}: Kachel ${kind} gesperrt`); await page.close(); return; }
  await btn.click();
  await page.waitForSelector('.cpl-modal');
  const size = () => page.evaluate(() => { const r = document.querySelector('.cpl-modal').getBoundingClientRect(); return `${Math.round(r.width)}×${Math.round(r.height)}`; });
  await page.waitForTimeout(700);
  const s0 = await size();
  if (pickIdx != null) await page.locator('.cpl-left .pl8-pick').nth(pickIdx).click();
  if (kind === 'xmas') await page.locator('.cpl-left .chk:has-text("Sponsoren")').click();
  const day = page.locator('.cpd-pick').first();
  if (await day.count()) await day.click();
  await shot(page, `${n}-popup`);
  if (await size() !== s0) errors.push(`${file}: Popup ändert die Größe (${s0} → ${await size()})`);
  const over = await page.evaluate(() => [...document.querySelectorAll('.cpl-modal *')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth > 0).length);
  if (over) console.log(`${file}: ${over} Elemente mit Überlauf (nur Hinweis)`);
  await page.close();
}
async function result(file, n) {
  const page = await open(file);
  await clearPopups(page, '.cpl-result');
  if (!await page.locator('.cpl-result').count()) { errors.push(`${file}: kein Ergebnis-Fenster`); await shot(page, `${n}-ohne`); }
  else await shot(page, `${n}-ergebnis`);
  await page.close();
}

await popup('trips-1975-07.txt', 'tour', '1-tour-1975', 3);
await result('trips-1975-07-tourdone.txt', '2-tour-1975');
await popup('trips-2017-07.txt', 'tour', '3-tour-2017', null);
await result('trips-2017-07-tourdone.txt', '4-tour-2017');
await popup('trips-1975-11.txt', 'xmas', '5-xmas-1975', 1);
await result('trips-1975-12-xmasdone.txt', '6-xmas-1975');
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
process.exit(errors.length ? 1 : 0);
