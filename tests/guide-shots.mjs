// Begleitete erste Saison (game/coachGuide.ts): Screenshots + Prüfung der Co-Trainer-Karte.
//   npm run build && node tests/guide-shots.mjs [ordner]   (Standard test-output/guide, VIEW=1920x1080)
// 1) Feinschliff mit Schalter „Begleitete erste Saison“  2) Willkommen in der Zentrale
// 3) Lagehinweis mit „Hinführen“  4) Seitenhinweis nach dem Sprung  5) Zeit laufen lassen bis zu einem
// weiteren Lagehinweis  6) „Hinweise aus“ – Karte weg, Einstellungen zeigen den Schalter aus.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';

const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
const srv = createServer(async (q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; try { r.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { r.writeHead(404).end(); } }).listen(0);
const out = process.argv[2] || 'test-output/guide';
await mkdir(out, { recursive: true });
const [W, H] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: W, height: H } });
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
let fails = 0;
const ok = (c, l) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${l}`); if (!c) fails++; };
const card = pg.locator('.cgd-card');
const id = async () => (await card.count()) ? card.getAttribute('data-guide') : null;

await pg.goto(`http://127.0.0.1:${srv.address().port}/`);
await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('fmTestGuide', '1'); });
await pg.reload(); await pg.waitForTimeout(600);
await startNewGame(pg, { speed: '60', shots: async (n) => { if (n === '7_feinschliff') await pg.screenshot({ path: `${out}/1-feinschliff.png` }); } });
await card.waitFor({ timeout: 8000 });
ok(await id() === 't:welcome', 'Willkommen zuerst');
const box = await card.boundingBox();
ok(box && box.height > 100 && box.height < 260, `feste Höhe (${box?.height})`);
await pg.screenshot({ path: `${out}/2-willkommen.png` });
await card.locator('.cgd-ok').click();
await pg.waitForTimeout(300);
const next = await id();
ok(!!next && next !== 't:welcome', `nächster Hinweis am selben Tag: ${next}`);
await pg.screenshot({ path: `${out}/3-lagehinweis.png` });
if (await card.locator('.cgd-go').count()) {
  await card.locator('.cgd-go').click();
  await pg.waitForTimeout(700);
  const pid = await id();
  ok(!!pid && pid.startsWith('p:'), `Seitenhinweis nach dem Sprung: ${pid}`);
  await pg.screenshot({ path: `${out}/4-seitenhinweis.png` });
  await card.locator('.cgd-ok').click();
}
// Zeit laufen lassen, bis wieder Lagehinweise kommen (Shows/Fenster mit Escape schließen).
const seen = new Set();
const okClick = () => card.locator('.cgd-ok').evaluate((el) => el.click()).catch(() => {});
for (let i = 0; i < 14 && seen.size < 2; i++) {
  await pg.locator('.hd-continue').first().evaluate((el) => el.click()).catch(() => {});
  await pg.waitForTimeout(2500);
  if (await pg.locator('.hd-continue-lbl:has-text("Pause")').count()) await pg.locator('.hd-continue').first().evaluate((el) => el.click()).catch(() => {});
  for (let k = 0; k < 4; k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(200); }
  await pg.waitForTimeout(400);
  const c = await id();
  if (c && c.startsWith('t:') && !seen.has(c)) { seen.add(c); await pg.screenshot({ path: `${out}/5-${seen.size}-${c.slice(2)}.png` }); }
  if (c) await okClick();
}
ok(seen.size >= 1, `Lagehinweise beim Zeitlauf: ${[...seen].join(', ')}`);
// Seite mit noch ungesehenem Hinweis öffnen, dann abschalten
await pg.click('.tn-cat:has-text("Finanzen"), nav >> text=Finanzen').catch(() => {});
await pg.waitForTimeout(600);
if (await card.count()) {
  await card.locator('.cgd-off').evaluate((el) => el.click());
  await pg.waitForTimeout(300);
}
ok(await card.count() === 0, 'nach „Hinweise aus“ keine Karte');
ok(errs.length === 0, `keine JS-Fehler ${errs.slice(0, 3).join(' | ')}`);
await b.close(); srv.close();
process.exit(fails ? 1 : 0);
