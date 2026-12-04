// Misst alle Spielertabellen (.pl-table): Tabellenbreite, Spaltenbreiten, Platzbedarf der Spielerspalte.
//   npm run build && node tests/plwidth-probe.mjs [ordner]   (SAVE=…, VIEW=1920x1080, ONLY=…)
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/plwidth';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.goto(url());
const raw = await readFile(process.env.SAVE || 'public/saves/test-10-jahre.txt', 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
await closeAll(page);
const nav = async (main, sub) => {
  await closeAll(page);
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click();
  await page.waitForTimeout(250);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(700); }
};
const measure = async (name) => {
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/${name}.png` });
  const res = await page.evaluate(() => [...document.querySelectorAll('table.pl-table')].filter((t) => t.offsetParent).map((t) => {
    const ths = [...t.querySelectorAll('thead th')];
    const cols = ths.map((th) => `${(th.className.match(/pl-w-[\w-]+/) || ['?'])[0].slice(5)}=${Math.round(th.getBoundingClientRect().width)}`);
    let need = 0, over = 0;
    t.querySelectorAll('.pl-player').forEach((p) => {
      const cell = p.closest('td'); const cs = getComputedStyle(cell);
      const inner = cell.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      // natürliche Breite: Inhalt ohne Kürzung
      const clone = p.cloneNode(true); clone.style.cssText = 'position:absolute;visibility:hidden;max-width:none;width:max-content';
      clone.querySelectorAll('*').forEach((e) => { e.style.overflow = 'visible'; e.style.maxWidth = 'none'; });
      cell.appendChild(clone); const w = clone.getBoundingClientRect().width; clone.remove();
      need = Math.max(need, w); if (w > inner + 0.5) over++;
    });
    let clip = 0; t.querySelectorAll('td').forEach((td) => { if (td.scrollWidth > td.clientWidth + 1) clip++; });
    return { table: Math.round(t.getBoundingClientRect().width), wrap: Math.round(t.parentElement.clientWidth), cols: cols.join(' '), playerNeed: Math.round(need), playerCut: over, cellsOverflow: clip };
  }));
  console.log(name, JSON.stringify(res, null, 1));
};
const CASES = {
  markt: async () => { await nav('Transfermarkt', 'Transfermarkt'); await measure('markt'); },
  pool: async () => { await nav('Transfermarkt', 'Spielerpool'); await measure('pool'); },
  beobachtung: async () => { await nav('Transfermarkt', 'Beobachtung'); await measure('beobachtung'); },
  leihen: async () => { await nav('Transfermarkt', 'Leihen'); await measure('leihen'); },
  kader: async () => { await nav('Kader', 'Kader'); await measure('kader'); },
  vertraege: async () => { await nav('Kader', 'Verträge'); await measure('vertraege'); },
  kabine: async () => { await nav('Kader', 'Kabine'); await page.locator('.sub3-tabs button:has-text("Spieler"), .subtabs button:has-text("Spieler")').first().click({ timeout: 1500 }).catch(() => {}); await measure('kabine'); },
  aufstellung: async () => { await nav('Aufstellung', 'Aufstellung'); await measure('aufstellung'); },
  jugend: async () => { await nav('Jugend', 'Jugend'); await measure('jugend'); },
  verein: async () => {
    await nav('Wettbewerbe', 'Liga');
    await page.locator('.app-main .club-link').nth(2).click();
    await page.waitForSelector('.cmx-modal', { timeout: 5000 });
    await page.locator('.cmx-modal button:has-text("Kader"), .cmx-modal [role="tab"]:has-text("Kader")').first().click({ timeout: 2000 }).catch(() => {});
    await measure('vereinsprofil-kader');
  },
};
for (const [k, run] of Object.entries(CASES)) {
  if (only && !only.includes(k)) continue;
  try { await run(); } catch (e) { errors.push(`${k}: ${String(e.message).split('\n')[0]}`); }
}
console.log(errors.length ? errors.join('\n') : 'Keine JS-Fehler.');
await browser.close(); server.close();
