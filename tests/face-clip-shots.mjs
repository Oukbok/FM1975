// Prüft Köpfe vor Wappen auf Abschneiden (Regel Pascal: Profilbilder nie abschneiden):
// Rechtsklick-Infokarte, Spielerprofil, Spielerinfo-Box im Transfermarkt – in 4K, 1920 und 1366.
// Den Spielbericht prüft tests/report-shots.mjs.
//   npm run build && node tests/face-clip-shots.mjs [ordner]   (SAVE=… Standard: Test 10 Jahre)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { faceClips } from './face-clip-probe.mjs';

const outDir = process.argv[2] || 'test-output/face-clip';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
const nav = async (main, sub) => {
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
  await page.waitForTimeout(250);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(500); }
};
async function probe(name, w) {
  await page.waitForTimeout(700);
  const n = await page.locator('.pa-photo.loaded').count();
  const bad = await faceClips(page);
  console.log(`${name} ${w}: ${n} Köpfe, ${bad.length ? 'ABGESCHNITTEN ' + bad.join('; ') : 'ok'}`);
  if (bad.length) errors.push(`${name} ${w}: ${bad.join('; ')}`);
  await page.screenshot({ path: `${outDir}/${w}_${name}.png` });
}
for (const [w, h] of [[3840, 2160], [1920, 1080], [1366, 768]]) {
  await page.setViewportSize({ width: w, height: h });
  await nav('Kader', 'Kader');
  for (const nth of [0, 3, 8]) {
    await page.locator('.app-main tbody tr[data-pid] .pc-ibtn').nth(nth).focus();
    await page.waitForSelector('.pc-float .pa-photo.loaded', { timeout: 4000 }).catch(() => errors.push(`Infokarte ${nth} ${w}: nicht offen`));
    await probe(`infokarte${nth}`, w);
    await page.locator('.pc-float').screenshot({ path: `${outDir}/${w}_infokarte${nth}_karte.png` }).catch(() => {});
    await page.keyboard.press('Escape'); await page.mouse.click(5, 5); await page.waitForTimeout(200);
  }
  await page.locator('.app-main tbody tr[data-pid]').nth(2).click();
  await probe('profil', w);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await nav('Transfermarkt', 'Transfermarkt');
  await probe('marktbox', w);
}
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);
