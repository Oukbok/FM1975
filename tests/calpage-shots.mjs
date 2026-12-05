// Screenshots der Kalenderseite (Zentrale › Kalender): Raster und Liste, aktueller Monat
// und Folgemonate, Planungs-Popups, 1920×1080 + 1366×768; prüft Klick → Seite und dass der Ringblock nicht wächst.
//   npm run build && node tests/calpage-shots.mjs [ordner] [präfix]   (SAVE=…, Standard Vorlage „Test 10 Jahre“)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/kalender';
const prefix = process.argv[3] || 'kal';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const browser = await chromium.launch();
const errors = [];
for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${w}: JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.addInitScript(() => { try { localStorage.removeItem('fm1975.calendarMode'); } catch { /* */ } });
  await loadSave(page, url(), process.env.SAVE || 'public/saves/test-10-jahre.txt');
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
  await page.locator('.tn-sub-item:has-text("Kalender")').first().click();
  await page.waitForSelector('.calx-grid');
  const box = () => page.evaluate(() => { const b = document.querySelector('.calx-ring'); const r = b?.getBoundingClientRect(); return r ? `${Math.round(r.width)}×${Math.round(r.height)}` : ''; });
  const size0 = await box();
  const shot = async (n) => { await page.waitForTimeout(250); await page.screenshot({ path: `${outDir}/${prefix}_${w}_${n}.png` }); };
  await shot('raster');
  await page.locator('.seg3 > button:has-text("Liste")').click();
  await page.waitForSelector('.calm-list, .calx-sheet .empty, .calx-sheet .dempty', { timeout: 3000 }).catch(() => {});
  if (await box() !== size0) errors.push(`${w}: Ringblock ändert die Größe Raster → Liste (${size0} → ${await box()})`);
  await shot('liste');
  for (let m = 1; m <= 2; m++) { await page.locator('button[aria-label="Folgemonat"]').click(); await shot(`liste_plus${m}`); }
  await page.locator('.seg3 > button:has-text("Raster")').click();
  await shot('raster_plus2');
  // Planen: jede der vier Boxen öffnet ihr Popup (feste Größe, Termin wählen)
  await page.locator('.calx-ring .b3:has-text("Heute")').click().catch(() => {});
  for (const k of ['camp', 'teambuilding', 'friendly', 'indoor']) {
    const btn = page.locator(`.calx-box-${k} .calx-foot .b3-primary`);
    if (await btn.isDisabled()) { console.log(`${w}: Box ${k} gesperrt`); continue; }
    await btn.click();
    await page.waitForSelector('.cpl-modal');
    const size = () => page.evaluate(() => { const r = document.querySelector('.cpl-modal').getBoundingClientRect(); return `${Math.round(r.width)}×${Math.round(r.height)}`; });
    await page.waitForTimeout(700);
    const m0 = await size();
    await shot(`popup_${k}`);
    if (k === 'camp') await page.locator('.cpl-dest:not([disabled])').first().click();
    const day = page.locator('.cpd-pick').nth(3);
    if (k !== 'indoor' && await day.count()) { await day.click(); await shot(`popup_${k}_gewaehlt`); }
    const m1 = await size();
    if (m0 !== m1) errors.push(`${w}: Popup ${k} ändert die Größe (${m0} → ${m1})`);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.cpl-modal', { state: 'detached' });
  }
  // Einplanen und Stornieren (Teambuilding), Buchen (Trainingslager)
  if (w === 1920) {
    await page.locator('.calx-box-teambuilding .calx-foot .b3-primary').click();
    await page.locator('.cpd-pick').nth(3).click();
    await page.locator('.cpl-foot .b3-primary').click();
    await page.waitForSelector('.cpl-modal', { state: 'detached' });
    const stornoBtn = page.locator('.calx-box-teambuilding .b3:has-text("Stornieren")');
    if (!await stornoBtn.count()) errors.push(`${w}: Teambuilding nach dem Einplanen nicht in der Box`);
    else { await stornoBtn.first().click(); if (await stornoBtn.count()) errors.push(`${w}: Storno ohne Wirkung`); }
    const camp = page.locator('.calx-box-camp .calx-foot .b3-primary');
    if (!await camp.isDisabled()) {
      await camp.click();
      await page.locator('.cpl-dest:not([disabled])').first().click();
      await page.locator('.cpd-pick').nth(3).click();
      await page.locator('.cpl-foot .b3-primary:has-text("Buchen")').click();
      await page.waitForSelector('.cpl-modal', { state: 'detached' }).catch(() => errors.push(`${w}: Buchen schließt das Fenster nicht`));
      await shot('gebucht');
      if (!await page.locator('.calx-box-camp .b3:has-text("Ansehen")').count()) errors.push(`${w}: gebuchtes Lager fehlt in der Box`);
    }
  }
  // Klick auf einen Termin → Seite
  await page.locator('.seg3 > button:has-text("Liste")').click();
  const row = page.locator('.calm-row.clickable').first();
  if (await row.count()) {
    const label = (await row.innerText()).replace(/\s+/g, ' ').slice(0, 60);
    await row.click();
    await page.waitForTimeout(400);
    const active = await page.locator('.tn-sub-item.active').first().innerText().catch(() => '?');
    console.log(`${w}: Klick „${label}“ → ${active}`);
    if (await page.locator('.calm-list').count()) errors.push(`${w}: Klick auf Termin bleibt auf dem Kalender`);
  }
  await page.close();
}
await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
process.exit(errors.length ? 1 : 0);
