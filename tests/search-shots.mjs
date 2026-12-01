// Screenshots + Ablauf der Suche in der Kopfleiste (Wunsch Pascal): geschlossen, Strg+K, mehrere
// Suchbegriffe, Tastatur (↓/Enter öffnet Profil, Esc), „/“ + Seite, „Alle Ergebnisse“ mit Reitern,
// Zuletzt gesucht; misst die Rechenzeit je Tastendruck im Browser und prüft Überlauf/Radien.
//   npm run build && node tests/search-shots.mjs [ordner]   (VIEWS=1920x1080,1366x768  SAVE=…  TEMPLATE="Test 60 Jahre")
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/search';
await mkdir(outDir, { recursive: true });
const views = (process.env.VIEWS || '1920x1080,1366x768').split(',').map((v) => v.split('x').map(Number));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const errors = [];
const raw = await readFile(process.env.SAVE || 'public/saves/liga1-2025.txt', 'utf8');

for (const [vw, vh] of views) {
  const tag = `${vw}`;
  const page = await browser.newPage({ viewport: { width: vw, height: vh } });
  page.on('pageerror', (e) => errors.push(`${tag} JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate((r) => { for (const k of Object.keys(localStorage)) if (k.startsWith('fm_search_recent')) localStorage.removeItem(k); localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  // TEMPLATE="Test 60 Jahre": Vorlage aus der Liste (große Stände passen nicht in den localStorage).
  const loadBtn = process.env.TEMPLATE ? `.card:has-text("${process.env.TEMPLATE}") button:has-text("Laden")` : '.card:has(button:has-text("Löschen")) button:has-text("Laden")';
  await page.locator(loadBtn).first().click({ timeout: 60000 }).catch(async (e) => { await page.screenshot({ path: `${outDir}/${tag}_laden_fehler.png` }); throw e; });
  await page.waitForSelector('.hd-bar', { timeout: 180000 });
  await page.waitForTimeout(1800);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  const shot = (n) => page.screenshot({ path: `${outDir}/${tag}_${n}.png` });
  await shot('01_kopfleiste');
  // Kopfleiste: nichts abgeschnitten/überlappt (Navigation, Suche, Verein)
  const hdr = await page.evaluate(() => {
    const r = (s) => document.querySelector(s)?.getBoundingClientRect();
    // Suche sitzt im Bereichskopf unter dem Vereinswappen: Abstand zum letzten Reiter/Kennzahl davor
    const nav = document.querySelector('.hd-nav'); const btn = r('.srch-btn'); const last = [...document.querySelectorAll('.ah-left .tn-sub-item, .ah-left .ah-fact')].pop()?.getBoundingClientRect();
    return { navOverflow: nav ? nav.scrollWidth > nav.clientWidth + 1 : false, gap: btn && last ? btn.left - last.right : null };
  });
  if (hdr.navOverflow) errors.push(`${tag}: Hauptnavigation läuft über (Suche nimmt zu viel Platz)`);
  if (hdr.gap != null && hdr.gap < 4) errors.push(`${tag}: Suche überlappt die Reiter im Bereichskopf (${hdr.gap}px)`);
  // Wunsch Pascal: Suche linksbündig auf Linie mit dem Vereinswappen der Kopfleiste (±1 px), auf jeder Seite gleich
  const crestX = () => page.evaluate(() => {
    const c = document.querySelector('.hd-bar .hd-club > :first-child')?.getBoundingClientRect();
    const b = document.querySelector('.ah-right .srch-btn')?.getBoundingClientRect();
    return c && b ? { crest: c.left, btn: b.left } : null;
  });
  const cx = await crestX();
  console.log(`${tag}: Wappen x=${cx?.crest.toFixed(1)}, Suche x=${cx?.btn.toFixed(1)}`);
  if (!cx || Math.abs(cx.crest - cx.btn) > 1) errors.push(`${tag}: Suche nicht auf Linie mit dem Wappen (${JSON.stringify(cx)})`);

  // Strg+K öffnet, Eingabe hat Fokus
  await page.keyboard.press('Control+k');
  await page.waitForSelector('.srch-input', { timeout: 5000 });
  await page.waitForTimeout(400);
  await shot('02_leer');
  // Offenes Feld + Vorschau wachsen nach rechts: links == Wappen, rechts vor dem Datum, keine Reiter überdeckt
  const fld = await page.evaluate(() => {
    const r = (s) => document.querySelector(s)?.getBoundingClientRect();
    const root = r('.srch-root'), pop = r('.srch-pop'), date = r('.tn-date'), crest = r('.hd-bar .hd-club > :first-child');
    const last = [...document.querySelectorAll('.ah-left .tn-sub-item, .ah-left .ah-fact')].pop()?.getBoundingClientRect();
    return { left: root?.left, right: Math.max(root?.right ?? 0, pop?.right ?? 0), w: root?.width, date: date?.left, crest: crest?.left, last: last?.right };
  });
  console.log(`${tag}: offenes Feld ${fld.left?.toFixed(1)}–${fld.right?.toFixed(1)} (${fld.w?.toFixed(0)} px), Datum ab ${fld.date?.toFixed(1)}, letzter Reiter bis ${fld.last?.toFixed(1)}`);
  if (fld.left == null || Math.abs(fld.left - fld.crest) > 1) errors.push(`${tag}: offenes Feld nicht am Wappen (${fld.left} vs. ${fld.crest})`);
  if (fld.right > fld.date - 4) errors.push(`${tag}: offenes Feld überlappt das Datum (${fld.right} > ${fld.date})`);
  if (fld.last != null && fld.left < fld.last + 4) errors.push(`${tag}: offenes Feld überdeckt die Reiter`);
  const typeMs = [];
  const typeSlow = async (s) => {
    for (const ch of s) {
      await page.keyboard.type(ch);
      await page.waitForTimeout(30);
      const m = await page.evaluate(() => window.__fmSearch);
      if (m) typeMs.push(m.ms);
    }
    await page.waitForTimeout(250);
  };
  await typeSlow('müller');
  await shot('03_mueller');
  await page.fill('.srch-root .srch-input', '');
  await typeSlow('hamburg');
  await shot('04_hamburg');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(150);
  await shot('05_tastatur');
  const activeName = await page.locator('.srch-pop .srch-row.on .srch-name').innerText();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  const opened = await page.evaluate(() => !!document.querySelector('.club-modal, .cm-root, .cp-root, [class*="club-modal"], .pm-root, .modal-overlay'));
  await shot('06_enter_profil');
  if (!opened) errors.push(`${tag}: Enter auf „${activeName}“ öffnet kein Profil`);
  if (await page.locator('.srch-root').count()) errors.push(`${tag}: Suche bleibt nach Enter offen`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  for (let i = 0; i < 3 && await page.locator('.modal-close, .cm-close').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); }

  // „/“ + Seite (Unterpunkt Kartenverkauf)
  await page.mouse.click(5, vh - 5);
  await page.keyboard.press('/');
  await page.waitForSelector('.srch-input');
  await typeSlow('kartenv');
  await shot('07_seite');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  const onTickets = await page.locator('.tn-sub-item[aria-current="page"]:has-text("Kartenverkauf")').count();
  if (!onTickets) errors.push(`${tag}: Enter auf Seite Kartenverkauf öffnet die Seite nicht`);
  await shot('08_kartenverkauf');
  const cx2 = await crestX();
  if (!cx2 || Math.abs(cx2.btn - cx.btn) > 0.5) errors.push(`${tag}: Suche springt beim Seitenwechsel (${cx.btn} → ${cx2?.btn})`);

  // Zuletzt gesucht + Teilwort/Akzente + Alle Ergebnisse
  await page.keyboard.press('Control+k'); await page.waitForSelector('.srch-input'); await page.waitForTimeout(300);
  await shot('09_zuletzt');
  if (!(await page.locator('.srch-pop .srch-gh:has-text("Zuletzt")').count())) errors.push(`${tag}: „Zuletzt gesucht“ fehlt`);
  await typeSlow('son');
  await shot('10_son');
  await page.locator('.srch-all').click();
  await page.waitForTimeout(800);
  await shot('11_alle');
  const tabs = await page.locator('.srx-tab').count();
  if (tabs < 2) errors.push(`${tag}: Alle Ergebnisse ohne Reiter`);
  await page.locator('.srx-tab:has-text("Spieler")').first().click().catch(() => errors.push(`${tag}: Reiter Spieler fehlt`));
  await page.waitForTimeout(500);
  await shot('12_alle_spieler');
  // Wissenssystem: fremde Spieler zeigen eine Spanne (mind. eine Zeile mit „–“)
  const strs = await page.locator('.srx-body .srch-str').allInnerTexts();
  if (strs.length && !strs.some((t) => /\d+–\d+/.test(t))) errors.push(`${tag}: keine Stärke-Spanne bei fremden Spielern`);
  // Radien/Überlauf
  const lay = await page.evaluate(() => {
    const bad = [];
    for (const el of document.querySelectorAll('.srx-panel, .srx-panel *')) {
      const cs = getComputedStyle(el); const r = parseFloat(cs.borderTopLeftRadius); const h = el.getBoundingClientRect().height;
      if (r > 8 && h > 0 && r >= h / 2 - 1 && !el.closest('.pa-photo')) bad.push(`Pille: ${el.className}`);
      if ((el.classList.contains('srch-name') || el.classList.contains('srch-sub-t')) && el.scrollWidth > el.clientWidth + 1) bad.push(`abgeschnitten: ${el.textContent}`);
    }
    const p = document.querySelector('.srx-panel')?.getBoundingClientRect();
    if (p && (p.right > innerWidth || p.bottom > innerHeight)) bad.push('Fenster ragt aus dem Bild');
    return bad.slice(0, 5);
  });
  for (const b of lay) errors.push(`${tag}: ${b}`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  if (await page.locator('.srx-panel').count()) errors.push(`${tag}: Esc schließt „Alle Ergebnisse“ nicht`);
  await shot('13_nach_esc');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  if (await page.locator('.srch-root').count()) errors.push(`${tag}: Esc schließt die Suche nicht`);
  // Wettbewerb + Land
  await page.keyboard.press('Control+k'); await page.waitForSelector('.srch-input');
  await typeSlow('england');
  await shot('14_england');
  await page.locator('.srch-pop .srch-row[data-kind="comp"]').first().click().catch(() => errors.push(`${tag}: kein Wettbewerb zu „england“`));
  await page.waitForTimeout(1000);
  await shot('15_liga_england');
  const sel = await page.locator('.cmp-select .sel3').first().innerText().catch(() => '');
  if (!/England/.test(sel)) errors.push(`${tag}: Liga aus der Suche zeigt nicht England (${sel})`);

  // Pokal eines anderen Landes → Statistiken › Nationale Pokale mit diesem Land
  await page.keyboard.press('Control+k'); await page.waitForSelector('.srch-input');
  await typeSlow('pokal england');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1000);
  await shot('16_pokal_england');
  const selC = await page.locator('.cmp-select .sel3').first().innerText().catch(() => '');
  const full = await page.locator('.cmp-fullname').innerText().catch(() => '');
  if (!/England/.test(selC) || !/England/.test(full)) errors.push(`${tag}: Pokal aus der Suche zeigt nicht England (${selC} | ${full})`);
  const cut = await page.evaluate(() => { const e = document.querySelector('.cmp-fullname'); return e ? e.scrollWidth > e.clientWidth + 1 : true; });
  if (cut) errors.push(`${tag}: voller Wettbewerbsname fehlt oder ist abgeschnitten`);
  const m = await page.evaluate(() => window.__fmSearch);
  const max = Math.max(...typeMs), avg = typeMs.reduce((a, b) => a + b, 0) / Math.max(1, typeMs.length);
  console.log(`${tag}: je Taste ${typeMs.map((x) => x.toFixed(0)).join(" ")}`);
  console.log(`${tag}: Index ${m?.n} Einträge, Aufbau ${m?.build?.toFixed(0)} ms; Suche je Tastendruck Ø ${avg.toFixed(1)} ms, höchstens ${max.toFixed(1)} ms`);
  // Grenze 30 ms je Tastendruck; ein einzelner Ausreißer (Speicherbereinigung, ausgelasteter Rechner)
  // wird gemeldet, mehrere sind ein Fehler. Die reine Rechenzeit misst npm run test:search.
  const over = typeMs.filter((x) => x > 30).length;
  if (over > 1) errors.push(`${tag}: ${over} Tastendrücke über 30 ms (höchstens ${max.toFixed(1)} ms)`);
  else if (over === 1) console.log(`${tag}: Hinweis – ein Ausreißer ${max.toFixed(1)} ms`);
  await page.close();
}
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close(); server.close();
if (errors.length) process.exit(1);
