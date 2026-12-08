// Screenshots der Kalenderseite (Zentrale › Kalender): Raster und Liste, aktueller Monat
// und Folgemonate, zehn Planungs-Kacheln samt Popups, 1920×1080 + 1366×768; prüft Klick → Seite und dass der Ringblock nicht wächst.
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
  // Planen: jede der zehn Kacheln öffnet ihr Popup (feste Größe, Termin wählen)
  await page.locator('.calx-ring .b3:has-text("Heute")').click().catch(() => {});
  const KINDS = ['friendly', 'camp', 'teambuilding', 'benefit', 'farewell', 'youthday', 'sponsorday', 'fanvisit', 'tour', 'xmas'];
  if (await page.locator('.pl8-tile').count() !== 10) errors.push(`${w}: nicht zehn Kacheln`);
  const size = () => page.evaluate(() => { const r = document.querySelector('.cpl-modal').getBoundingClientRect(); return `${Math.round(r.width)}×${Math.round(r.height)}`; });
  for (const k of KINDS) {
    const btn = page.locator(`.pl8-tile-${k} .pl8-tb .b3:last-child`);
    if (await btn.isDisabled()) {
      console.log(`${w}: Kachel ${k} gesperrt`);
      if (k === 'farewell') {
        const r = await page.locator('.pl8-tile-farewell').boundingBox();
        await page.mouse.move(r.x + r.width / 2, r.y + r.height / 3); await page.mouse.move(r.x + r.width / 2 + 4, r.y + r.height / 3 + 2);
        await page.waitForSelector('.pl8-tip', { timeout: 4000 }).catch(() => errors.push(`${w}: Abschiedsspiel ohne Erklärung`));
        await shot('tip_farewell');
        await page.mouse.move(5, 5);
      }
      continue;
    }
    if ((await btn.innerText()).includes('Ansehen')) continue; // gebuchtes Lager → Seite Trainingslager
    await btn.click();
    await page.waitForSelector('.cpl-modal');
    await page.waitForTimeout(700);
    const m0 = await size();
    await shot(`popup_${k}`);
    if (k === 'camp') {
      const day = page.locator('.cpd-pick').nth(3);
      if (await day.count()) await day.click();
      for (let st = 1; st <= 6; st++) {
        const next = page.locator('.cpl-foot .b3-primary:has-text("Weiter")');
        if (!await next.count() || await next.isDisabled()) {
          if (st === 2 && await page.locator('.pl8-dc:not([disabled])').count()) { await page.locator('.pl8-dc:not([disabled])').first().click(); }
          else if (await page.locator('.cpl-stepbody .pl8-pick, .pl8-stepbody .pl8-pick').count()) { await page.locator('.pl8-stepbody .pl8-pick:not([disabled])').first().click(); }
        }
        if (!await next.count() || await next.isDisabled()) { const why = await page.locator('.cpl-sum i').innerText().catch(() => ''); console.log(`${w}: Lager Schritt ${st} gesperrt: ${why}`); break; }
        await next.click();
        if (st === 1 && await page.locator('.pl8-dc:not([disabled])').count()) await page.locator('.pl8-dc:not([disabled])').first().click();
        if (st === 2 && await page.locator('.pl8-stepbody .pl8-pick:not([disabled])').count()) await page.locator('.pl8-stepbody .pl8-pick:not([disabled])').first().click();
        await shot(`popup_camp_s${st + 1}`);
      }
    } else {
      if (k === 'friendly') await page.locator('.pl8-opp').nth(1).click().catch(() => {});
      if (k === 'fanvisit') for (let i = 0; i < 3; i++) await page.locator('.pl8-pr.chk').nth(i).click().catch(() => {});
      const day = page.locator('.cpd-pick').nth(3);
      if (await day.count()) { await day.click(); await shot(`popup_${k}_gewaehlt`); }
    }
    const m1 = await size();
    if (m0 !== m1) errors.push(`${w}: Popup ${k} ändert die Größe (${m0} → ${m1})`);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.cpl-modal', { state: 'detached' });
  }
  // Einplanen und Stornieren (Teambuilding)
  if (w === 1920) {
    await page.locator('.pl8-tile-teambuilding .pl8-tb .b3:last-child').click();
    await page.locator('.cpd-pick').nth(3).click();
    await page.locator('.cpl-foot .b3-primary').click();
    await page.waitForSelector('.cpl-modal', { state: 'detached' }).catch(() => errors.push(`${w}: Einplanen schließt das Fenster nicht`));
    await shot('geplant');
    const stornoBtn = page.locator('.pl8-tile-teambuilding .b3:has-text("Stornieren")');
    if (!await stornoBtn.count()) errors.push(`${w}: Teambuilding nach dem Einplanen nicht in der Kachel`);
    else { await stornoBtn.first().click(); if (await stornoBtn.count()) errors.push(`${w}: Storno ohne Wirkung`); }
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
