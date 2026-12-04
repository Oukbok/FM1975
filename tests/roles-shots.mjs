// Screenshots „Rollen im Kader“: Verhandlungstisch (Verlängerung mit Rolle, Transfer eines
// 17-Jährigen mit Jugend-/Profivertrag), Spielerprofil Reiter „Rolle“, Kader mit Rollen-Spalte,
// Tooltip am gesperrten Knopf. Prüft Überläufe, abgeschnittene Texte und JS-Fehler.
//   node scripts/run-ts.mjs tests/roles-prep.ts public/saves/test-10-jahre.txt test-output/roles/stand.txt
//   npm run build && node tests/roles-shots.mjs [ordner]   (VIEW=1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/roles';
await mkdir(outDir, { recursive: true });
const SAVE = process.env.SAVE || 'test-output/roles/stand.txt';
const info = JSON.parse(await readFile(SAVE + '.json', 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const tag = String(vw);
const browser = await chromium.launch();
const errors = [];
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
page.on('pageerror', (e) => errors.push(`JS-Fehler: ${e.message}`));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(SAVE, 'utf8');
await page.evaluate((r) => {
  localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim']));
  localStorage.setItem('fm1980_settings', JSON.stringify({ indoorShow: 'aus', drawShow: 'aus', awardsShow: 'aus', ratingShow: 'aus', transferWindowShow: false, matchReport: 'nie' }));
}, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let k = 0; k < 6 && await page.locator('.modal-overlay, .bm-root, .bud-root').count(); k++) {
  const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("Bestätigen"), button:has-text("OK"), button:has-text("Weiter")').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
  await page.waitForTimeout(250);
}
const nav = async (main, sub) => {
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
  await page.waitForTimeout(250);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(600); }
};
async function check(name, sel) {
  const rep = await page.evaluate((s) => {
    const out = [];
    for (const el of document.querySelectorAll(s)) {
      if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX !== 'auto' && getComputedStyle(el).overflowX !== 'scroll') out.push(`${el.className}: „${el.textContent.slice(0, 40)}“ +${el.scrollWidth - el.clientWidth}px`);
    }
    if (/undefined|NaN|\[object/.test(document.body.innerText)) out.push('undefined/NaN im Text');
    return out.slice(0, 6);
  }, sel);
  if (rep.length) errors.push(`${name}: ${rep.join('; ')}`);
  await page.screenshot({ path: `${outDir}/${tag}_${name}.png` });
}

// 1) Verlängerung mit Rolle
await nav('Kader', 'Verträge');
const pids = await page.locator('.dtable tbody tr[data-pid]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-pid')));
for (const pid of pids.slice(0, 8)) {
  await page.evaluate((id) => window.dispatchEvent(new CustomEvent('fm:contract-screen', { detail: { kind: 'renew', pid: id } })), pid);
  await page.waitForSelector('.vt-root', { timeout: 5000 });
  await page.waitForTimeout(300);
  if (!(await page.locator('.vt-row[data-key="role"]').count())) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); continue; }
  await page.locator('.vt-row[data-key="role"]').hover();
  await check('1_verlaengerung_rolle', '.vt-lab, .vt-ask, .vt-rname, .vt-hint, .vt-lever, .vt-kv > span');
  await page.locator('.vt-row[data-key="role"] .vt-rstep').first().click();
  await page.locator('.vt-row[data-key="role"] .vt-rstep').first().click();
  await page.locator('.vt-send').click();
  await page.waitForTimeout(300);
  await page.locator('.vt-row[data-key="role"]').hover().catch(() => {});
  await check('2_verlaengerung_kleinere_rolle', '.vt-lab, .vt-ask, .vt-rname, .vt-hint');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  break;
}
// 2) Transfer eines 17-Jährigen: Jugend- oder Profivertrag
if (info.talkId) {
  await page.evaluate((id) => window.dispatchEvent(new CustomEvent('fm:contract-screen', { detail: { kind: 'transfer', talkId: id } })), info.talkId);
  await page.waitForSelector('.vt-root', { timeout: 5000 });
  await page.waitForTimeout(400);
  if (!(await page.locator('.vt-row[data-key="kind"]').count())) errors.push('Transfer: keine Zeile „Vertragsart“');
  await page.locator('.vt-row[data-key="kind"]').hover().catch(() => {});
  await check('3_transfer_vertragsart', '.vt-lab, .vt-ask, .vt-rname, .vt-hint');
  const proBtn = page.locator('.vt-row[data-key="kind"]').getByText('Profivertrag', { exact: true }).last();
  if (await proBtn.count()) await proBtn.click();
  await page.waitForTimeout(200);
  await check('4_transfer_profivertrag', '.vt-lab, .vt-ask, .vt-rname, .vt-hint');
  await page.locator('button:has-text("Forderung übernehmen")').click();
  await page.locator('.vt-send').click();
  await page.waitForTimeout(500);
  await check('5_transfer_abschluss', '.vt-out *');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
}
// 3) Kader mit Rollen-Spalte
await nav('Kader', 'Kader');
await check('6_kader_rollen', '.rl-badge, .dtable th');
// 4) Spielerprofil › Rolle
const row = page.locator(`.dtable tbody tr[data-pid="${info.bench}"]`).first();
if (await row.count()) await row.click(); else await page.locator('.dtable tbody tr[data-pid]').nth(3).click();
await page.waitForTimeout(800);
const tab = page.locator('.pp2-tabs .tab:has-text("Rolle")');
if (!(await tab.count())) errors.push('Profil: kein Reiter „Rolle“');
else { await tab.click(); await page.waitForTimeout(400); await check('7_profil_rolle', '.pp-line, .rl-why li, .pp-section-title, .rl-hist td'); }
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
// 5) Versprechen-Reiter
await nav('Kader', 'Kabine');
const vt = page.locator('.tab:has-text("Versprechen"), .sub-tab:has-text("Versprechen"), button:has-text("Versprechen")').first();
if (await vt.count()) { await vt.click(); await page.waitForTimeout(400); await check('8_kabine_versprechen', '.ft-line-label, .ft-line-text'); }
console.log(errors.length ? errors.join('\n') : 'Rollen-Screenshots: keine Befunde');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
