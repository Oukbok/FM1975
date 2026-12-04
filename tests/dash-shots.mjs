// Screenshots der Zentrale (Newscenter-Aufbau, src/views/office/dash/).
//   npm run build && node tests/dash-shots.mjs [ordner]
//   Standard-Spielstand: Vorlage „Test 10 Jahre“ (public/saves/test-10-jahre.txt); anderer mit SAVE=…,
//   Präfix der Dateinamen mit PREFIX=… (z. B. PREFIX=2012).
// Je Auflösung 1920×1080 und 1366×768: Zentrale, Nachricht gewählt, Übersicht aufgeklappt.
// Meldet JS-Fehler, Seiten-Scroll und Boxen, deren Inhalt über den Rand ragt.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/dash';
const prefix = process.env.PREFIX ? process.env.PREFIX + '_' : '';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);

const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }); // Bildlaufleisten wie im Spiel zeigen
const errors = [];

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${w}: JS-Fehler: ${e.message}`));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
  // Offene Popups (Briefing u. a.) schließen.
  for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
  await page.locator('.hd-nav-item:has-text("Zentrale")').first().click();
  await page.waitForTimeout(500);

  const check = async (n) => {
    const r = await page.evaluate(() => {
      const out = [];
      const m = document.querySelector('.app-main');
      if (m && m.scrollHeight - m.clientHeight > 2) out.push(`Seite scrollt (${m.scrollHeight - m.clientHeight}px)`);
      const d = document.querySelector('.dz');
      if (d) {
        const b = d.getBoundingClientRect();
        if (b.right > window.innerWidth + 1) out.push('Zentrale breiter als das Fenster');
        for (const el of d.querySelectorAll('.dz-col, .dz-news, .dz-w')) {
          if (el.scrollWidth - el.clientWidth > 2) out.push(`${el.className}: waagrechter Überlauf ${el.scrollWidth - el.clientWidth}px`);
        }
      } else out.push('Zentrale (.dz) fehlt');
      return out;
    });
    for (const x of r) errors.push(`${w} ${n}: ${x}`);
  };
  const shot = async (n) => { await page.waitForTimeout(300); await check(n); await page.screenshot({ path: `${outDir}/${prefix}${n}_${w}.png` }); };

  const step = async (n, fn) => { try { await fn(); } catch (e) { errors.push(`${w} ${n}: ${e.message.split('\n')[0]}`); } };
  await shot('zentrale');
  // Zweite Nachricht wählen (Lesebereich), dann ggf. eine mit Spielergesicht.
  await step('nachricht', async () => {
    const rows = page.locator('.dz-msg');
    if (await rows.count() > 1) { await rows.nth(1).click(); await shot('nachricht'); }
    const withFace = page.locator('.dz-msg[data-player="1"]');
    if (await withFace.count()) { await withFace.first().click(); await shot('nachricht_spieler'); }
  });
  // Lesebereich (Wunsch Pascal): gleiche Inhaltsbreite für kurze und lange Nachrichten –
  // die Bildlaufleiste liegt im Rand außerhalb des Textes.
  await step('lesebreite', async () => {
    const rows = page.locator('.dz-msg');
    const n = Math.min(await rows.count(), 14);
    const seen = new Map();
    for (let i = 0; i < n; i++) {
      await rows.nth(i).click(); await page.waitForTimeout(120);
      const r = await page.evaluate(() => {
        const t = document.querySelector('.dz-rtext');
        if (!t) return null;
        const cs = getComputedStyle(t);
        const k = t.getBoundingClientRect().width / t.offsetWidth;
        const read = document.querySelector('.dz-read').getBoundingClientRect();
        return { w: Math.round(t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), scroll: t.scrollHeight > t.clientHeight + 1,
          bar: Math.round((t.getBoundingClientRect().right - read.right) / k) };
      });
      if (r) seen.set(`${r.w}|${r.scroll}`, r);
      if (r && r.scroll && !seen.has('shot-long')) { seen.set('shot-long', r); await shot('nachricht_lang'); }
      if (r && !r.scroll && !seen.has('shot-short')) { seen.set('shot-short', r); await shot('nachricht_kurz'); }
    }
    const widths = new Set([...seen.entries()].filter(([k]) => !k.startsWith('shot')).map(([, r]) => r.w));
    if (widths.size > 1) errors.push(`${w} lesebreite: Lesebereich ändert die Breite (${[...widths].join('/')}px)`);
    if (!seen.has('shot-long')) errors.push(`${w} lesebreite: keine Nachricht mit Bildlaufleiste gefunden`);
  });
  // Links Boxen nur so hoch wie ihr Inhalt (Rest in den Abständen), beide Spalten oben und unten bündig; Newscenter senkrecht mittig zwischen
  // Oberkante der obersten und Unterkante der untersten Seitenbox; keine Box abgeschnitten (Wunsch Pascal 4.12.2026).
  await step('spalten', async () => {
    const r = await page.evaluate(() => {
      const k = document.querySelector('.dz').getBoundingClientRect().width / document.querySelector('.dz').offsetWidth;
      const news = document.querySelector('.dz-news')?.getBoundingClientRect();
      const ws = [...document.querySelectorAll('.dz-col > .dz-w')].map((w) => w.getBoundingClientRect());
      if (!news || !ws.length) return { missing: true };
      const top = Math.min(...ws.map((x) => x.top)), bot = Math.max(...ws.map((x) => x.bottom));
      const cols = [...document.querySelectorAll('.dz-col')].map((c) => {
        const col = c.getBoundingClientRect();
        const list = [...c.querySelectorAll(':scope > .dz-w')];
        const last = list[list.length - 1]?.getBoundingClientRect();
        const cut = list.filter((w) => w.scrollHeight - w.clientHeight > 1).map((w) => w.querySelector('.dz-wt')?.textContent);
        return { name: c.className, over: last ? Math.round((last.bottom - col.bottom) / k) : 0, gap: last ? Math.round((bot - last.bottom) / k) : 0, cut };
      });
      return { off: Math.round(((news.top + news.bottom) / 2 - (top + bot) / 2) / k), cols };
    });
    if (r.missing) { errors.push(`${w} spalten: Newscenter oder Boxen fehlen`); return; }
    if (Math.abs(r.off) > 2) errors.push(`${w} spalten: Newscenter nicht mittig zwischen den Seitenboxen (${r.off}px)`);
    for (const x of r.cols) {
      if (x.gap > 2) errors.push(`${w} ${x.name}: unten nicht bündig (${x.gap}px)`);
      if (x.over > 1) errors.push(`${w} ${x.name}: ragt ${x.over}px über die Spalte`);
      if (x.cut.length) errors.push(`${w} ${x.name}: abgeschnitten: ${x.cut.join(', ')}`);
    }
  });
  // Zeitlauf kurz an: Kalender-Überblendung erscheint über der Zentrale.
  await step('zeitlauf', async () => {
  const go = page.locator('button:has-text("Weiter")').first();
  if (await go.count()) {
    await go.click(); await page.waitForTimeout(900);
    await page.screenshot({ path: `${outDir}/${prefix}zeitlauf_${w}.png` });
    const pause = page.locator('button:has-text("Pause")').first();
    if (await pause.count()) await pause.click();
    await page.waitForTimeout(800);
    for (let i = 0; i < 4; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150); }
    await page.locator('.hd-nav-item:has-text("Zentrale")').first().click().catch(() => {});
    await shot('nach_zeitlauf');
  }
  });
  await page.close();
}

await browser.close();
server.close();
console.log(errors.length ? errors.join('\n') : 'Keine Fehler.');
console.log(`Screenshots: ${outDir}`);
