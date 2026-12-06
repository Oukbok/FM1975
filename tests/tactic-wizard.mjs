// Taktikerstellung „Neue Taktik erstellen“ (components/tactics/wizard/): öffnet das Fenster auf der
// Taktik-Seite, geht alle drei Schritte durch (Screenshot je Schritt), prüft feste Fenstergröße,
// keine abgeschnittenen Inhalte, übernimmt die Taktik und prüft den Spielraum im Alltag (±1 Stufe).
//   node tests/tactic-wizard.mjs [ordner]   · VIEW=1920x1080 · SAVE=public/saves/test-10-jahre.txt · TEMPLATE="Test 50 Jahre"
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const out = process.argv[2] || 'test-output/tactic-wizard';
await mkdir(out, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const SAVE = process.env.SAVE || '';
const TEMPLATE = process.env.TEMPLATE || ''; // z. B. "Test 50 Jahre"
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
if (TEMPLATE) {
  // große Vorlagen passen nicht in localStorage: über Spiel laden › Test-Vorlagen
  await page.waitForTimeout(1500);
  await page.click('text=Spiel laden');
  await page.waitForTimeout(1500);
  await page.locator('.svb-row', { hasText: TEMPLATE }).locator('button:has-text("Laden")').first().click();
  await page.waitForSelector('.hd-nav-item', { timeout: 90000 });
  await page.waitForTimeout(2000);
  for (let i = 0; i < 6 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(300); }
  for (let i = 0; i < 4 && await page.locator('.pm-root, .modal').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
} else if (SAVE) {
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
  for (const el of m.querySelectorAll('.twz-idea .nm, .twz-shape .nm, .twz-step .t, .b3')) if (el.scrollWidth > el.clientWidth + 1) bad.push(`abgeschnitten: ${el.textContent}`);
  return [...new Set(bad)].slice(0, 6);
});
const NAMES = ['1-grundidee', '2-offensiv', '3-defensiv'];
for (let i = 0; i < 3; i++) {
  if (i === 0) {
    const idea = page.locator('.twz-idea[data-idea="gegenpress"]:not([disabled]), .twz-idea[data-idea="pressing"]:not([disabled]), .twz-idea[data-idea="konter"]').first();
    await idea.click();
    await page.waitForTimeout(200);
    check(await page.locator('.twz-idea .tsym').count() >= 9, 'Grundidee: Symbole je Idee');
  }
  if (i === 1) {
    const n = await page.locator('.twz-shape').count();
    check(n >= 8, `Offensiv: alle Formationen der Zeit (${n})`);
    check(await page.locator('.twz-shape .twz-tag.acc').count() >= 1, 'Offensiv: Empfehlungen unter „Alle“ markiert');
    const sc = await page.locator('.twz-shapes').evaluate((e) => e.scrollHeight > e.clientHeight);
    check(sc, 'Offensiv: Liste scrollt');
  }
  if (i === 2) {
    const n = await page.locator('.twz-shape').count();
    check(n >= 6, `Defensiv: Formen gegen den Ball (${n})`);
    await page.locator('.twz-shape:not([data-formation="wie-mit-ball"])').nth(1).click();
    await page.waitForTimeout(200);
    check(!(await page.locator('.twz-step[data-step="2"] .v').innerText()).includes('wie mit Ball'), 'Defensiv: Wahl steht links');
  }
  await page.screenshot({ path: `${out}/${NAMES[i]}.png` });
  const bad = await audit();
  check(!bad.length, `Schritt ${i + 1} ohne Überlauf${bad.length ? `: ${bad.join(' | ')}` : ''}`);
  const b = await modal.boundingBox();
  check(Math.abs(b.width - box0.width) < 1 && Math.abs(b.height - box0.height) < 1, `Schritt ${i + 1}: Fenster behält seine Größe`);
  if (i < 2) await page.click('[data-act="wizard-next"]');
  await page.waitForTimeout(300);
}
await page.click('[data-act="tactic-apply"]');
await page.waitForTimeout(500);
check(!(await modal.isVisible().catch(() => false)), 'Übernehmen schließt das Fenster');
const baseName = await page.locator('.tax-head-v[data-base]').getAttribute('data-base');
check(!!baseName, `Kopf zeigt die Grundidee (${baseName})`);
check((await page.locator('.tax-head').innerText()).toLowerCase().includes('gegen den ball'), 'Kopf zeigt die Formation gegen den Ball');
check(await page.locator('.tix').count() >= 12, 'Taktik-Seite: Kacheln der Anweisungen');
check(await page.locator('.tix[data-instr="marking"] .tix-lock').count() === 1, 'Deckung fest (Schloss)');
check(await page.locator('.tix[data-instr="style"] .tix-room').count() === 1, 'Mentalität frei (Pfeile)');
const kpi = await page.locator('[data-kpi="energy"] b').innerText();
check(['Gering', 'Mittel', 'Hoch', 'Sehr hoch'].includes(kpi), `Energieverlust in Worten (${kpi})`);
await page.screenshot({ path: `${out}/4-taktikseite.png` });
await page.locator('.tax-r4 .seg3 button, .tsp-top [role="radio"], .tsp-top button').filter({ hasText: 'Gegen den Ball' }).first().click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/5-gegen-den-ball.png` });
// Fenster je Anweisung
await page.locator('.tix[data-instr="pressing"] .tix-open').click();
await page.waitForTimeout(300);
check(await page.locator('.tip-modal').isVisible(), 'Fenster je Anweisung öffnet');
check(await page.locator('.tip-opt.locked').count() >= 1, 'Fenster: Stufen außerhalb des Spielraums gesperrt');
await page.screenshot({ path: `${out}/6-fenster-pressing.png` });
await page.locator('.tip-g[data-instr="line"]').click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/7-fenster-abwehrlinie.png` });
await page.locator('.tip-modal .modal-close').click();
await page.waitForTimeout(200);
// Spielraum mit Pfeil
const before = await page.locator('.tix[data-instr="tempo"] .tix-val').innerText();
const arr = page.locator('.tix[data-instr="tempo"] .tix-arr:not(:disabled)').first();
if (await arr.count()) { await arr.click(); await page.waitForTimeout(150); }
check((await page.locator('.tix[data-instr="tempo"] .tix-val').innerText()) !== before, 'Pfeil verstellt Tempo um eine Stufe');
// Fenster je Spieler
await page.locator('.tsp-pitch .shp-dot').nth(5).click();
await page.waitForTimeout(400);
check(await page.locator('.tpp-modal').isVisible(), 'Klick auf Spieler öffnet sein Fenster');
await page.screenshot({ path: `${out}/8-fenster-spieler.png` });
await page.locator('.tpp-modal .modal-close').click();
await page.waitForTimeout(200);
await page.locator('[data-act="tactic-load"]').click();
await page.waitForTimeout(200);
check(await page.locator(`.tax-pop-pick:has-text("${baseName}")`).count() === 1, 'neue Taktik steht unter „Taktik laden“');
check(await page.locator('.tax-pop-pick:has-text("Vorher")').count() === 1, 'alte Taktik wurde gespeichert');
check(!errors.length, `keine JS-Fehler${errors.length ? `: ${errors.join(' | ')}` : ''}`);
await browser.close();
server.close();
console.log(fails.length ? `\n${fails.length} Fehler` : '\nalles ok');
process.exit(fails.length ? 1 : 0);
