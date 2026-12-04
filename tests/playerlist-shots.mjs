// Screenshots aller eigenen Spielertabellen (Paket 5 „Alle Spielertabellen wie im Transfermarkt“):
// Kader › Kader, Verträge, Kabine, Aufstellung, Jugend, Leihen, Vereinsprofil › Kader und der
// Wechsel-Bildschirm im Spiel (Textmodus). Vorher/Nachher-Vergleich je PR.
//   npm run build && node tests/playerlist-shots.mjs [ordner]   (SAVE=…, VIEW=1366x768, ONLY=kader,aufstellung …)
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serveDist, closeAll } from './popup-probe.mjs';

const outDir = process.argv[2] || 'test-output/playerlists';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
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
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(600); }
};
const shot = async (name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${outDir}/${name}.png` }); console.log('  ' + name); };
const click = (sel) => page.locator(sel).first().click({ timeout: 3000 });

const CASES = {
  kader: async () => { await nav('Kader', 'Kader'); await shot('kader'); },
  vertraege: async () => { await nav('Kader', 'Verträge'); await shot('vertraege'); },
  kabine: async () => {
    await nav('Kader', 'Kabine');
    await page.locator('.sub3-tabs button:has-text("Spieler"), .subtabs button:has-text("Spieler")').first().click({ timeout: 1500 }).catch(() => {});
    await shot('kabine');
  },
  aufstellung: async () => { await nav('Aufstellung', 'Aufstellung'); await shot('aufstellung'); },
  jugend: async () => { await nav('Jugend', 'Jugend'); await shot('jugend'); },
  leihen: async () => { await nav('Transfermarkt', 'Leihen'); await shot('leihen'); },
  verein: async () => {
    await nav('Wettbewerbe', 'Liga');
    await page.locator('.app-main .club-link').nth(2).click();
    await page.waitForSelector('.cmx-modal', { timeout: 5000 });
    await page.locator('.cmx-modal button:has-text("Kader"), .cmx-modal [role="tab"]:has-text("Kader")').first().click({ timeout: 2000 }).catch(() => {});
    await shot('vereinsprofil-kader');
  },
  wechsel: async () => {
    await closeAll(page);
    for (let k = 0; k < 60 && !(await page.locator('.pm-root').count()); k++) {
      if (await page.locator('.hd-continue.pm-next').count()) { await click('.hd-continue.pm-next'); break; }
      if (await page.locator('.modal-overlay, .rb2-overlay, .gb-root, .tw-panel, .dr-root, .cr-root').count()) { await closeAll(page); continue; }
      if (!(await page.locator('.hd-continue.running').count())) await page.locator('.hd-continue').first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(2000);
    }
    await click('.pm-root button:has-text("Textmodus")'); await page.waitForTimeout(1500);
    await page.locator('.tm-rpanel .tm-tabs >> text=Team').first().click({ timeout: 3000 }).catch(() => {});
    await click('.tm-change-btn'); await page.waitForTimeout(500);
    await shot('wechsel-im-spiel');
  },
};
for (const [k, run] of Object.entries(CASES)) {
  if (only && !only.includes(k)) continue;
  try { await run(); } catch (e) { errors.push(`${k}: ${String(e.message).split('\n')[0]}`); }
}
console.log(errors.length ? errors.join('\n') : 'Keine JS-Fehler.');
await browser.close(); server.close();
