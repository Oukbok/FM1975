// Prüft alle Verweise im Spielerprofil (Nation, Verein im Kopf, Knopf „Vereinsprofil“, Vereine in der Historie):
// Profil von vielen Stellen aus öffnen (Seiten, Rechtsklick, Vereinsprofil › Kader), jeden Verweis anklicken und
// prüfen, dass das neue Fenster wirklich OBEN liegt (Mitte des Bildschirms gehört ihm).
//   npm run build && node tests/profile-links.mjs   (SAVE=… anderer Spielstand, VIEW=1366x768)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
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
const fails = [];
let checks = 0;
const settle = (ms = 350) => page.waitForTimeout(ms);
async function closePrematch() {
  for (let i = 0; i < 4 && await page.locator('.pm-root').count(); i++) { await page.locator('.pm-root .modal-close').first().click({ force: true }).catch(() => {}); await settle(500); }
}
async function closeAll() {
  for (let i = 0; i < 6; i++) {
    const c = page.locator('.cnx-modal .modal-close, .cmx-modal .modal-close, .pp-modal .pp2-close, .pp-modal .modal-close');
    if (!await c.count()) break;
    // Profile als Seite (ui/profilePage.ts) haben keinen Schließen-Knopf: Esc schließt das oberste.
    if (await page.locator('.prof-page').count()) { await page.keyboard.press('Escape'); await settle(200); continue; }
    await c.last().click({ force: true }).catch(() => {}); await settle(200);
  }
}
/** Neues Fenster (Selektor) muss die Bildschirmmitte besitzen. */
async function topIs(sel) {
  return page.evaluate((sel) => {
    const m = [...document.querySelectorAll(sel)].pop();
    if (!m) return 'nicht geöffnet';
    const r = m.getBoundingClientRect();
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 120));
    return e && m.contains(e) ? 'ok' : `liegt verdeckt (oben: ${e?.className?.baseVal ?? e?.className})`;
  }, sel);
}
/** Alle Verweise eines offenen Profils prüfen; reopen() öffnet dasselbe Profil erneut. */
async function probeLinks(where, reopen) {
  const probes = [
    ['Nation', '.pp-modal .pp2-kv .cflag-link', '.cnx-modal'],
    ['Flagge im Kopf', '.pp-modal .pp2-title .cflag[data-country]', '.cnx-modal'],
    ['Verein im Kopf', '.pp-modal .pp2-club .club-link', '.cmx-modal'],
    ['Knopf Vereinsprofil', '.pp-modal .pp3-actbar button:has-text("Vereinsprofil"):not([disabled])', '.cmx-modal'],
  ];
  for (const [name, sel, target] of probes) {
    if (!await page.locator('.pp-modal').count()) { await reopen(); await settle(); }
    const l = page.locator(sel).last();
    if (!await l.count()) continue;
    const before = await page.locator(target).count();
    await l.click({ force: true }).catch(() => {}); await settle(700);
    const n = await page.locator(target).count();
    const res = n > before || (target === '.cmx-modal' && n) ? await topIs(target) : 'nicht geöffnet';
    checks++;
    if (res !== 'ok') fails.push(`${where} › ${name}: ${res}`);
    await closeAll(); await reopen(); await settle();
  }
  // Historie: Vereine der Stationen
  const tab = page.locator('.pp-modal .pp-tabs button:has-text("Historie")');
  if (await tab.count()) {
    await tab.click(); await settle();
    const c = page.locator('.pp-modal .pp2-tabbody .club-link').first();
    if (await c.count()) { await c.click({ force: true }); await settle(700); checks++; const r = await topIs('.cmx-modal'); if (r !== 'ok') fails.push(`${where} › Historie-Verein: ${r}`); }
  }
  await closeAll();
}
const nav = async (main, sub) => {
  await closePrematch(); await closeAll();
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click(); await settle(300);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await settle(450); }
};
const ROWS = '.dtable tbody tr, .mk-row, .lu-row[data-pid], .pl-row, .dlist-row.clickable';
async function viaPage(main, sub, how = 'click') {
  const where = `${main}${sub ? ' › ' + sub : ''}${how === 'right' ? ' (Rechtsklick)' : ''}`;
  try {
    await nav(main, sub);
    const open = async () => {
      if (await page.locator('.pp-modal').count()) return;
      const row = page.locator(ROWS).nth(2);
      if (!await row.count()) return;
      if (how === 'right') { await row.click({ button: 'right' }); await settle(250); await page.locator('.pcm-layer >> text=Spielerprofil').first().click().catch(() => {}); }
      else { await row.click(); await settle(300); if (!await page.locator('.pp-modal').count()) await row.dblclick().catch(() => {}); }
      await settle(400);
    };
    await open();
    if (!await page.locator('.pp-modal').count()) { console.log(`– ${where}: kein Profil gefunden`); return; }
    await probeLinks(where, open);
    console.log(`✓ ${where}`);
  } catch (e) { fails.push(`${where}: ${e.message.split('\n')[0]}`); await closeAll(); }
}
await settle(2500); await closePrematch();
await viaPage('Kader', 'Kader');
await viaPage('Kader', 'Kader', 'right');
await viaPage('Kader', 'Verträge');
await viaPage('Aufstellung', 'Aufstellung');
await viaPage('Training', 'Trainingsplan');
await viaPage('Transfermarkt', 'Transfermarkt');
await viaPage('Transfermarkt', 'Transfermarkt', 'right');
await viaPage('Transfermarkt', 'Spielerpool');
// Zentrale: Spielerprofil aus dem Newscenter (Portal-Fenster)
try {
  await nav('Zentrale');
  const open = async () => {
    if (await page.locator('.pp-modal').count()) return;
    const b = page.locator('.app-main .dz-rface, .app-main button.b3:has-text("Spielerprofil"), .app-main .dz-tr.clickable').first();
    if (await b.count()) { await b.click({ force: true }); await settle(500); }
  };
  await open();
  if (await page.locator('.pp-modal').count()) { await probeLinks('Zentrale', open); console.log('✓ Zentrale'); }
  else console.log('– Zentrale: kein Profil gefunden');
} catch (e) { fails.push('Zentrale: ' + e.message.split('\n')[0]); await closeAll(); }
// Vereinsprofil › Kader › Spieler (Profil liegt im Vereinsfenster)
try {
  await nav('Zentrale');
  const open = async () => {
    if (await page.locator('.cmx-overlay .pp-modal').count()) return;
    if (!await page.locator('.cmx-modal').count()) { await page.locator('.app-main .club-link').first().click({ force: true, timeout: 3000 }).catch(() => {}); await settle(600); }
    await page.locator('.cmx-modal .cmx-tabs button:has-text("Kader")').first().click({ timeout: 3000 }).catch(() => {}); await settle(400);
    await page.locator('.cmx-modal .dlist-row.clickable').nth(2).click({ timeout: 3000 }).catch(() => {}); await settle(500);
  };
  await open();
  if (await page.locator('.cmx-overlay .pp-modal').count()) { await probeLinks('Vereinsprofil › Kader', open); console.log('✓ Vereinsprofil › Kader'); }
  else console.log('– Vereinsprofil › Kader: kein Profil gefunden');
} catch (e) { fails.push('Vereinsprofil › Kader: ' + e.message.split('\n')[0]); }

console.log(`\n${checks} Verweise geprüft.`);
for (const f of [...errors, ...fails]) console.log('FEHLER ' + f);
await browser.close(); server.close();
process.exit(fails.length || errors.length ? 1 : 0);
