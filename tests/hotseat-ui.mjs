// Oberflächentest Multiplayer (Hot Seat, game/hotseat.ts): Startmenü › Multiplayer mit 2 Managern,
// Vereine (zweiter sieht den ersten ausgegraut), Spielstart, Zeit laufen lassen bis zur Übergabe,
// Übergabe-Bildschirm, „Am Zug“ in der Kopfleiste. Screenshots in test-output/hotseat/.
//   npm run build && node tests/hotseat-ui.mjs
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { NG_NEXT, closeBriefing, closeBudget } from './newgame-flow.mjs';

const outDir = 'test-output/hotseat';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); } catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.addInitScript(() => {
  let a = 1975;
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
});
let n = 0;
const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: `${outDir}/${String(++n).padStart(2, '0')}_${name}.png` }); };
const fails = [];
const check = (c, msg) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails.push(msg); };

await page.goto(url);
await page.evaluate(() => { window.__FM_NEWGAME_SPEED__ = 120; });
await page.waitForSelector('.st-menu');
await shot('startmenue');
const order = await page.locator('.st-menu .st-btn').allInnerTexts();
check(order.slice(0, 3).join('|').toLowerCase() === 'neues spiel|multiplayer|spiel laden', `Menü: ${order.slice(0, 3).join(' · ')}`);
await page.click('.st-btn[data-tone="multi"]');
await page.waitForSelector('.ng-players');
await shot('mitspieler');
await page.click(NG_NEXT); // Mitspieler (2)
await page.waitForSelector('.ng-epoch');
await page.click(NG_NEXT);
// Charakter je Manager
await page.waitForSelector('.ng-persons');
await page.fill('.ng-field input[placeholder*="Max"]', 'Pascal');
await page.fill('.ng-field input[placeholder*="Mustermann"]', 'Franke');
check(await page.locator(NG_NEXT).isDisabled(), 'Weiter gesperrt, solange Manager 2 keinen Namen hat');
await page.click('.ng-persons button >> nth=1');
await page.fill('.ng-field input[placeholder*="Max"]', 'Jan');
await page.fill('.ng-field input[placeholder*="Mustermann"]', 'Franke');
await shot('charakter_manager2');
await page.click(NG_NEXT);
await page.waitForSelector('.ng-skillstep');
await page.click(NG_NEXT);
await page.waitForSelector('.ng-rcards');
await page.click(NG_NEXT);
await page.waitForSelector('.ng-clist');
await page.click(NG_NEXT);
// Vereine
await page.waitForSelector('.ng-clubstep');
await page.click('.ng-persons button >> nth=0');
await page.click('.ng-club >> nth=2');
const first = (await page.locator('.ng-club.on b').innerText()).trim();
await shot('verein_manager1');
await page.click('.ng-persons button >> nth=1');
const greyed = await page.locator(`.ng-club:disabled:has-text("${first}")`).count();
check(greyed === 1, `Verein von Manager 1 (${first}) für Manager 2 ausgegraut`);
await page.click('.ng-club:not(:disabled) >> nth=0');
await shot('verein_manager2');
await page.click(NG_NEXT);
await page.waitForSelector('.ng-options');
await page.click(NG_NEXT);
await page.waitForSelector('.ng-welcome-hero', { timeout: 60000 });
await shot('anpfiff');
await page.click('.ng-foot button:has-text("Karriere starten")');
await closeBriefing(page);
await page.waitForSelector('.hd-turn-btn');
await shot('im_spiel_am_zug');
check((await page.locator('.hd-turn-btn').innerText()).includes('Pascal'), 'Kopfleiste: Pascal am Zug');
// Zug von Hand weitergeben
await page.click('.hd-turn-btn');
await page.click('.hd-turn-menu .menu-dd-item');
await page.waitForSelector('.hs-handoff');
await shot('uebergabe_von_hand');
await page.click('.hs-go');
await closeBudget(page);
check((await page.locator('.hd-turn-btn').innerText()).includes('Jan'), 'nach der Übergabe: Jan am Zug');
await shot('jan_am_zug');
// Zeit laufen lassen, bis automatische Übergaben kommen (eigenes Spiel/Entscheidung des anderen)
let handoffs = 0, stuck = 0;
page.setDefaultTimeout(6000);
const has = async (sel) => (await page.locator(sel).count()) > 0;
for (let i = 0; i < 160 && handoffs < 2; i++) {
  try {
    if (await has('.hs-handoff')) { handoffs++; await shot(`uebergabe_auto_${handoffs}`); await page.click('.hs-go'); await page.waitForTimeout(300); if (handoffs === 1) await shot('nach_uebergabe'); continue; }
    if (await has('.bud-modal')) { await closeBudget(page); continue; }
    if (await has('.dr-root')) { await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      if (await has('.dr-root')) await page.locator('.dr-root .dg-go:has-text("Weiter")').first().click().catch(() => page.keyboard.press('Escape'));
      continue; }
    if (await has('.bfw') || await has('.si-stage')) { await closeBriefing(page); continue; }
    if (await has('.opr-root')) { await page.click('.opr-root .opr-next'); await page.waitForTimeout(400); continue; }
    if (await has('.pm-root')) { await page.click('.pm-go-btn:has-text("Simulieren")'); await page.waitForTimeout(700); continue; }
    if (await has('.mrs')) { await page.click('.mrs-close'); await page.waitForTimeout(300); continue; }
    if (await has('.rv-overlay')) { await page.locator('.rv-overlay .rv-ok').first().click({ timeout: 2000 }).catch(() => {}); continue; }
    if (await has('.modal-overlay') || await has('.tw-panel') || await has('.cr-root') || await has('.reveal-overlay')) { await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      if (await has('.tw-panel')) await page.click('.tw-foot button:has-text("Schließen")').catch(() => {});
      continue; }
    if (await has('.hd-continue.mail')) {
      await page.click('.hd-continue.mail'); await page.waitForTimeout(400);
      const pre = page.locator('.dz-read .ev-choice');
      if (await pre.count()) await pre.first().click();
      continue;
    }
    if (await has('.hd-continue.pm-next')) { await page.click('.hd-continue.pm-next'); await page.waitForTimeout(400); continue; }
    if (await has('.hd-match-btns')) { await page.locator('.hd-match-btns .hd-continue').first().click(); await page.waitForTimeout(600); continue; }
    await page.locator('.hd-continue').first().click();
    for (let k = 0; k < 200; k++) { await page.waitForTimeout(250); if (!(await has('.hd-continue.running'))) break; }
  } catch (e) { console.log('  (' + e.message.split('\n')[0] + ')'); if (++stuck === 1) await shot('haengt'); if (stuck > 6) break; }
}
check(handoffs >= 1, `automatische Übergaben beim Zeitlauf: ${handoffs}`);
check(errors.length === 0, errors.length ? errors.join('\n') : 'keine JS-Fehler');
await browser.close();
server.close();
if (fails.length) process.exit(1);
