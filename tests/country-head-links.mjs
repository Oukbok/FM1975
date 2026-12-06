// Länderprofil: Box-Köpfe führen zur vollständigen Seite (Wunsch Pascal 12/2026, DashBox `onTitle`).
// Öffnet Deutschland, klickt jeden verlinkten Kopf der Übersicht und prüft das Ziel (Reiter im Fenster
// bzw. Seite unter Wettbewerbe); die Erklärung öffnet beim Zeigen auf den Kopf (ohne i-Symbol).
//   npm run build && node tests/country-head-links.mjs [ordner]   (SAVE=…, VIEW=1920x1080)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/country-links';
await mkdir(outDir, { recursive: true });
const SAVE = process.env.SAVE || 'public/saves/test-10-jahre.txt';
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await loadSave(page, url(), SAVE);
await closeAll(page);
for (let k = 0; k < 3 && await page.locator('.pm-root').count(); k++) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }

async function openLand(land) {
  await page.evaluate((k) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'cflag'); s.setAttribute('data-country', k); s.setAttribute('width', '30'); s.setAttribute('height', '20');
    s.style.cssText = 'position:fixed;left:0;top:0;z-index:5'; s.id = 'probe-flag';
    document.body.appendChild(s);
  }, land);
  await page.locator('#probe-flag').click({ force: true });
  await page.evaluate(() => document.getElementById('probe-flag')?.remove());
  await page.waitForSelector('.cnx-modal', { timeout: 5000 });
  await page.waitForTimeout(300);
}
const head = (t) => page.locator(`.cnx-modal .dbox > .dxh.dxh-link:has(.dxh-title:text-is("${t}"))`).first();
const activeTab = () => page.locator('.cnx-modal .cmx-tabs .tab.active').innerText();

await openLand('Deutschland');
const n = await page.locator('.cnx-modal .dxh-link').count();
if (n !== 6) errors.push(`Übersicht: ${n} verlinkte Köpfe statt 6`);
// Hover-Bild
await head('Weltrangliste').hover();
await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/1-hover-${W}.png` });
// Erklärung ohne i (Wunsch Pascal 6.12.2026): kein i im Kopf, Hover auf den Kopf öffnet sie sofort
if (await page.locator('.cnx-modal .dbox > .dxh .itip').count()) errors.push('Box-Kopf zeigt noch ein i-Symbol');
await page.mouse.move(5, 5); await page.waitForTimeout(250);
await head('Steckbrief').hover({ position: { x: 60, y: 8 } });
await page.waitForTimeout(120);
if (!await page.locator('.itip-pop').count()) errors.push('Hover auf den Kopf „Steckbrief“ zeigt keine Erklärung');
if (!/Klick:/.test(await page.locator('.itip-pop').first().innerText().catch(() => ''))) errors.push('Erklärung nennt das Ziel des Klicks nicht');
await page.screenshot({ path: `${outDir}/5-kopf-erklaerung-${W}.png` });
if (await activeTab() !== 'Übersicht') errors.push('Hover wechselt den Reiter');
await page.mouse.move(5, 5);

for (const [t, tab] of [['Steckbrief', 'Ligensystem'], ['Meister & Pokal', 'Ligen'], ['Beste Spieler', 'Nationalkader']]) {
  await page.locator('.cnx-modal .cmx-tabs .tab:has-text("Übersicht")').click();
  await page.waitForTimeout(200);
  await head(t).click({ position: { x: 20, y: 8 } });
  await page.waitForTimeout(300);
  const a = await activeTab();
  if (a !== tab) errors.push(`${t}: Reiter ${a} statt ${tab}`);
}
for (const [t, sel, shot] of [['Fünfjahreswertung', '.app-main .sub3-tabs .tab.active:has-text("Fünfjahreswertung")', '2-fuenfjahreswertung'],
  ['Weltrangliste', '.app-main .sub3-tabs .tab.active:has-text("Weltrangliste")', '3-weltrangliste'],
  ['Beste Vereine', '.app-main .dbox', '4-liga']]) {
  if (!await page.locator('.cnx-modal').count()) await openLand('Deutschland');
  await page.locator('.cnx-modal .cmx-tabs .tab:has-text("Übersicht")').click();
  await page.waitForTimeout(200);
  await head(t).click({ position: { x: 20, y: 8 } });
  await page.waitForTimeout(700);
  if (await page.locator('.cnx-modal').count()) errors.push(`${t}: Länderprofil bleibt offen`);
  if (!await page.locator(sel).count()) errors.push(`${t}: Ziel ${sel} nicht gefunden`);
  await page.screenshot({ path: `${outDir}/${shot}-${W}.png` });
}
// Kontinent-Land (Brasilien): Köpfe → Reiter Ligen
await openLand('Brasilien');
for (const t of ['Kontinentalpokal', 'Meister', 'Vereine']) {
  await page.locator('.cnx-modal .cmx-tabs .tab:has-text("Übersicht")').click();
  await page.waitForTimeout(200);
  if (!await head(t).count()) { errors.push(`Brasilien ${t}: Kopf nicht verlinkt`); continue; }
  await head(t).click({ position: { x: 20, y: 8 } });
  await page.waitForTimeout(250);
  if (await activeTab() !== 'Ligen') errors.push(`Brasilien ${t}: Reiter ${await activeTab()} statt Ligen`);
}
await browser.close();
server.close();
console.log(errors.length ? `FEHLER:\n${errors.join('\n')}` : 'OK: alle Box-Köpfe führen zum Ziel');
process.exit(errors.length ? 1 : 0);
