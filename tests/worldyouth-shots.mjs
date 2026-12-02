// Screenshots Jugend der Weltvereine (Wunsch Pascal): Transfermarkt › Scouting › Jugend-Sichtung
// (Prognose je Dauer, laufende Sichtung) und Vereinsprofil › Jugend (Weltverein mit laufender
// Sichtung, Verein der eigenen Liga mit Dauer-Auswahl). Prüft JS-Fehler und Überlauf.
//   npm run build && node tests/worldyouth-shots.mjs [ordner]     (SAVE=…, VIEW=1366x768, PREFIX=…)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';
import { pickOption } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/worldyouth';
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
const shot = (n) => page.screenshot({ path: `${outDir}/${PREFIX}${W}_${n}.png` });
const nav = async (main, sub) => {
  await closeAll(page);
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
  await page.waitForTimeout(250);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(600); }
};
const tab = async (label) => { await page.locator(`.sub3-tabs button:has-text("${label}")`).first().click(); await page.waitForTimeout(500); };
const overflow = async (name, root = '.app-main') => {
  const r = await page.evaluate((root) => {
    const main = document.querySelector(root);
    if (!main) return `kein ${root}`;
    const mb = main.getBoundingClientRect();
    const bad = [...main.querySelectorAll('.dbox')].filter((b) => { const r = b.getBoundingClientRect(); return r.bottom > mb.bottom + 2 || r.right > mb.right + 2; }).length;
    const clip = [...main.querySelectorAll('.wkp button, .wkp-fc, .cmx-tripgo')].filter((e) => e.scrollWidth > e.clientWidth + 1).length;
    const doc = document.scrollingElement;
    return `${bad ? `${bad} Box(en) ragen hinaus` : ''}${clip ? ` ${clip} abgeschnitten` : ''}${doc && doc.scrollHeight > doc.clientHeight + 2 ? ' Seite scrollt' : ''}`.trim();
  }, root);
  if (r) errors.push(`${name}: ${r}`);
};

// 1. Scouting › Jugend-Sichtung: Land England, Prognose je Dauer
await nav('Transfermarkt', 'Scouting');
await tab('Jugend-Sichtung');
await pickOption(page, page.locator('.app-main .sel3').nth(0), 'England').catch((e) => errors.push(`Land: ${e.message}`));
await page.waitForTimeout(400);
await page.locator('.app-main .wkp button').nth(1).click();
await page.waitForTimeout(300);
await shot('1-sichtung-2wochen');
await page.locator('.app-main .wkp button').nth(4).click();
await page.waitForTimeout(300);
await shot('2-sichtung-8wochen');
await overflow('sichtung');
const go = page.locator('.app-main button:has-text("Jugend scouten"):not([disabled])');
if (await go.count()) { await go.click(); await page.waitForTimeout(400); } else errors.push('Jugend scouten gesperrt');
await shot('3-sichtung-laeuft');
await overflow('sichtung-laeuft');

// 2. Vereinsprofil des Weltvereins (Link in der laufenden Sichtung) › Jugend
await page.locator('.app-main .pool-jobrow .club-link').first().click();
await page.waitForTimeout(600);
await page.locator('.cmx-tabs button:has-text("Jugend")').click();
await page.waitForTimeout(500);
await shot('4-profil-weltverein-jugend');
await overflow('profil-welt', '.cmx-modal');
await page.keyboard.press('Escape');
await page.waitForTimeout(300);

// 3. Verein der eigenen Liga › Jugend: Dauer wählen + Prognose
await nav('Statistiken');
const links = page.locator('.app-main .club-link');
const n = await links.count();
for (let i = 0; i < n; i++) {
  await links.nth(i).click();
  await page.waitForTimeout(500);
  if (!(await page.locator('.cmx-modal[data-mine]').count())) break;
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
}
await page.locator('.cmx-tabs button:has-text("Jugend")').click();
await page.waitForTimeout(500);
await shot('5-profil-liga-jugend');
await overflow('profil-liga', '.cmx-modal');
console.log(errors.length ? `Fehler:\n${errors.join('\n')}` : 'keine JS-Fehler, kein Überlauf');
await browser.close();
server.close();
