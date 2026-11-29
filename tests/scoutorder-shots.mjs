// Screenshots Einzel-Scouting mit wählbarer Dauer (Wunsch Pascal, components/scouting/ScoutOrder.tsx):
// Spielerpool › Spielerinfo-Box „Scouten“ → Fenster mit Dauer + Prognose, andere Dauer, Losschicken,
// Transfermarkt › Scouting › Aufträge, Rechtsklick „Scout schicken …“. Prüft: Fenster ganz im Bild,
// kein abgeschnittener Text, Prognose ändert sich mit der Dauer, JS-Fehler.
//   npm run build && node tests/scoutorder-shots.mjs [ordner]     (SAVE=…, VIEW=1366x768, PREFIX=…)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/scoutorder';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const SAVE = process.env.SAVE || 'public/saves/liga1-2025.txt';
const PREFIX = process.env.PREFIX || '';
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), SAVE);
await closeAll(page);
const forecast = () => page.locator('.sco-fc').innerText();
const shot = (n) => page.screenshot({ path: `${outDir}/${PREFIX}${W}_${n}.png` });
const nav = async (main, sub) => {
  await closeAll(page);
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
  await page.waitForTimeout(250);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(700); }
};
/** Fenster ganz im Bild, nichts abgeschnitten, keine runden Pillen. */
const checkPanel = async (name) => {
  const r = await page.evaluate(() => {
    const p = document.querySelector('.sco-panel');
    if (!p) return 'kein Fenster';
    const b = p.getBoundingClientRect();
    const out = [];
    if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) out.push('ragt aus dem Bild');
    for (const el of p.querySelectorAll('b, span, button, .dnote')) {
      if (el.children.length) continue;
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow === 'hidden') out.push(`abgeschnitten: ${el.textContent.slice(0, 40)}`);
    }
    for (const el of p.querySelectorAll('button')) if (parseFloat(getComputedStyle(el).borderRadius) > 8) out.push('Pille');
    return out.join('; ');
  });
  if (r) errors.push(`${name}: ${r}`);
};

await nav('Transfermarkt', 'Spielerpool');
// fremde, wenig bekannte Spieler: Reiter Jugend bis 18
const ausl = page.locator('.app-main button:has-text("Jugend bis 18")').first();
if (await ausl.count()) { await ausl.click(); await page.waitForTimeout(500); }
// erster Spieler, über den ein Bericht noch etwas bringt
let found = false;
for (let i = 0; i < 25 && !found; i++) {
  await page.locator('.app-main tbody tr').nth(i).click();
  await page.waitForTimeout(150);
  const b = page.locator('.mib-small:has-text("Scouten"):not([disabled]), .mib-small:has-text("Vormerken"):not([disabled])').first();
  if (!(await b.count())) continue;
  await b.click();
  await page.waitForTimeout(250);
  if ((await forecast()).includes('kein Gewinn')) { await page.locator('.sco-x').click(); await page.waitForTimeout(150); continue; }
  found = true;
}
if (!found) errors.push('kein Spieler mit Gewinn gefunden');
await shot('1-fenster');
await checkPanel('fenster');
const f0 = await forecast();
await page.locator('.sco-panel .wkp button').first().click();
await page.waitForTimeout(200);
const f1 = await forecast();
await shot('2-eine-woche');
await page.locator('.sco-panel .wkp button').last().click();
await page.waitForTimeout(200);
const f2 = await forecast();
await shot('3-sechs-wochen');
await checkPanel('sechs-wochen');
if (f1 === f2) errors.push('Prognose ändert sich nicht mit der Dauer');
console.log(`Prognose vorgewählt: ${f0}\n  1 Woche: ${f1}\n  6 Wochen: ${f2}`);
await page.locator('.sco-panel .b3-primary').click();
await page.waitForTimeout(300);
if (await page.locator('.sco-panel').count()) errors.push('Fenster nach dem Losschicken noch offen');
await shot('4-infobox-danach');

await nav('Transfermarkt', 'Scouting');
await shot('5-auftraege');
if (!(await page.locator('.pool-jobrow').first().innerText()).match(/Woche/)) errors.push('Auftrag zeigt keine gewählte Dauer');

// Rechtsklick in der Spielerpool-Tabelle
await nav('Transfermarkt', 'Spielerpool');
await page.locator('.app-main tbody tr[data-pid]').nth(6).click({ button: 'right' });
await page.waitForTimeout(250);
await shot('6-rechtsklick');
await page.locator('.pcm-item:has-text("Scout schicken")').first().click();
await page.waitForTimeout(300);
await shot('7-rechtsklick-fenster');
await checkPanel('rechtsklick');
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
if (await page.locator('.sco-panel').count()) errors.push('Esc schließt das Fenster nicht');

await browser.close();
server.close();
if (errors.length) { console.error('FEHLER:\n' + errors.join('\n')); process.exit(1); }
console.log(`Screenshots in ${outDir} (${W}×${H}) – ok`);
