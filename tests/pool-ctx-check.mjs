// Prüfung Spielerpool (Transfermarkt › Spielerpool, views/transfers/MarketTable.tsx):
// Rechtsklick auf eine Zeile öffnet das Spieler-Menü mit Einträgen – in jedem Reiter (auch Jugend =
// Weltjugend `wy…`); Strg-Klick auf mehrere Zeilen → Leiste „n scouten“ und Rechtsklick → Gruppenmenü
// „n Spieler scouten …“ → Scouting-Fenster mit n Spielern.
//   npm run build && node tests/pool-ctx-check.mjs        (SAVE=…, VIEW=1366x768)
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const { server, url } = serveDist();
const SAVE = process.env.SAVE || 'public/saves/test-50-jahre.txt';
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), SAVE);
await closeAll(page);
await page.locator('.hd-nav-item:has-text("Transfermarkt")').first().click();
await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Spielerpool")').first().click();
await page.waitForTimeout(800);

const rows = () => page.locator('.app-main table.pl-table tbody tr');
const menuItems = () => page.locator('.pcm-layer button, .pcm-layer [role="menuitem"]');
const tabSel = ".app-main .sub3-tabs [role=tab]";
const tabs = (await page.locator(tabSel).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
const tabNames = tabs.length ? tabs : ['(ohne Reiter)'];
const openTab = async (i) => { if (tabs.length) { await page.locator(tabSel).nth(i).click(); await page.waitForTimeout(700); } };
for (let ti = 0; ti < tabNames.length; ti++) {
  const t = tabNames[ti];
  await openTab(ti);
  const n = await rows().count();
  if (!n) { console.log(`Reiter ${t.replace(/\s+/g, ' ')}: keine Zeilen`); continue; }
  const pid = await rows().nth(0).getAttribute('data-pid');
  await rows().nth(0).locator('td').nth(3).click({ button: 'right' });
  await page.waitForTimeout(250);
  const k = await menuItems().count();
  const labels = (await menuItems().allInnerTexts()).map((x) => x.trim()).join(' | ');
  console.log(`Reiter ${t.replace(/\s+/g, ' ')}: ${n} Zeilen, ${pid}: Menü ${k} Einträge – ${labels.slice(0, 160)}`);
  if (!k) errors.push(`Reiter ${t}: Rechtsklick auf ${pid} ohne Menü`);
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  await page.waitForTimeout(150);
}
// Weltjugend (`wy…`): vorher leeres Menü (PlayerContextMenu kannte nur `wp…`)
{
  const ji = tabNames.findIndex((x) => /jugend/i.test(x));
  if (ji >= 0) await openTab(ji);
  // jüngste zuerst (Weltjugend 15–18 steht nach Marktwert weit hinten)
  for (let k = 0; k < 2; k++) { await page.locator('.app-main th.mk-sort:has-text("Alter")').first().click(); await page.waitForTimeout(500); }
  let wy = page.locator('.app-main tr[data-pid^="wy"]');
  for (let k = 0; k < 6 && !(await wy.count()); k++) {
    const next = page.locator('.app-main button[aria-label="Nächste Seite"]');
    if (!(await next.count()) || await next.isDisabled()) break;
    await next.click(); await page.waitForTimeout(500);
  }
  if (await wy.count()) {
    const pid = await wy.first().getAttribute('data-pid');
    await wy.first().locator('td').nth(3).click({ button: 'right' });
    await page.waitForTimeout(250);
    const labels = (await menuItems().allInnerTexts()).map((x) => x.trim());
    console.log(`Weltjugend ${pid}: Menü ${labels.length} Einträge – ${labels.join(' | ')}`);
    if (!labels.some((l) => /Scout/.test(l))) errors.push(`Weltjugend ${pid}: Menü ohne Scouting`);
    await page.keyboard.press('Escape'); await page.mouse.click(5, 5); await page.waitForTimeout(150);
    const ids = await page.locator('.app-main tr[data-pid^="wy"]').evaluateAll((els) => els.slice(0, 3).map((e) => e.getAttribute('data-pid')));
    if (ids.length >= 2) {
      for (const id of ids) await page.locator(`.app-main tr[data-pid="${id}"]`).locator('td').nth(2).click({ modifiers: ['Control'] });
      await page.waitForTimeout(200);
      const bt = (await page.locator('.mk-bulk button').first().innerText().catch(() => '')).trim();
      console.log(`  Weltjugend angehakt ${ids.length}: Leiste „${bt}“`);
      if (!bt.startsWith(`${ids.length} scouten`) || await page.locator('.mk-bulk button').first().isDisabled()) errors.push(`Weltjugend: Leiste „${bt}“`);
      await page.locator(`.app-main tr[data-pid="${ids[0]}"]`).locator('td').nth(2).click();
    }
  } else console.log('Weltjugend: keine wy-Zeile gefunden');
}
// Mehrfachauswahl im letzten Reiter (Jugend) und im ersten
for (const ti of [tabNames.findIndex((x) => /jugend/i.test(x)), 0]) {
  if (ti < 0) continue;
  const t = tabNames[ti];
  await openTab(ti);
  if ((await rows().count()) < 4) continue;
  for (const i of [1, 2, 3]) await rows().nth(i).locator('td').nth(2).click({ modifiers: ['Control'] });
  await page.waitForTimeout(200);
  const bulk = page.locator('.mk-bulk button').first();
  const bt = (await bulk.count()) ? (await bulk.innerText()).trim() : '';
  console.log(`Mehrfachauswahl ${t.replace(/\s+/g, ' ')}: Leiste „${bt}“`);
  if (!/^3 scouten/.test(bt)) errors.push(`Mehrfachauswahl ${t}: Leiste „${bt}“ statt „3 scouten“`);
  await rows().nth(2).locator('td').nth(3).click({ button: 'right' });
  await page.waitForTimeout(250);
  const first = (await menuItems().first().innerText().catch(() => '')).trim();
  console.log(`  Gruppenmenü: ${first}`);
  if (!/3 Spieler scouten/.test(first)) errors.push(`Gruppenmenü ${t}: „${first}“`);
  await menuItems().first().click().catch(() => {});
  await page.waitForTimeout(300);
  const panel = await page.locator('.sco-panel').count();
  const txt = panel ? (await page.locator('.sco-panel').innerText()).replace(/\s+/g, ' ').slice(0, 120) : '';
  console.log(`  Scouting-Fenster: ${panel ? txt : 'fehlt'}`);
  if (!panel) errors.push(`Gruppenmenü ${t}: kein Scouting-Fenster`);
  await page.locator('.sco-x').click().catch(() => {});
  await page.waitForTimeout(200);
  await rows().nth(0).locator('td').nth(2).click();
}
await browser.close();
server.close();
if (errors.length) { console.log('FEHLER:\n' + errors.join('\n')); process.exit(1); }
console.log('OK');
