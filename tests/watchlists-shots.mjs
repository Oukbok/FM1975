// Screenshots Transfermarkt › Beobachtung mit eigenen Listen (Wunsch Pascal: keine automatischen
// Listen, eigene anlegen, Spieler verschieben). Ablauf nur über die Oberfläche: im Transfermarkt
// mehrere Spieler per Strg-Klick markieren → Rechtsklick „n Spieler beobachten“, einen per Knopf
// „Beobachten“; in der Beobachtung zwei Listen anlegen, angehakte Spieler und eine einzelne Zeile
// verschieben, eine Liste umbenennen, Löschen-Abfrage. Prüft Seite/Box-Überlauf, abgeschnittene Texte,
// ausgeblendete Spalten, Reiter mit Anzahl, keine Kapselformen (Radius ≤ 8 px) in den neuen Teilen.
//   npm run build && node tests/watchlists-shots.mjs [ordner]   (SAVE=…, VIEW=1366x768, PREFIX=…)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption } from './select3.mjs';

const outDir = process.argv[2] || 'test-output/watchlists';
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
const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-50-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
const nav = async (sub) => {
  await page.locator('.hd-nav-item:has-text("Transfermarkt")').first().click(); await page.waitForTimeout(250);
  await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(800);
};

async function check(name) {
  const r = await page.evaluate(() => {
    const out = [];
    const se = document.scrollingElement;
    if (se.scrollHeight > se.clientHeight + 1) out.push('Seite scrollt');
    for (const box of document.querySelectorAll('.dbox')) {
      const bb = box.getBoundingClientRect();
      for (const el of box.querySelectorAll('.wl-row *, .wl-new *, .wl-tools *, .wl-act *, .mk-bulk *, .mk-bar *')) {
        const b = el.getBoundingClientRect();
        if (!b.width) continue;
        if (b.right > bb.right + 1 || b.left < bb.left - 1) out.push(`außerhalb: ${el.className || el.tagName}`);
        const cs = getComputedStyle(el);
        if (parseFloat(cs.borderTopLeftRadius) > 8 && !el.classList.contains('toggle')) out.push(`Radius ${cs.borderTopLeftRadius}: ${el.className}`);
        if (el.children.length === 0 && el.textContent?.trim() && el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && !el.closest('.wl-name')) out.push(`abgeschnitten: ${el.className} „${el.textContent.trim().slice(0, 40)}“`);
      }
      const body = box.querySelector('.dbox-body');
      if (body && body.querySelector('.wl-lists') && body.scrollHeight > body.clientHeight + 1) out.push('Box „Deine Listen“ scrollt');
    }
    const t = document.querySelector('.mk-table');
    if (t && t.parentElement && t.offsetWidth > t.parentElement.clientWidth + 1) out.push('Tabelle zu breit');
    const drop = t?.getAttribute('data-drop');
    if (drop) out.push(`Spalten ausgeblendet: ${drop}`);
    // abgeschnittene Listennamen nur, wenn der Name kurz ist
    for (const n of document.querySelectorAll('.wl-name > span')) if (n.scrollWidth > n.clientWidth + 1 && n.textContent.length < 18) out.push(`Listenname abgeschnitten: ${n.textContent}`);
    return out;
  });
  const tabs = await page.locator('.sub3-tabs .tab').allInnerTexts();
  await page.screenshot({ path: `${outDir}/${pre}${name}.png` });
  console.log(`${name}: ${r.length ? r.join(' | ') : 'ok'}  · Reiter: ${tabs.map((t) => t.replace(/\s+/g, ' ')).join(' | ')}`);
  if (r.length) errors.push(`${name}: ${r.join(' | ')}`);
}

// 1) Transfermarkt: 6 Spieler markieren → Rechtsklick „… beobachten“, dazu einer per Knopf
await nav('Transfermarkt');
const rows = page.locator('.mk-table tbody tr');
for (let i = 1; i <= 6; i++) await rows.nth(i).click({ modifiers: ['Control'], position: { x: 120, y: 10 } });
await rows.nth(3).click({ button: 'right', position: { x: 120, y: 10 } }); await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/${pre}01_rechtsklick_gruppe.png` });
await page.locator('.pcm-item:has-text("Spieler beobachten")').click(); await page.waitForTimeout(250);
await rows.nth(8).click({ position: { x: 120, y: 10 } }); await page.waitForTimeout(250);
await page.locator('.mib-small').nth(0).click(); await page.waitForTimeout(200);
await rows.nth(9).click({ button: 'right', position: { x: 120, y: 10 } }); await page.waitForTimeout(200);
await page.locator('.pcm-item:has-text("Beobachten (Beobachtet)")').click().catch(() => errors.push('Rechtsklick „Beobachten“ fehlt'));
await page.waitForTimeout(200);

// 2) Beobachtung: Standardliste
await nav('Beobachtung');
await check('02_beobachtet');
// 3) zwei Listen anlegen
for (const n of ['Rechtsverteidiger', 'Für den Sommer']) {
  await page.locator('.wl-new input').fill(n);
  await page.locator('.wl-new button:has-text("Anlegen")').click(); await page.waitForTimeout(250);
}
await page.locator('.sub3-tabs .tab').first().click(); await page.waitForTimeout(300);
// 4) drei Zeilen anhaken → in „Rechtsverteidiger“
const wr = page.locator('.mk-table tbody tr');
for (let i = 0; i < 3; i++) await wr.nth(i).locator('.mk-c-check').click();
await page.waitForTimeout(150);
await check('03_auswahl');
await pickOption(page, page.locator('.mk-bulk .sel3'), { label: 'Rechtsverteidiger' }); await page.waitForTimeout(300);
// 5) einzelne Zeile über „Verschieben …“ → „Für den Sommer“
await pickOption(page, page.locator('.wl-act .sel3').first(), { label: 'Für den Sommer' }); await page.waitForTimeout(300);
// offene Auswahl einer Zeile fotografieren
await page.locator('.wl-act .sel3').first().click(); await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/${pre}04_verschieben_auswahl.png` });
await page.keyboard.press('Escape'); await page.waitForTimeout(150);
await check('05_nach_verschieben');
// 6) Liste „Rechtsverteidiger“ öffnen, umbenennen
await page.locator('.sub3-tabs .tab:has-text("Rechtsverteidiger")').click(); await page.waitForTimeout(300);
await check('06_rechtsverteidiger');
await page.locator('.wl-tools button:has-text("Umbenennen")').click(); await page.waitForTimeout(150);
await check('07_umbenennen');
await page.locator('.wl-row.edit input').fill('Außen rechts'); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
// 7) Löschen-Abfrage für „Für den Sommer“
await page.locator('.wl-row:has-text("Für den Sommer") .wl-name').click(); await page.waitForTimeout(250);
await page.locator('.wl-tools button:has-text("Löschen")').click(); await page.waitForTimeout(150);
await check('08_loeschen_frage');
await page.locator('.wl-row.edit button:has-text("Abbrechen")').click(); await page.waitForTimeout(150);
const counts = await page.locator('.sub3-tabs .tab').allInnerTexts();
const norm = (t) => t.toLowerCase().replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
const n = (s) => Number(counts.map(norm).find((t) => t.startsWith(norm(s)))?.match(/(\d+)$/)?.[1] ?? -1);
if (n('Außen rechts') !== 3 || n('Für den Sommer') !== 1 || n('Beobachtet') !== 4) errors.push(`Anzahl je Reiter falsch: ${counts.map(norm).join(' | ')}`);
// 8) leere Liste
await page.locator('.wl-new input').fill('Torhüter'); await page.locator('.wl-new button:has-text("Anlegen")').click(); await page.waitForTimeout(300);
await check('09_leere_liste');
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
await browser.close(); server.close();
if (errors.length) process.exit(1);
