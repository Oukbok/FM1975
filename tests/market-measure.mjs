// Messung Spielerlisten (Transfermarkt + Spielerpool): Geldspalten einzeilig in voller Schrift?
// Gekürzte Namen? Je Spielstand und Bildschirmgröße.
//   npm run build && node tests/market-measure.mjs   (SAVES=a.txt,b.txt  VIEWS=1920x1080,1366x768  POOLPAGES=3)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';

const SAVES = (process.env.SAVES || 'test-3-jahre.txt,ddr-1980.txt,italien-1985.txt,england-1992.txt,frankreich-2000.txt,spanien-2005.txt,liga1-2025.txt,test-60-jahre.txt').split(',');
const VIEWS = (process.env.VIEWS || '3840x2160,2560x1440,1920x1080,1366x768').split(',');
const POOLPAGES = Number(process.env.POOLPAGES || 3);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.wav': 'audio/wav' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();

/** Im Browser: alle Zeilen der sichtbaren Tabelle prüfen. */
const scan = () => {
  const t = document.querySelector('.mk.pl table.pl-table');
  if (!t) return null;
  const th = t.querySelector('th.pl-w-money'), tp = t.querySelector('th.pl-w-player');
  const out = { rows: 0, wrap: 0, small: 0, cut: 0, cutNames: [], longest: '', need: 0, needB: 0, needS: 0, fs: 0, room: 0, colMoney: th?.offsetWidth ?? 0, colPlayer: tp?.offsetWidth ?? 0, ex: [] };
  for (const tr of t.querySelectorAll('tbody tr')) {
    out.rows++;
    for (const m of tr.querySelectorAll('.pl-money')) {
      const td = m.closest('td'); const cs = getComputedStyle(td);
      const fsTd = parseFloat(cs.fontSize), fsM = parseFloat(getComputedStyle(m).fontSize);
      // Breite in voller Schrift, gemessen in der Zelle (Layout-px, unabhängig von der Skalierung des Spielrahmens)
      const probe = document.createElement(m.tagName); probe.className = 'pl-money'; probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-size:${fsTd}px`; probe.textContent = m.textContent;
      td.appendChild(probe); const need = probe.offsetWidth; probe.remove();
      const room = td.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      out.fs = fsTd; if (m.tagName === 'B') out.needB = Math.max(out.needB, need); else out.needS = Math.max(out.needS, need);
      if (need > out.need) { out.need = need; out.longest = m.textContent; out.room = room; }
      const twoLines = m.getClientRects().length > 1 || m.offsetHeight > fsM * 1.6;
      if (twoLines || m.classList.contains('wrap')) { out.wrap++; if (out.ex.length < 4) out.ex.push(m.textContent); }
      else if (fsM < fsTd - 0.05) { out.small++; if (out.ex.length < 4) out.ex.push(m.textContent); }
    }
    const n = tr.querySelector('.pl-pname');
    if (n && n.scrollWidth > n.clientWidth + 1) { out.cut++; if (out.cutNames.length < 5) out.cutNames.push(n.textContent); }
  }
  return out;
};

for (const view of VIEWS) {
  const [vw, vh] = view.split('x').map(Number);
  for (const save of SAVES) {
    const page = await browser.newPage({ viewport: { width: vw, height: vh } });
    page.on('pageerror', (e) => console.log('JS-Fehler', save, e.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const raw = await readFile(join('public/saves', save), 'utf8');
    await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
    await page.reload();
    await page.click('text=Spiel laden');
    await page.click('.card:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
    await page.waitForTimeout(1500);
    for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
    const nav = async (main, sub) => {
      await page.locator(`.hd-nav-item:has-text("${main}")`).first().click({ force: true }); await page.waitForTimeout(250);
      if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click({ force: true }); await page.waitForTimeout(600); }
    };
    const res = [];
    // Fenster „Nächstes Spiel“ o. Ä. aus dem Weg (Stand am Spieltag)
    await page.evaluate(() => document.querySelectorAll('.pm-root').forEach((e) => { e.style.display = 'none'; }));
    try {
    await nav('Transfermarkt', 'Transfermarkt');
    res.push(['TM', await page.evaluate(scan)]);
    await nav('Transfermarkt', 'Spielerpool'); await page.waitForTimeout(600);
    for (let p = 0; p < POOLPAGES; p++) {
      res.push([`Pool${p + 1}`, await page.evaluate(scan)]);
      const nx = page.locator('button[aria-label="Nächste Seite"]');
      if (!(await nx.count()) || await nx.isDisabled()) break;
      await nx.click({ force: true }); await page.waitForTimeout(400);
    }
    } catch (e) { console.log(`${view} ${save}: Abbruch ${e.message.split('\n')[0]}`); }
    for (const [k, o] of res) {
      if (!o) { console.log(`${view} ${save} ${k}: keine Tabelle`); continue; }
      console.log(`${view} ${save} ${k}: Zeilen ${o.rows} · zweizeilig ${o.wrap} · kleiner ${o.small} · Namen gekürzt ${o.cut} · Spalten Geld ${o.colMoney}/Spieler ${o.colPlayer} · längster „${o.longest}“ braucht ${o.need.toFixed(1)} von ${o.room.toFixed(1)} (Wert ${o.needB.toFixed(1)}, Gehalt ${o.needS.toFixed(1)}, Schrift ${o.fs})${o.ex.length ? ' · z. B. ' + o.ex.join(' | ') : ''}${o.cutNames.length ? ' · gekürzt: ' + o.cutNames.join(', ') : ''}`);
    }
    await page.close();
  }
}
await browser.close(); server.close();
