// Screenshots „Mittraining bei den Profis“ (game/youthProTraining.ts): Rechtsklick-Menü unter dem
// Mindestalter („Mit den Profis trainieren“) und ab 17 („Dauerhaft …“), Marke in der Jugend,
// Training › Trainingsplan › Jugendspieler ohne/mit Abzug, Hinweis im Mannschaftstraining.
//   npm run build && node tests/protraining-shots.mjs [ordner]     (SAVE=…, VIEW=1366x768)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, loadSave, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/protraining';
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
/** Kein Text/keine Tabelle läuft aus seiner Box (waagerecht) und die Seite scrollt nicht. */
const overflow = () => page.evaluate(() => {
  const bad = [];
  for (const b of document.querySelectorAll('.app-main .dbox')) {
    const body = b.querySelector('.dbox-body');
    if (body && body.scrollWidth > body.clientWidth + 2) bad.push(b.querySelector('.dxh-title')?.textContent);
  }
  for (const e of document.querySelectorAll('.app-main .dxh-right, .app-main .tr3-star, .pcm-item span')) if (e.scrollWidth > e.clientWidth + 1) bad.push(e.textContent);
  return bad;
});
const ageOf = (age) => page.evaluate((a) => {
  for (const tr of document.querySelectorAll('.app-main tbody tr[data-pid]')) if (Number(tr.children[3]?.textContent) === a) return tr.getAttribute('data-pid');
  return null;
}, age);

const cls = async (c) => { await page.locator(`.app-main .sub3-tabs .tab:has-text("${c}-Jugend")`).first().click(); await page.waitForTimeout(300); };
await nav('Jugend', 'Jugend');
await cls('B');
const young = await ageOf(16) ?? await ageOf(15);
check(!!young, 'Jugendspieler mit 15/16 gefunden');
await page.locator(`.app-main tr[data-pid="${young}"]`).click({ button: 'right' });
await page.waitForTimeout(250);
check(await page.locator('.pcm-item.has-sub:has-text("Mit den Profis trainieren")').count() === 1, 'unter dem Mindestalter: „Mit den Profis trainieren“');
check(await page.locator('.pcm-item:has-text("Verfügbar machen")').count() === 0, 'unter dem Mindestalter: kein „Verfügbar machen“');
await page.locator('.pcm-item.has-sub:has-text("Mit den Profis trainieren")').click();
await page.waitForTimeout(200);
check(await page.locator('.pcm-subitem').count() === 3, 'Untermenü 1/2/4 Wochen');
check(!(await overflow()).length, 'Menütexte nicht abgeschnitten');
await shot('1-menue-jung');
await page.locator('.pcm-subitem:has-text("2 Wochen")').click();
await page.waitForTimeout(300);
check(await page.locator(`.app-main tr[data-pid="${young}"] .ycall-tag.ptrain`).count() === 1, 'Jugend: Marke „Profitraining“');
await page.locator(`.app-main tr[data-pid="${young}"]`).scrollIntoViewIfNeeded();
await shot('3a-jugend-marke');
await cls('A');
const old = await ageOf(18) ?? await ageOf(17);
await page.locator(`.app-main tr[data-pid="${old}"]`).click({ button: 'right' });
await page.waitForTimeout(250);
check(await page.locator('.pcm-item:has-text("Verfügbar machen")').count() === 1 && await page.locator('.pcm-item:has-text("Dauerhaft mit den Profis trainieren")').count() === 1, 'ab 17: Verfügbar machen + Dauerhaft mittrainieren');
await shot('2-menue-alt');
await page.locator('.pcm-item:has-text("Dauerhaft mit den Profis trainieren")').click();
await page.waitForTimeout(300);
await page.locator(`.app-main tr[data-pid="${old}"]`).scrollIntoViewIfNeeded();
await shot('3-jugend-marken');

await nav('Training', 'Trainingsplan');
await page.locator('.tr3-tabs .tab:has-text("Jugendspieler")').click();
await page.waitForTimeout(400);
check(await page.locator(`.tr3-youth tr[data-pid="${young}"]`).count() >= 1 && await page.locator(`.tr3-youth tr[data-pid="${old}"]`).count() >= 1, 'Trainingsbereich: beide Mittrainierenden gelistet');
check(!(await overflow()).length, `kein Überlauf (${(await overflow()).join(', ')})`);
await shot('4-training-jugend');
for (let i = 0; i < 4; i++) { await page.locator('.tr3-youth button.tr3-star:has-text("Mittrainieren"):not([disabled])').first().click(); await page.waitForTimeout(150); }
const malusText = await page.locator('.tr3-youth .tr3-hallnote').first().innerText();
check(/Abzug −\d+ %/.test(malusText), `Abzug angezeigt: ${malusText.slice(0, 80)}`);
check(!(await overflow()).length, 'kein Überlauf mit Abzug');
await shot('5-training-abzug');
await page.locator('.tr3-tabs .tab:has-text("Mannschaftstraining")').click();
await page.waitForTimeout(400);
check(await page.locator('.tr3-hallnote:has-text("Jugendspieler im Profitraining")').count() === 1, 'Mannschaftstraining: Hinweis mit Abzug');
await page.locator('.tr3-infobox .dbox-body').evaluate((e) => { e.scrollTop = e.scrollHeight; });
await shot('6-mannschaftstraining');
check(!errors.length, `keine JS-Fehler ${errors.join(' | ')}`);
await browser.close(); server.close();
process.exit(fails.length ? 1 : 0);
