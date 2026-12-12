// Screenshots „Gegnerbericht vor dem Spiel“ (screens/prematch/OppReportWindow.tsx):
//   npm run build && node tests/oppreport-shots.mjs [ordner]   (VIEW=1366x768 für die kleine Prüfgröße)
// Ablauf: Vorlage „Test 10 Jahre“ laden, bis zum Bericht laufen, Bild; „Weiter zur Aufstellung“ → Aufstellung (Bild,
// Kopf der Box „Taktik“ zeigt „Gegnerbericht x/y“); Vorschau wieder öffnen → Bericht in der Vorschau (Bild). JS-Fehler = Abbruch.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { walkToPrematch } from './prematch-walk.mjs';

const outDir = process.argv[2] || 'test-output/oppreport';
await mkdir(outDir, { recursive: true });
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.addInitScript(() => { try { localStorage.setItem('fmTestReport', '1'); } catch { /* egal */ } });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log(`${c ? 'OK  ' : 'FEHL'} ${m}`); };

await walkToPrematch(page, 'Bericht');
ok(await page.locator('.opr-root').isVisible(), 'Gegnerbericht kommt vor der Vorschau');
await page.waitForTimeout(600);
await page.screenshot({ path: `${outDir}/1-bericht-${W}.png` });
const over = await page.evaluate(() => [...document.querySelectorAll('.opr-root .pmw, .opr-root .pmw-foot, .opr-root .pmr-head')].filter((e) => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2).map((e) => e.className));
ok(over.length === 0, `Kein Überlauf im Fenster ${over.join(', ')}`);
ok(await page.locator('.opr-root .pmr-fit li').count() >= 1, 'Empfehlungen mit Haken');
await page.click('.opr-root .opr-next');
await page.waitForTimeout(1200);
ok(!(await page.locator('.pm-root').isVisible().catch(() => false)), 'Nach „Weiter“ kein Fenster mehr offen');
ok(await page.locator('.lu-page').isVisible().catch(() => false), 'Aufstellungsseite geöffnet');
const head = await page.locator('.lu-prep').innerText().catch(() => '');
ok(/Gegnerbericht \d\/\d/.test(head), `Box „Taktik“: ${head}`);
await page.screenshot({ path: `${outDir}/2-aufstellung-${W}.png` });
await page.locator('.hd-continue.pm-next').first().click().catch(() => {});
await page.waitForTimeout(1000);
ok(await page.locator('.pm-root:not(.opr-root)').isVisible().catch(() => false), 'Vorschau über die Kopfleiste wieder offen, Bericht nicht erneut');
await page.click('.pm-report-btn');
await page.waitForTimeout(600);
await page.screenshot({ path: `${outDir}/3-vorschau-bericht-${W}.png` });
for (const e of errors) console.log(e);
ok(errors.length === 0, 'Keine JS-Fehler');
await browser.close(); server.close();
process.exit(fails ? 1 : 0);
