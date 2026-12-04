// Screenshots Trainingslager: Seite, Planer (Zeitraum, Karte je Kontinent, Ort mit
// Vor-/Nachteilen, Reisegruppe), Buchung, Zeitlauf bis zur Rückkehr und die animierte
// Zusammenfassung (mehrere Bilder), danach das Archiv. Prüft Überlauf/Seiten-Scroll.
//   npm run build && node tests/camp-shots.mjs [ausgabeordner] [präfix]
//   spätere Epoche: SAVE=… (z. B. HUMAN=1 DUMP=save.txt UNTIL=2015-07-06 node scripts/sim.mjs 40)
//   NORUN=1 überspringt Zeitlauf/Zusammenfassung.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame, closeBriefing } from './newgame-flow.mjs';

const outDir = process.argv[2] || 'test-output/camps';
const prefix = process.argv[3] || (process.env.SAVE ? 'save' : 'neu');
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const [VW, VH] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (process.env.SAVE) {
  const raw = await readFile(process.env.SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  await closeBriefing(page);
} else {
  await startNewGame(page);
  await page.waitForTimeout(800);
}
async function closeModals() {
  for (let k = 0; k < 8 && await page.locator('.modal-overlay').count(); k++) {
    const x = page.locator('.modal-close, button:has-text("Schließen"), button:has-text("OK")').first();
    if (await x.isVisible().catch(() => false)) await x.click().catch(() => {}); else break;
    await page.waitForTimeout(300);
  }
}
await closeModals();
async function shot(name, scope = '.app-main') {
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${outDir}/${prefix}_${name}.png` });
  const rep = await page.evaluate((sc) => {
    const out = [];
    const main = document.querySelector('.app-main');
    if (sc === '.app-main' && main && main.scrollHeight > main.clientHeight + 2) out.push(`Seite scrollt (${main.scrollHeight - main.clientHeight}px)`);
    for (const b of document.querySelectorAll('.app-main .dbox')) {
      const body = b.querySelector('.dbox-body');
      const title = b.querySelector('.dxh-title')?.textContent;
      if (body && body.scrollWidth > body.clientWidth + 2) out.push(`${title}: waagerechter Überlauf ${body.scrollWidth - body.clientWidth}px`);
    }
    for (const el of document.querySelectorAll('.cp-main, .cp-side, .cp-dest, .cp-months, .cp-squad')) {
      // Bildlaufleisten liegen absichtlich im Rand daneben (32-scroll.css: margin-right −--sb-w) – das ist kein Überlauf.
      const sb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sb-w')) || 0;
      if (el.scrollWidth > el.clientWidth + 2 + (el.matches('.cp-squad') ? sb : 0)) {
        const r = el.getBoundingClientRect();
        const wide = [...el.querySelectorAll('*')].filter((c) => c.getBoundingClientRect().right > r.right + 2).slice(0, 2).map((c) => c.className || c.tagName);
        out.push(`${el.className}: waagerechter Überlauf ${el.scrollWidth - el.clientWidth}px${wide.length ? ` (${wide.join(', ')})` : ''}`);
      }
    }
    const m = document.querySelector('.cp-main');
    if (m && m.scrollHeight > m.clientHeight + 2) out.push(`Planer-Inhalt abgeschnitten (${m.scrollHeight - m.clientHeight}px)`);
    // Überlappung in den Tabellen der Reisegruppe: Nachbarzellen einer Zeile dürfen sich nicht schneiden,
    // Text in Kopf-/Positionszellen nicht über die Zelle hinausragen.
    let ov = 0, ex = [];
    for (const row of document.querySelectorAll('.cp-pl')) {
      const cells = [...row.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0);
      for (let i = 1; i < cells.length; i++) if (cells[i].left < cells[i - 1].right - 1) { ov++; if (ex.length < 3) ex.push((row.children[i].textContent || '').slice(0, 20)); }
      for (const c of row.querySelectorAll('.cp-sort, .posb, .cp-pl-pos')) if (c.scrollWidth > c.clientWidth + 1) { ov++; if (ex.length < 3) ex.push(`${(c.textContent || '').slice(0, 20)} ${c.scrollWidth}/${c.clientWidth}`); }
    }
    if (ov) out.push(`Reisegruppe: ${ov} Überlappungen (${ex.join(' | ')})`);
    for (const el of document.querySelectorAll('.cp-check-v, .cp-foot-msg, .cp-cal-title, .cp-dur-v')) {
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow !== 'ellipsis') out.push(`abgeschnitten: ${el.className} „${el.textContent.slice(0, 30)}“`);
    }
    return out;
  }, scope);
  console.log(`${name}: ${rep.length ? rep.join('; ') : 'ok'}`);
}
async function openCampPage() {
  // Seite kann (paralleler Strang) unter „Kader“ oder „Training“ hängen.
  for (const top of ['Training', 'Kader']) {
    const nav = page.locator(`.hd-nav-item:has-text("${top}")`).first();
    if (!(await nav.count())) continue;
    await nav.click();
    await page.waitForTimeout(250);
    const sub = page.locator('.tn-sub-item:has-text("Trainingslager")').first();
    if (await sub.count()) { await sub.click(); return; }
  }
  throw new Error('Seite Trainingslager nicht gefunden');
}
await openCampPage();
await shot('1_seite');
// Je Fenster ein Knopf auf der Seite (kein Umschalter im Planer); WINTER=1 plant das Winterlager.
const planBtn = process.env.WINTER ? page.locator('.cp-card-plan[data-season="winter"]') : page.locator('.cp-plan-btn');
if (!(await planBtn.count()) || await planBtn.isDisabled()) { console.log('Planen gesperrt – keine freien Fenster.'); }
else {
  await planBtn.click();
  await shot('2_zeitraum', 'modal');
  // Ohne Ziel: Buchen gesperrt, Prüfliste und Fuß nennen das fehlende Ziel, Sprung führt zu Schritt 2.
  {
    const dis = await page.locator('.cp-foot .cp-book').isDisabled();
    const msg = await page.locator('.cp-foot-msg').innerText();
    const openRows = await page.locator('.cp-check.open').allInnerTexts();
    const openTabs = await page.locator('.cp-step.st-open').count();
    console.log(`Ohne Ziel: Buchen ${dis ? 'gesperrt' : 'FEHLER – möglich'}, Fuß „${msg.replace(/\n/g, ' ')}“, offen: ${openRows.map((t) => t.replace(/\n/g, ' ')).join(' / ')}, Reiter offen ${openTabs}`);
    if (!dis || !/Ziel/.test(msg) || !openTabs) console.log('FEHLER – fehlendes Ziel wird nicht angezeigt');
    // Kalender blättern
    const t0 = await page.locator('.cp-cal-title').innerText();
    await page.locator('.cp-nav-btn[aria-label="Nächster Monat"]').click();
    const t1 = await page.locator('.cp-cal-title').innerText();
    await shot('2a_naechster_monat', 'modal');
    await page.locator('.cp-nav-btn[aria-label="Vorheriger Monat"]').click();
    console.log(`Blättern: ${t0.replace(/\n/g, ' ')} → ${t1.replace(/\n/g, ' ')} ${t0 !== t1 ? 'ok' : 'FEHLER'}`);
  }
  // Dauer verkürzen: kein Tag darf dabei „aufleuchten“ (alle Fenstertage gleich hell).
  const days0 = Number(await page.locator('.cp-dur-v b').innerText());
  const slider = { inputValue: async () => String(days0), fill: async (v) => {
    for (let k = 0; k < 20; k++) {
      const cur = Number(await page.locator('.cp-dur-v b').innerText());
      if (cur === Number(v)) return;
      await page.locator(`.cp-dur-btn[aria-label="${cur > Number(v) ? 'Kürzer' : 'Länger'}"]`).click();
    }
  } };
  const dayLook = () => page.evaluate(() => [...document.querySelectorAll('.cp-day.win:not(.range):not(.match):not(.hall):not(.lead):not(.preview):not(:hover)')]
    .map((b) => b.className + ' => ' + getComputedStyle(b).color + '|' + getComputedStyle(b).backgroundColor + '|' + getComputedStyle(b).opacity));
  const v0 = Number(await slider.inputValue());
  const looks = [];
  for (const n of [v0 - 1, v0 - 2]) {
    await slider.fill(String(n)); await page.waitForTimeout(200);
    const lk = await dayLook(); const vals = new Map(); for (const x of lk) { const [c, v] = x.split(' => '); vals.set(v, c); }
    looks.push(vals.size); if (vals.size > 1) console.log([...vals.entries()]);
    await shot(`2b_dauer_${n}`, 'modal');
  }
  console.log(`Dauer verkürzt: ${looks.every((x) => x <= 1) ? 'alle freien Fenstertage gleich' : 'FEHLER – Tage unterschiedlich hell ' + looks.join('/')}`);
  // Vorschau beim Überfahren eines möglichen Anreisetags
  const can = page.locator('.cp-day.can');
  if (await can.count()) { await can.nth(Math.floor((await can.count()) / 2)).hover(); await shot('2c_vorschau', 'modal'); }
  // Konflikt: spätesten Anreisetag wählen, dann verlängern – Pflichtspiel im Zeitraum wird schraffiert.
  if (await can.count()) {
    await can.last().click();
    await page.locator('.cp-step').first().click();
    for (let k = 0; k < 8; k++) await page.locator('.cp-dur-btn[aria-label="Länger"]').click().catch(() => {});
    const conf = await page.locator('.cp-day.conflict').count();
    console.log(`Konflikt sichtbar: ${conf} Tage, Fuß „${(await page.locator('.cp-foot-msg').innerText()).replace(/\n/g, ' ')}“`);
    await shot('2d_konflikt', 'modal');
    for (let k = 0; k < 8; k++) await page.locator('.cp-dur-btn[aria-label="Kürzer"]').click().catch(() => {});
  }
  // Klick auf einen Anreisetag springt direkt zu den passenden Zielen
  if (await can.count()) await can.first().click();
  else await page.locator('.cp-foot button:has-text("Weiter")').click();
  await shot('3_karte', 'modal');
  // Sprung aus der Prüfliste: Reiter 4 öffnen, dann über den Fuß-Knopf zurück zum fehlenden Ziel.
  await page.locator('.cp-step').nth(3).click();
  await shot('3a_reisegruppe_ohne_ziel', 'modal');
  const jump = page.locator('.cp-foot-jump');
  if (await jump.count()) { await jump.click(); console.log(`Sprung zum fehlenden Schritt: ${await page.locator('.cp-step.on').innerText().then((t) => t.replace(/\n/g, ' '))}`); }
  else console.log('FEHLER – kein Sprung-Knopf im Fuß');
  // Hover über einen Punkt: Punkte dürfen sich nicht bewegen, Infokarte erscheint.
  const pinPos = () => page.evaluate(() => [...document.querySelectorAll('.cp-pin')].map((g) => g.getAttribute('transform')).join(';')
    + '#' + [...document.querySelectorAll('.cp-pin-label')].map((t) => t.textContent + t.getAttribute('x')).join(';'));
  const pins = page.locator('.cp-pin.ok');
  if (await pins.count()) {
    const before = await pinPos();
    await pins.nth(Math.min(3, (await pins.count()) - 1)).hover();
    const after = await pinPos();
    console.log(`Hover Karte: ${before === after ? 'Punkte/Namen bleiben stehen' : 'FEHLER – Punkte/Namen verschieben sich'}`);
    await shot('3b_karte_hover', 'modal');
  }
  if (await pins.count()) { await pins.nth(Math.min(2, (await pins.count()) - 1)).click(); await shot('4_ort', 'modal'); }
  const lockT = page.locator('.cp-map-toggle input');
  if (await lockT.count()) { await lockT.check(); await shot('4b_gesperrte', 'modal'); await lockT.uncheck(); }
  const tabs = page.locator('.cp-map-tab:not([disabled])');
  const nt = await tabs.count();
  for (let i = 1; i < nt; i++) {
    await tabs.nth(i).click();
    const label = (await tabs.nth(i).innerText()).split('\n')[0].replace(/[^A-Za-z]+/g, '_');
    const p = page.locator('.cp-pin.ok');
    if (await p.count()) await p.first().click();
    await shot(`5_karte_${i}_${label}`, 'modal');
  }
  // Zurück zu einem günstigen Ziel in der Nähe (erste Ansicht), Unterkunft wählen
  await tabs.first().click();
  await page.locator('.cp-pin.ok').first().click();
  const lods = page.locator('.cp-lodging:not([disabled])');
  if (await lods.count() > 1) await lods.last().click();
  await page.locator('.cp-foot button:has-text("Weiter")').click();
  // Schritt 3: Trainingsprogramm – Vorlage Kondition, Punkte umschichten, Taktik-Inhalte wählen
  await shot('5p_programm', 'modal');
  await page.locator('.pp-preset:has-text("Kondition")').click();
  await page.locator('button[aria-label="Regeneration weniger"]').click();
  await page.locator('button[aria-label="Taktik mehr"]').click();
  for (const t of ['Ecken', 'Spielaufbau', 'Freistöße']) {
    const dr = page.locator(`.pp-drill:has-text("${t}") input`);
    if (await dr.isEnabled()) await dr.check();
  }
  const left = await page.locator('.pp-left b').innerText();
  const drills = await page.locator('.pp-drill.on').count();
  console.log(`Programm: verbleibend ${left}, Inhalte ${drills}, Titel ${await page.locator('.pp-title').innerText()}`);
  await shot('5q_programm_kondition', 'modal');
  if (VW !== 1366) {
    await page.setViewportSize({ width: 1366, height: 768 });
    await shot('5r_programm_1366', 'modal');
    await page.setViewportSize({ width: VW, height: VH });
  }
  await page.locator('.cp-foot button:has-text("Weiter")').click();
  // Einen Profi daheim lassen, einen Jugendspieler einladen
  const rows = page.locator('.cp-squad-main .cp-pl:not(.head)');
  if (await rows.count() > 20) await rows.last().click();
  const yr = page.locator('.cp-squad-side .cp-pl:not(.head)');
  if (await yr.count()) await yr.first().click();
  await shot('6_reisegruppe', 'modal');
  // Sortieren über die Spaltenköpfe (Profis nach Stärke, Jugend nach Alter)
  await page.locator('.cp-squad-main .cp-sort:has-text("Stärke")').click();
  const ys = page.locator('.cp-squad-side .cp-sort:has-text("Alter")');
  if (await ys.count()) await ys.click();
  const ovr = await page.locator('.cp-squad-main .cp-pl-ovr').allInnerTexts();
  console.log(`Sortierung Stärke: ${ovr.map(Number).every((v, i, a) => i === 0 || a[i - 1] >= v) ? 'ok' : 'FEHLER'}`);
  await shot('6b_sortiert', 'modal');
  console.log(`Fuß vor dem Buchen: ${(await page.locator('.cp-foot-msg').innerText()).replace(/\n/g, ' ')}`);
  const book = page.locator('.cp-foot .b3-primary');
  if (await book.isEnabled()) { await book.click(); await shot('7_gebucht'); }
  else console.log('Buchen nicht möglich:', await page.locator('.cp-foot-msg').innerText());
}
await closeModals();
if (!process.env.NORUN) {
  // Zeit laufen lassen, bis die Zusammenfassung erscheint (eigene Spiele schnell simulieren).
  let seen = false;
  const t0 = Date.now();
  let last = '', stuck = 0;
  while (!seen && Date.now() - t0 < 8 * 60_000) {
    if (await page.locator('.cr-root').count()) { seen = true; break; }
    // Shows der Fensterkette: Auslosung (Esc springt ans Ende, „Weiter“ schließt), Gala/Hallen-Show/Bewertung per Esc.
    if (await page.locator('.dr-root').count()) {
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      await page.locator('.dr-root .dg-go:has-text("Weiter")').first().click({ timeout: 2000 }).catch(() => {});
    }
    for (const s of ['.gb-root', '.rb2-overlay']) if (await page.locator(s).count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    // Hallen-Show: „Alles simulieren“, dann „Schließen“ (Siegerehrung).
    for (let k = 0; k < 20 && await page.locator('.ix-root').count(); k++) {
      const close = page.locator('.ix-root .ix-btn:has-text("Schließen")').first();
      const all = page.locator('.ix-root .ix-btn:has-text("Alles simulieren"):not([disabled])').first();
      if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});
      else if (await all.isVisible().catch(() => false)) await all.click().catch(() => {});
      await page.waitForTimeout(700);
    }
    for (const sel of ['button:has-text("Simulieren")', 'button:has-text("Zum Spielbericht")', 'button:has-text("Überspringen")', 'button:has-text("Schließen")', '.modal-overlay .modal-close']) {
      const b = page.locator(sel).first();
      if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
    }
    const w = page.locator('button').filter({ hasText: /^\s*Weiter\s*$/i }).first();
    if (await w.isVisible().catch(() => false)) await w.click().catch(() => {});
    await page.waitForTimeout(2000);
    const d = await page.locator('body').innerText().then((t) => t.match(/\w+, \d{1,2}\. \w+ (19|20)\d\d/)?.[0]).catch(() => '?');
    if (d !== last) { console.log(`  Zeitlauf: ${d}`); last = d; stuck = 0; }
    else if (++stuck === 4) await page.screenshot({ path: `${outDir}/${prefix}_debug_haengt.png` });
  }
  if (seen) {
    await page.waitForTimeout(1200); await page.screenshot({ path: `${outDir}/${prefix}_8_bilanz_a.png` });
    await page.waitForTimeout(3300); await page.screenshot({ path: `${outDir}/${prefix}_8_bilanz_b.png` });
    await page.waitForTimeout(5500); await page.screenshot({ path: `${outDir}/${prefix}_8_bilanz_c.png` });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await closeModals();
    await openCampPage();
    await shot('9_archiv');
  } else console.log('Zusammenfassung nicht erschienen.');
}
console.log(errors.length ? errors.join('\n') : 'Keine JS-Fehler.');
await browser.close();
server.close();
