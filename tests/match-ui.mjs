// Oberflächentest Textmodus + Spielbericht: spielt bis zum ersten eigenen Spiel
// (Fensterkette wie ein Spieler: Briefing, Budget, Auslosung, Hallen-Show … bis zur
// Vorschau „Nächstes Spiel“), verfolgt es im Textmodus (Spannungsmoment, Halbzeit,
// Wechsel-Bildschirm, Co-Trainer), simuliert das nächste Spiel schnell
// und öffnet den Spielbericht. Ziel < 5 Minuten; jede Warteschleife ist begrenzt
// und bricht mit Meldung + Screenshot `99_abbruch.png` ab.
//   npm run build && node tests/match-ui.mjs [ausgabeordner]
//   LIMIT=Sekunden (Gesamtzeit, Standard 300)
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, openWindows } from './popup-probe.mjs';
import { startNewGame, skipIntro } from './newgame-flow.mjs';
import { pickOption } from './select3.mjs';
import { walkToPrematch } from './prematch-walk.mjs';

const outDir = process.argv[2] || 'test-output/match';
await mkdir(outDir, { recursive: true });
const { server, url } = serveDist();
const T0 = Date.now();
const LIMIT = Number(process.env.LIMIT || 300) * 1000;
const secs = () => Math.round((Date.now() - T0) / 1000);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
// Kurze Wartezeiten: ein verdeckter oder fehlender Knopf soll schnell auffallen, nicht 30 s je Klick.
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const fail = (m) => { console.log('FEHLER: ' + m); errors.push(m); };

/** Abbruch mit klarer Meldung, Screenshot und offenen Fenstern. */
async function abort(msg) {
  const wins = await openWindows(page).catch(() => []);
  console.log(`ABBRUCH nach ${secs()} s: ${msg}${wins.length ? ` (offen: ${wins.join(', ')})` : ''}`);
  await page.screenshot({ path: `${outDir}/99_abbruch.png` }).catch(() => {});
  for (const e of errors) console.log(e);
  await browser.close().catch(() => {});
  server.close();
  process.exit(1);
}
// Wächter für die Gesamtzeit
const watchdog = setTimeout(() => { abort(`Zeitlimit ${LIMIT / 1000} s überschritten`); }, LIMIT);
// Schritt schlägt fehl (Selektor fehlt, Klick verdeckt): Meldung + Screenshot statt Stacktrace allein.
process.on('uncaughtException', (e) => { abort(`Schritt fehlgeschlagen: ${e.message.split('\n')[0]}`); });
process.on('unhandledRejection', (e) => { abort(`Schritt fehlgeschlagen: ${String(e?.message ?? e).split('\n')[0]}`); });

await page.goto(url());
await startNewGame(page);

const visible = (sel) => page.locator(sel).first().isVisible().catch(() => false);
const tryClick = async (sel, timeout = 2000) => page.locator(sel).first().click({ timeout }).then(() => true).catch(() => false);

/** Fensterkette bis zur Vorschau „Nächstes Spiel“ (tests/prematch-walk.mjs). */
const untilPrematch = (label, maxSec = 150) => walkToPrematch(page, label, maxSec, abort);

await untilPrematch('Erstes eigenes Spiel');
await page.screenshot({ path: `${outDir}/01_vorschau.png` });
await page.click('.pm-go-btn:has-text("Textmodus")');
await page.waitForSelector('.tm-root', { timeout: 15000 }).catch(() => abort('Textmodus öffnet nicht'));
await page.waitForTimeout(1500);
await page.screenshot({ path: `${outDir}/02_textmodus_start.png` });

// Einstellungen: Tempo „Rasant“, Optionen-Kasten
await page.click('.tm-act-grid >> text=Einstellungen');
await page.locator('.tm-speed input[type=range]').fill('2');
await page.waitForTimeout(300);
await page.screenshot({ path: `${outDir}/03_optionen.png` });
await page.click('.tm-act-grid >> text=Einstellungen');

// Wechsel-Bildschirm schließen, falls eine Option angehalten hat
const confirmStop = async () => {
  if (await page.locator('.tm-cs').isVisible().catch(() => false)) {
    if (await page.locator('.ht-steps').isVisible().catch(() => false)) return 'halbzeit';
    await page.click('.tm-cs-ok'); await page.waitForTimeout(300); return 'stop';
  }
  return null;
};

// Spannungsmoment im Block abfangen (Chancen-Meter gleichzeitig sichtbar)
let caught = false, meter = false;
const tSusp = Date.now();
for (let i = 0; i < 1500 && !caught && Date.now() - tSusp < 60_000; i++) {
  if (!meter && await page.locator('.tm-meter.lvl-3, .tm-meter.lvl-2').isVisible().catch(() => false)) {
    await page.locator('.tm-stage').screenshot({ path: `${outDir}/04_meter.png` }).catch(() => {}); meter = true;
  }
  if (await page.locator('.tm-tk-susp.rolling').isVisible().catch(() => false)) {
    await page.screenshot({ path: `${outDir}/04_spannung.png` });
    await page.locator('.tm-tk-susp.rolling').waitFor({ state: 'detached', timeout: 4000 }).catch(() => {});
    await page.screenshot({ path: `${outDir}/05_aufloesung.png` });
    caught = true;
  }
  if ((await confirmStop()) === 'halbzeit') break;
  // Bei „Rasant“ ist die erste Halbzeit in ~40 s vorbei – spätestens zur 30. Minute anhalten,
  // damit Wechsel-Bildschirm und Halbzeit-Stopp unten noch geprüft werden.
  if (i % 5 === 0 && parseInt(await page.locator('.tm-clock-txt b').innerText({ timeout: 300 }).catch(() => '0'), 10) >= 30) break;
  await page.waitForTimeout(80);
}
if (!caught) console.log('Hinweis: kein Spannungsmoment bis zur 30. Minute erwischt.');

// Pause, Bank ohne Aufwärm-Knopf, Reiter (vorher einen offenen Stopp bestätigen)
let sawHalf = false;
if ((await confirmStop()) === 'halbzeit') { sawHalf = true; await page.screenshot({ path: `${outDir}/17_halbzeit.png` }); for (let k = 0; k < 3 && await page.locator('.tm-cs').isVisible().catch(() => false); k++) { await page.click('.tm-cs-ok'); await page.waitForTimeout(250); } }
await page.click('.tm-spd-pause');
await confirmStop();
if (await page.locator('.tm-warm').count()) fail('Aufwärm-Knopf noch da (gestrichen 6.12.2026)');
await page.screenshot({ path: `${outDir}/06_bank.png` });
for (const [tab, f] of [['Taktik', '07_taktik'], ['Statistik', '07_statistik'], ['Gegner', '07_gegner'], ['Live', '07_live'], ['Tabelle', '07_tabelle']]) {
  // Reiter Statistik/Live gibt es seit dem 2×2-Raster nicht mehr (Statistik steht daneben) → überspringen
  if (!(await page.locator(`.tm-rpanel .tm-tabs >> text=${tab}`).count())) continue;
  await page.click(`.tm-rpanel .tm-tabs >> text=${tab}`);
  await page.waitForTimeout(200);
  await page.locator('.tm-right').screenshot({ path: `${outDir}/${f}.png` });
}
await page.click('.tm-rpanel .tm-tabs >> text=Team');
for (const [tab, f] of [['Tore', '08_tore'], ['Wechsel', '08_wechselfilter'], ['Alles', '08_alles']]) {
  await page.click(`.tm-ticker .tm-tabs >> text=${tab}`);
  await page.waitForTimeout(150);
}

// Wechsel-Bildschirm: Ziehen (Positionstausch), Wechsel per Klick, Formation, Taktik
if (!sawHalf && (await confirmStop()) !== 'halbzeit') {
  await page.click('.tm-change-btn');
  await page.waitForSelector('.tm-cs');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/09_wechselscreen.png` });
  const s1 = page.locator('.tm-sys-slot').nth(9), s2 = page.locator('.tm-sys-slot').nth(10);
  const b1 = await s1.boundingBox(), b2 = await s2.boundingBox();
  if (b1 && b2) {
    await page.mouse.move(b1.x + b1.width / 2, b1.y + b1.height / 2); await page.mouse.down();
    await page.mouse.move(b1.x + 40, b1.y + 30, { steps: 4 });
    await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2, { steps: 8 });
    await page.screenshot({ path: `${outDir}/10_ziehen.png` });
    if (!(await page.locator('.tm-sys-slot.over').count())) fail('Ablageziel beim Ziehen nicht hervorgehoben');
    await page.mouse.up();
    // Feldspieler auf freie Bankfläche: kein Wechsel, Hinweis; Escape bricht ab
    const bench = await page.locator('.tm-sys-bench').boundingBox();
    const b3 = await page.locator('.tm-sys-slot').nth(5).boundingBox();
    if (bench && b3) {
      await page.mouse.move(b3.x + b3.width / 2, b3.y + b3.height / 2); await page.mouse.down();
      await page.mouse.move(b3.x + 40, b3.y + 30, { steps: 4 });
      await page.mouse.move(bench.x + bench.width - 20, bench.y + 8, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(150);
      if (!(await page.locator('.tm-cs-msg:has-text("nur per Wechsel")').count())) fail('Hinweis „Auf die Bank nur per Wechsel“ fehlt');
      await page.mouse.move(b3.x + b3.width / 2, b3.y + b3.height / 2); await page.mouse.down();
      await page.mouse.move(b3.x + 60, b3.y + 40, { steps: 4 });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
      if (await page.locator('.tm-dnd-ghost').count()) fail('Escape bricht das Ziehen im Wechsel-Bildschirm nicht ab');
      await page.mouse.up();
      if (!(await page.locator('.tm-cs').count())) fail('Escape hat den Wechsel-Bildschirm geschlossen');
    }
  }
  await page.locator('.tm-cs-row.field').nth(6).click();
  await page.locator('.tm-cs-row.bench').nth(0).click();
  await page.waitForTimeout(200);
  if (!(await page.locator('.tm-tag.rein').count())) fail('Geplanter Wechsel nicht markiert');
  // Freies Verschieben auf dem Feld (Wunsch Pascal): Feldspieler an eine freie Stelle ziehen.
  {
    const field = await page.locator('.tm-sys-board .lu-field').boundingBox();
    const sl = page.locator('.tm-sys-slot').nth(6);
    const before = await sl.locator('.lu-card-pos').innerText().catch(() => '');
    const bx = await sl.boundingBox();
    if (field && bx) {
      await page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.mouse.down();
      await page.mouse.move(bx.x + 40, bx.y + 30, { steps: 4 });
      await page.mouse.move(field.x + field.width * 0.12, field.y + field.height * 0.2, { steps: 10 });
      await page.screenshot({ path: `${outDir}/10b_verschieben.png` });
      await page.mouse.up(); await page.waitForTimeout(150);
      const after = await page.locator('.tm-sys-slot').nth(6).locator('.lu-card-pos').innerText().catch(() => '');
      console.log(`Verschieben: ${before} → ${after}`);
      if (before === after) fail('Verschieben auf dem Feld hat die Position nicht geändert');
    }
  }
  await page.screenshot({ path: `${outDir}/11_wechsel_geplant.png` });
  await pickOption(page, page.locator('.tm-sys-head .sel3'), { index: 1 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${outDir}/12_formation.png` });
  await page.click('.tm-lu .lu-opts >> text=Taktik öffnen');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${outDir}/13_spieltaktik.png` });
  // Taktik im Spiel mit den Bausteinen der Taktik-Seite: Wahl-Boxen, Gegenspieler im Fokus, Einzelanweisungen
  await page.locator('.tax-match .tax-row[data-instr="tempo"] .tax-opt').nth(3).click();
  if (await page.locator('.tax-match .tax-row[data-instr="tempo"] .tax-opt.on').innerText() !== 'Schnell') fail('Tempo im Spiel nicht gewählt');
  await pickOption(page, page.locator('.tax-match .tax-focus-sel'), { index: 2 });
  await page.locator('.tax-match .tax-row[data-instr="focus-mode"] .tax-opt').nth(1).click();
  await page.screenshot({ path: `${outDir}/13b_spieltaktik_fokus.png` });
  await page.click('.tax-match .tax-tab >> text=Einzelne Spieler');
  await page.locator('.tax-match .tax-row[data-instr="pi-pa"] .tax-opt').nth(2).click();
  if (!(await page.locator('.tax-match .tax-row[data-instr="pi-pa"] .tax-opt').nth(2).getAttribute('class')).includes(' on')) fail('Einzelanweisung im Spiel nicht gesetzt');
  await page.screenshot({ path: `${outDir}/13c_spieltaktik_spieler.png` });
  await page.click('.tm-cs-tabs >> text=Spielergespräche');
  await page.locator('.tm-pt-row .tm-chip >> nth=0').click();
  await page.screenshot({ path: `${outDir}/14_gespraeche.png` });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.click('.tm-cs-tabs >> text=Aufstellung');
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/15_wechselscreen_1366.png` });
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.click('.tm-cs-ok');
  await page.waitForTimeout(400);
  await page.click('.tm-ticker .tm-tabs >> text=Wechsel');
  await page.waitForTimeout(200);
  if (!(await page.locator('.tm-tk-row').count())) fail('Wechsel nicht in der Ereignisliste');
  await page.screenshot({ path: `${outDir}/16_nach_wechsel.png` });
  await page.click('.tm-ticker .tm-tabs >> text=Alles');
  await page.click('.tm-spd-pause'); // weiter
}

// Bis zur Halbzeit (Stopps bestätigen)
let ht = false;
for (let i = 0; i < 40 && !ht && !sawHalf; i++) {
  const st = await confirmStop();
  if (st === 'halbzeit') { ht = true; break; }
  await page.keyboard.press('End').catch(() => {});
  await page.waitForTimeout(500);
}
if (!ht && !sawHalf) fail('Halbzeit-Stopp fehlt');
else if (!ht) console.log('Halbzeit früh erreicht (Stopp gesehen).');
else {
  await page.screenshot({ path: `${outDir}/17_halbzeit.png` });
  // Halbzeit in drei Schritten (Pascal 8.12.2026): Aufstellung → Kabinenansprache → So kommt es an
  await page.click('.tm-cs-ok');
  await page.waitForSelector('.ht-grid');
  await page.locator('.ht-opt >> nth=1').click();
  if (!(await page.locator('.ht-opt.on').count())) fail('Ansprache-Knopf lässt sich nicht drücken');
  await page.locator('.ht-band-l >> nth=0').click();
  await page.locator('.ht-opt >> nth=0').click();
  if (!(await page.locator('.ht-band.set').count())) fail('Ansprache an einen Mannschaftsteil fehlt');
  await page.locator('.ht-prow >> nth=5').click();
  await page.locator('.ht-opt >> nth=2').click();
  if ((await page.locator('.ht-sum-r').count()) !== 3) fail('Zusammenfassung zeigt nicht drei Botschaften');
  await page.screenshot({ path: `${outDir}/18_ansprache.png` });
  await page.click('.tm-cs-ok');
  // Reaktionen auf derselben Seite (Wunsch Pascal 8.12.2026)
  await page.waitForSelector('.ht-grid.is-said .ht-rrow');
  if ((await page.locator('.ht-rrow').count()) < 10) fail('So kommt es an: zu wenige Spieler');
  if (/\d/.test(await page.locator('.ht-players').innerText())) fail('So kommt es an zeigt Zahlen');
  if (!(await page.locator('.ht-sum-r').count()) || !(await page.locator('.ht-cdot').count())) fail('Ansprache und Körpersprache nicht auf derselben Seite');
  await page.screenshot({ path: `${outDir}/18b_reaktionen.png` });
  await page.click('.tm-cs-ok');
  await page.waitForTimeout(800);
  if (await page.locator('.tm-cs').isVisible().catch(() => false)) fail('Zweite Halbzeit nicht angepfiffen');
}
await page.setViewportSize({ width: 1366, height: 768 });
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/19_zweite_halbzeit_1366.png` });
await page.setViewportSize({ width: 1920, height: 1080 });

// Automatische Auswechslungen an, bis zum Ende
await page.click('.tm-act-grid >> text=Einstellungen');
await page.click('.tm-check:has-text("Automatische Auswechslungen")');
await page.click('.tm-act-grid >> text=Einstellungen');
for (let i = 0; i < 60; i++) {
  if (await page.locator('.ms-continue').isVisible().catch(() => false)) break;
  await confirmStop();
  await page.keyboard.press('End').catch(() => {});
  await page.waitForTimeout(500);
}
if (!(await visible('.ms-continue'))) await abort('Abpfiff nicht erreicht (kein „Weiter“ im Abschlussfenster)');
await page.screenshot({ path: `${outDir}/20_ende.png` });
await page.click('.ms-continue');
// Nach dem Textmodus öffnet der Spielbericht mit den gezeigten Zeilen (shell/usePopupQueue.ts onOwnMatch).
if (!(await page.waitForSelector('.mrs', { timeout: 10000 }).then(() => true).catch(() => false))) fail('Nach dem Textmodus kein Spielbericht');
await page.waitForTimeout(600);
await page.screenshot({ path: `${outDir}/21_bericht_nach_textmodus.png` });
const pill0 = await page.locator('.mrs-tags .on').innerText().catch(() => '');
if (!/textmodus/i.test(pill0)) fail(`Bericht nach dem Textmodus ohne Kennzeichnung (${pill0 || 'leer'})`);
await tryClick('.mrs-close');
await page.waitForTimeout(500);

// Nächstes Spiel schnell simulieren → Spielbericht
await untilPrematch('Nächstes eigenes Spiel');
await page.click('.pm-go-btn:has-text("Simulieren")');
if (!(await page.waitForSelector('.mrs', { timeout: 10000 }).then(() => true).catch(() => false))) fail('Nach „Simulieren“ kein Spielbericht');
await page.waitForTimeout(600);
await page.screenshot({ path: `${outDir}/22_bericht.png` });
if (!(await visible('.mrs-tags .on'))) fail('Spielbericht ohne Ticker (report/StadiumReport.tsx)');
// Das im Textmodus verfolgte Spiel: Bericht aus Aufstellung › Spielplan mit den gezeigten Zeilen
await tryClick('.mrs-close');
await page.waitForTimeout(300);
await page.locator('.hd-nav-item:has-text("Aufstellung")').click();
await page.locator('.tn-sub-item:has-text("Spielplan")').click();
await page.waitForTimeout(600);
// Knopf „Bericht“ je beendetem Spiel (views/matchday/FixturesView.tsx, `.fxp-rep`; früher `.dchip`).
await page.locator('.app-main .fxp-rep:has-text("Bericht")').first().click();
await page.waitForSelector('.mrs', { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(500);
const pill = await page.locator('.mrs-tags .on').innerText().catch(() => '');
if (!/textmodus/i.test(pill)) fail(`Bericht des Textmodus-Spiels ohne Ticker (${pill || 'altes Layout'})`);
await page.screenshot({ path: `${outDir}/23_bericht_textmodus.png` });
clearTimeout(watchdog);
console.log(`Laufzeit ${secs()} s`);
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close();
server.close();
process.exit(errors.length ? 1 : 0);
