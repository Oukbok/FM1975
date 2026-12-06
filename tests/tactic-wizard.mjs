// Taktikerstellung „Neue Taktik erstellen“ (components/tactics/wizard/): öffnet das Fenster auf der
// Taktik-Seite, geht alle sechs Schritte durch (Screenshot je Schritt), prüft feste Fenstergröße,
// keine abgeschnittenen Inhalte, übernimmt die Taktik und prüft den Spielraum im Alltag (±1 Stufe).
//   node tests/tactic-wizard.mjs [ordner]   · VIEW=1920x1080 · SAVE=public/saves/test-10-jahre.txt
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const out = process.argv[2] || 'test-output/tactic-wizard';
await mkdir(out, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const SAVE = process.env.SAVE || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: Number(process.env.DPR || 1) });
const errors = [], fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };
page.on('pageerror', (e) => errors.push(e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (x) => x.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (SAVE) {
  const raw = await readFile(SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  const bf = page.locator('.bfw .bf-continue');
  if (await bf.isVisible().catch(() => false)) await bf.click();
} else await startNewGame(page, {});
await page.locator('.hd-nav-item:has-text("Aufstellung")').click();
await page.waitForTimeout(200);
await page.locator('.tn-sub-item:has-text("Taktik")').click();
await page.waitForTimeout(600);

await page.click('[data-act="tactic-wizard"]');
await page.waitForTimeout(400);
const modal = page.locator('.twz-modal');
check(await modal.isVisible(), 'Fenster „Neue Taktik erstellen“ öffnet');
const box0 = await modal.boundingBox();
const audit = () => page.evaluate(() => {
  const bad = [];
  const m = document.querySelector('.twz-modal');
  const mr = m.getBoundingClientRect();
  for (const el of m.querySelectorAll('.twz-body *')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    // nur sichtbare Inhalte, die nicht in einem Scroll-Bereich liegen
    let sc = el.parentElement, inScroll = false;
    while (sc && sc !== m) { const o = getComputedStyle(sc).overflowY; if (o === 'auto' || o === 'scroll') { inScroll = true; break; } sc = sc.parentElement; }
    if (!inScroll && (r.bottom > mr.bottom + 1 || r.right > mr.right + 1)) bad.push(`ragt heraus: ${el.className || el.tagName}`);
  }
  for (const el of m.querySelectorAll('.twz-card .nm, .twz-rec .fn, .twz-step, .b3')) if (el.scrollWidth > el.clientWidth + 1) bad.push(`abgeschnitten: ${el.textContent}`);
  return [...new Set(bad)].slice(0, 6);
});
const NAMES = ['1-spielidee', '2-formation', '3-mit-ball', '4-gegen-den-ball', '5-rollen', '6-einueben'];
for (let i = 0; i < 6; i++) {
  if (i === 0) {
    const idea = page.locator('.twz-card[data-idea="gegenpress"]:not([disabled]), .twz-card[data-idea="pressing"]:not([disabled]), .twz-card[data-idea="konter"]').first();
    await idea.click();
    await page.waitForTimeout(200);
  }
  if (i === 2) { // eine Anweisung ändern → „geändert“
    await page.locator('.twz-rows .tax-row[data-instr="width"] .tax-opt').nth(3).click();
    await page.waitForTimeout(200);
    check(await page.locator('.twz-rows .tax-row[data-instr="width"] .tax-room').innerText() === 'geändert', 'Schritt Mit Ball: geänderte Anweisung ist markiert');
  }
  await page.screenshot({ path: `${out}/${NAMES[i]}.png` });
  const bad = await audit();
  check(!bad.length, `Schritt ${i + 1} ohne Überlauf${bad.length ? `: ${bad.join(' | ')}` : ''}`);
  const b = await modal.boundingBox();
  check(Math.abs(b.width - box0.width) < 1 && Math.abs(b.height - box0.height) < 1, `Schritt ${i + 1}: Fenster behält seine Größe`);
  if (i === 1) check(await page.locator('.twz-rec').count() >= 1, 'Formation: Empfehlungen zur Spielidee');
  if (i < 5) await page.click('[data-act="wizard-next"]');
  await page.waitForTimeout(300);
}
await page.fill('.twz-input', 'Testtaktik');
await page.click('[data-act="tactic-apply"]');
await page.waitForTimeout(500);
check(!(await modal.isVisible().catch(() => false)), 'Übernehmen schließt das Fenster');
check((await page.locator('.tax-head-base').innerText()).includes('Testtaktik'), 'Kopf zeigt die Grundidee');
// Spielraum: Tempo hat höchstens drei wählbare Stufen, Mentalität alle
const free = await page.locator('.tax-team .tax-row[data-instr="style"] .tax-opt.locked').count();
const tempo = await page.locator('.tax-team .tax-row[data-instr="tempo"] .tax-opt:not(.locked)').count();
check(free === 0, 'Mentalität bleibt frei');
check(tempo <= 3, `Tempo nur eine Stufe Spielraum (${tempo} wählbar)`);
await page.screenshot({ path: `${out}/7-alltag.png` });
await page.locator('[data-act="tactic-load"]').click();
await page.waitForTimeout(200);
check(await page.locator('.tax-pop-pick:has-text("Testtaktik")').count() === 1, 'neue Taktik steht unter „Taktik laden“');
check(await page.locator('.tax-pop-pick:has-text("Vorher")').count() === 1, 'alte Taktik wurde gespeichert');
check(!errors.length, `keine JS-Fehler${errors.length ? `: ${errors.join(' | ')}` : ''}`);
await browser.close();
server.close();
console.log(fails.length ? `\n${fails.length} Fehler` : '\nalles ok');
process.exit(fails.length ? 1 : 0);
