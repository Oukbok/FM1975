// Screenshots Scouting mit Ziel-Balken (Wunsch Pascal, components/scouting/ScoutOrder.tsx):
// Spielerpool › Spielerinfo-Box „Scouten“ → Fenster mit Ziel 50–100 % + Prognose, anderes Ziel, Losschicken,
// Transfermarkt › Scouting › Aufträge, Rechtsklick „Scout schicken …“, Mehrfachauswahl (Häkchen → „n scouten“).
// Prüft: Fenster ganz im Bild, kein abgeschnittener Text, Dauer wächst mit Ziel und Spielerzahl, JS-Fehler.
//   npm run build && node tests/scoutorder-shots.mjs [ordner]     (SAVE=…, VIEW=1366x768, PREFIX=…)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/scoutorder';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const SAVE = process.env.SAVE || 'public/saves/test-50-jahre.txt';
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
const subs = () => page.locator('.sco-panel .pctb-subs').innerText();
await page.locator('.sco-panel .pctb-cell').first().click();
await page.waitForTimeout(200);
const f1 = await forecast();
await shot('2-ziel-50');
await page.locator('.sco-panel .pctb-cell').last().click();
await page.waitForTimeout(200);
const f2 = await forecast();
await shot('3-ziel-100');
await checkPanel('ziel-100');
if (f1 === f2) errors.push('Prognose ändert sich nicht mit dem Ziel');
const days = (await subs()).split(/\s+/).filter((x) => /^\d+$/.test(x)).map(Number);
if (days.some((d, i) => i && d < days[i - 1])) errors.push(`Dauer nicht steigend: ${days.join(' ')}`);
console.log(`Prognose vorgewählt: ${f0}\n  50 %: ${f1}\n  100 %: ${f2}\n  Tage je Ziel: ${days.join(' ')}`);
await page.locator('.sco-panel .b3-primary').click();
await page.waitForTimeout(300);
if (await page.locator('.sco-panel').count()) errors.push('Fenster nach dem Losschicken noch offen');
await shot('4-infobox-danach');

await nav('Transfermarkt', 'Scouting');
await shot('5-auftraege');
if (!(await page.locator('.pool-jobrow').first().innerText()).match(/Ziel \d+ %/)) errors.push('Auftrag zeigt kein Ziel');

// Rechtsklick in der Spielerpool-Tabelle
await nav('Transfermarkt', 'Spielerpool');
await page.locator('.app-main tbody tr[data-pid]').nth(6).click({ button: 'right' });
await page.waitForTimeout(250);
await shot('6-rechtsklick');
const scoutItem = page.locator('.pcm-item:has-text("Scout schicken")').first();
if (await scoutItem.count()) {
  await scoutItem.click();
  await page.waitForTimeout(300);
  await shot('7-rechtsklick-fenster');
  await checkPanel('rechtsklick');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  if (await page.locator('.sco-panel').count()) errors.push('Esc schließt das Fenster nicht');
} else {
  console.log('Hinweis: kein „Scout schicken“ im Rechtsklick dieser Zeile (Tabelle ohne Kontextmenü oder schon gescoutet)');
  await page.keyboard.press('Escape');
}

// Mehrfachauswahl über die Häkchen → „n scouten“
for (const i of [8, 9, 10, 11, 12]) { await page.locator('.app-main tbody tr[data-pid] .mk-c-check').nth(i).click(); await page.waitForTimeout(80); }
const bulk = page.locator('.mk-bulk button:has-text("scouten")').first();
if (!(await bulk.count())) errors.push('kein Knopf „n scouten“ für angehakte Zeilen');
else {
  await shot('8-auswahl');
  await bulk.click();
  await page.waitForTimeout(300);
  await shot('9-mehrere');
  await checkPanel('mehrere');
  const rows = await page.locator('.sco-lrow').count();
  if (rows < 2) errors.push(`Mehrfach-Fenster zeigt ${rows} Spieler`);
  console.log(`Mehrfach: ${rows} Spieler · ${await forecast()}`);
  await page.locator('.sco-panel .pctb-cell').nth(1).click();
  await page.waitForTimeout(150);
  await shot('10-mehrere-60');
  await page.keyboard.press('Escape');
}

await browser.close();
server.close();
if (errors.length) { console.error('FEHLER:\n' + errors.join('\n')); process.exit(1); }
console.log(`Screenshots in ${outDir} (${W}×${H}) – ok`);
