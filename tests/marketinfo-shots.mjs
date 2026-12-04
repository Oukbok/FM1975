// Screenshots Transfermarkt › Transfermarkt mit Spielerinfo-Box (Wunsch Pascal „#8“):
// erster Spieler, Spieler mit auslaufendem Vertrag, Spieler mit wenig Kenntnis, Zustand
// „Wird beobachtet/Wird gescoutet“, Tastatur ↓; prüft Überlauf der Box/Seite und abgeschnittene Texte.
//   npm run build && node tests/marketinfo-shots.mjs [ordner]   (SAVE=…, VIEW=1366x768, PREFIX=…)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/marketinfo';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const pre = (process.env.PREFIX || '') + `${vw}_`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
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
await page.locator('.hd-nav-item:has-text("Transfermarkt")').first().click();
await page.waitForTimeout(250);
await page.locator('.tn-sub-item:has-text("Transfermarkt")').first().click();
await page.waitForTimeout(800);

/** Überlauf in der Box und auf der Seite. */
async function check(name) {
  const r = await page.evaluate(() => {
    const out = [];
    const mi = document.querySelector('.mib');
    if (!mi) return ['keine Spielerinfo-Box'];
    if (mi.scrollHeight > mi.clientHeight + 1) out.push(`Box zu hoch ${mi.scrollHeight} > ${mi.clientHeight}`);
    const box = mi.parentElement.getBoundingClientRect();
    for (const el of mi.querySelectorAll('*')) {
      const b = el.getBoundingClientRect();
      if (!b.width || el.closest('.mib-portrait')) continue;
      if (b.right > box.right + 1 || b.bottom > box.bottom + 1) out.push(`außerhalb: ${el.className || el.tagName} ${Math.round(b.right - box.right)}/${Math.round(b.bottom - box.bottom)}`);
      const cs = getComputedStyle(el);
      if (el.children.length === 0 && el.textContent?.trim() && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible') out.push(`abgeschnitten: ${el.className} „${el.textContent.trim().slice(0, 40)}“`);
    }
    const se = document.scrollingElement;
    if (se.scrollHeight > se.clientHeight + 1) out.push('Seite scrollt');
    const t = document.querySelector('.mk-table');
    if (t && t.parentElement && t.offsetWidth > t.parentElement.clientWidth + 1) out.push('Tabelle zu breit');
    const drop = t?.getAttribute('data-drop');
    if (drop) out.push(`Spalten ausgeblendet: ${drop}`);
    return out;
  });
  await page.screenshot({ path: `${outDir}/${pre}${name}.png` });
  console.log(`${name}: ${r.length ? r.join(' | ') : 'ok'}`);
}
const info = () => page.evaluate(() => ({ name: document.querySelector('.mib-name')?.textContent, status: [...document.querySelectorAll('.mib-status')].map((x) => x.textContent) }));

await check('01_erster');
console.log('  ', JSON.stringify(await info()));
// Tastatur: ↓ wechselt die Auswahl
const before = (await info()).name;
await page.keyboard.press('ArrowDown'); await page.waitForTimeout(250);
if ((await info()).name === before) errors.push('Pfeil runter wechselt die Auswahl nicht');
// Nationen-Tooltip
await page.locator('.mk-table .cflag-tip').nth(1).hover(); await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/${pre}02_flagge.png`, clip: { x: 0, y: 0, width: vw, height: Math.round(vh / 2) } });

// Zeilen nach Art: auslaufender Vertrag, wenig Kenntnis
const kinds = await page.evaluate(() => [...document.querySelectorAll('.mk-table tbody tr')].map((tr, i) => {
  const f = tr.querySelector('.mk-know-fill');
  return { i, k: f ? parseFloat(f.style.height || '100') : 100, grade: tr.querySelector('.mk-rec-c')?.textContent };
}));
async function clickRow(i) { await page.locator('.mk-table tbody tr').nth(i).click({ position: { x: 120, y: 10 } }); await page.waitForTimeout(300); }
let exp = -1;
for (const k of kinds.slice(0, 40)) {
  await clickRow(k.i);
  if ((await info()).status.includes('Vertrag endet')) { exp = k.i; break; }
}
if (exp >= 0) { await check('03_vertrag_endet'); console.log('  ', JSON.stringify(await info())); } else console.log('kein Spieler mit auslaufendem Vertrag in den ersten 40 Zeilen');
const low = [...kinds].sort((a, b) => a.k - b.k)[0];
if (low) { await clickRow(low.i); await check('04_wenig_kenntnis'); console.log('  ', `Kenntnis ${low.k} %`, JSON.stringify(await info())); }
// Beobachten + Scouten
await clickRow(0);
await page.locator('.mib-small').nth(0).click(); await page.waitForTimeout(200);
await page.locator('.mib-small').nth(1).click(); await page.waitForTimeout(300);
await check('05_beobachtet_gescoutet');
const labels = await page.locator('.mib-small').allInnerTexts();
console.log('   Knöpfe:', labels.join(' / '));
if (!labels.some((t) => /beobachtet/.test(t))) errors.push('„Wird beobachtet“ fehlt');
// Beobachtungsliste
await page.locator('.tn-sub-item:has-text("Beobachtung")').first().click(); await page.waitForTimeout(500);
await page.locator('.sub3-tabs .tab:has-text("Beobachtet")').first().click().catch(() => errors.push('Reiter „Beobachtet“ fehlt'));
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/${pre}06_beobachtungsliste.png` });
// Spielerpool › Ausland: Weltspieler mit der geringsten Kenntnis
await page.locator('.tn-sub-item:has-text("Spielerpool")').first().click(); await page.waitForTimeout(800);
await page.locator('.sub3-tabs .tab:has-text("Ausland")').first().click(); await page.waitForTimeout(800);
const wk = await page.evaluate(() => [...document.querySelectorAll('.mk-table tbody tr')].map((tr, i) => ({ i, k: parseFloat(tr.querySelector('.mk-know-fill')?.style.height || '100') })).sort((a, b) => a.k - b.k)[0]);
if (wk) { await clickRow(wk.i); await check('07_pool_weltspieler'); console.log('  ', `Kenntnis ${wk.k} %`, JSON.stringify(await info())); }
console.log(errors.length ? errors.join('\n') : 'Keine JS-Fehler.');
await browser.close(); server.close();
