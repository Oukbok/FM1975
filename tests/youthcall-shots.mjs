// Screenshots „Verfügbar machen“ (Jugendspieler zeitweise bei den Profis, game/youthCall.ts):
// Rechtsklick-Menü mit Untermenü, Jugendliste mit Marke, Kader › Kader, Aufstellung, Menü bei aktiver Abstellung.
//   npm run build && node tests/youthcall-shots.mjs [ordner]     (SAVE=…, VIEW=1366x768)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/youthcall';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const SAVE = process.env.SAVE || 'public/saves/test-10-jahre.txt';
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await loadSave(page, url(), SAVE);
await closeAll(page);
const shot = (n) => page.screenshot({ path: `${outDir}/${W}_${n}.png` });
const nav = async (main, sub) => {
  await closeAll(page);
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
  await page.waitForTimeout(250);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(500); }
};
const fails = [];
const check = (c, m) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${m}`); if (!c) fails.push(m); };

await nav('Jugend', 'Jugend');
const row = page.locator('.app-main tbody tr[data-pid]').first();
const pid = await row.getAttribute('data-pid');
const name = (await row.locator('.rl-name').innerText()).trim();
await row.click({ button: 'right' });
await page.waitForTimeout(250);
check(await page.locator('.pcm-item:has-text("Verfügbar machen")').count() === 1, 'Menüpunkt „Verfügbar machen“');
await shot('1-menue');
await page.locator('.pcm-item:has-text("Verfügbar machen")').click();
await page.waitForTimeout(200);
check(await page.locator('.pcm-subitem').count() === 4, 'Untermenü mit 4 Dauern');
await shot('2-untermenue');
await page.locator('.pcm-subitem:has-text("2 Wochen")').click();
await page.waitForTimeout(300);
check(await page.locator(`.app-main tr[data-pid="${pid}"] .ycall-tag`).count() === 1, 'Jugendliste: Marke „bei den Profis“');
await shot('3-jugend');
await nav('Kader', 'Kader');
const sqRow = page.locator(`.app-main tr[data-pid="${pid}"]`);
check(await sqRow.count() === 1, `Kader › Kader: ${name} steht im Kader`);
check(await sqRow.locator('.ycall-tag').count() === 1, 'Kader: Marke');
await sqRow.scrollIntoViewIfNeeded();
await shot('4-kader');
await sqRow.click({ button: 'right' });
await page.waitForTimeout(250);
check(await page.locator('.pcm-item:has-text("Zurück in die Jugend schicken")').count() === 1, 'Menü bei aktiver Abstellung: zurückschicken');
await shot('5-menue-aktiv');
await page.keyboard.press('Escape');
await page.mouse.click(5, H - 5);
await nav('Aufstellung', 'Aufstellung');
const luRow = page.locator(`.lu-row[data-pid="${pid}"]`);
check(await luRow.count() === 1, 'Aufstellung: in der Kaderliste');
await luRow.scrollIntoViewIfNeeded().catch(() => {});
await shot('6-aufstellung');
// Überlauf des Menüs prüfen
await nav('Kader', 'Kader');
await page.locator(`.app-main tr[data-pid="${pid}"]`).click({ button: 'right' });
await page.locator('.pcm-item.has-sub').click();
await page.waitForTimeout(200);
const box = await page.locator('.pcm').boundingBox();
check(!!box && box.y >= 0 && box.y + box.height <= H && box.x + box.width <= W, 'Menü ganz im Bild');
const over = await page.evaluate(() => [...document.querySelectorAll('.pcm-item span')].some((e) => e.scrollWidth > e.clientWidth + 1));
check(!over, 'keine abgeschnittenen Menütexte');
await shot('7-dauer-aendern');
check(!errors.length, `keine JS-Fehler ${errors.join(' | ')}`);
await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
