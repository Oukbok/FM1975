// Screenshots Reiter „Charakter“ im Spielerprofil (Wunsch Pascal: Charakterwerte sichtbar):
// eigener Spieler (+ Tooltip, Allgemein, Bericht), fremder Spieler mit mittlerer Kenntnis
// (Transfermarkt), wenig und viel Kenntnis (Spielerpool nach Kenntnis sortiert).
//   npm run build && node tests/character-shots.mjs [ordner]   (VIEW=1366x768, SAVE=…)
// Meldet äußeres Scrollen, Überlauf von Reitern/Reiterinhalt und abgeschnittene Texte.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
const root = process.cwd();
const outDir = process.argv[2] || 'test-output/character';
await mkdir(outDir, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join(root, 'dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vw, height: vh } });
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const raw = await readFile(process.env.SAVE || join(root, 'public/saves/test-10-jahre.txt'), 'utf8');
await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
await page.reload();
await page.click('text=Spiel laden');
await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
await page.waitForTimeout(1500);
for (let i = 0; i < 3 && await page.locator('.bf-continue').count(); i++) { await page.locator('.bf-continue').click(); await page.waitForTimeout(200); }
const nav = async (main, sub) => {
  await page.locator(`.hd-nav-item:has-text("${main}")`).first().click(); await page.waitForTimeout(250);
  if (sub) { await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click(); await page.waitForTimeout(500); }
};
async function check(name) {
  const r = await page.evaluate(() => {
    const out = [];
    const m = document.querySelector('.pp-modal');
    if (!m) return ['kein Profil offen'];
    if (m.scrollHeight - m.clientHeight > 2) out.push('Fenster scrollt');
    for (const sel of ['.pp2-tabs', '.pp2-tabbody', '.pp3-actbar']) {
      const el = document.querySelector(sel);
      if (el && (el.scrollHeight - el.clientHeight > 2 || el.scrollWidth - el.clientWidth > 2)) out.push(`${sel} läuft über (${el.scrollHeight - el.clientHeight}/${el.scrollWidth - el.clientWidth})`);
    }
    const tabs = [...document.querySelectorAll('.pp2-tabs .tab')];
    const nav = document.querySelector('.pp2-tabs');
    if (nav && tabs.length) { const last = tabs[tabs.length - 1].getBoundingClientRect(); if (last.right > nav.getBoundingClientRect().right + 1) out.push('Reiter abgeschnitten'); }
    for (const w of document.querySelectorAll('.chs-word, .chs-lbl')) if (w.scrollWidth - w.clientWidth > 1) out.push('Text abgeschnitten: ' + w.textContent);
    return out;
  });
  for (const x of r) errors.push(`${name}: ${x}`);
}
async function charTab(name) {
  await page.locator('.pp-modal .pp2-tabs .tab:has-text("Charakter")').click(); await page.waitForTimeout(300);
  await check(name);
  await page.screenshot({ path: `${outDir}/${name}.png` });
  const words = await page.locator('.chs-word').allInnerTexts();
  console.log(name, '|', await page.locator('.pp2-char .pp-section-right').first().innerText(), '|', words.join(', '));
}
const close = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(200); if (await page.locator('.pp-modal').count()) { await page.locator('.pp-modal .pp2-close').first().click(); await page.waitForTimeout(200); } };
try {
  await nav('Kader', 'Kader');
  await page.locator('.dtable tbody tr').nth(3).click(); await page.waitForTimeout(400);
  await charTab('eigen');
  // Tooltip
  await page.locator('.chs-row').nth(3).locator('.itip').hover(); await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/eigen_tooltip.png` });
  await page.mouse.move(0, 0);
  await page.locator('.pp-modal .pp2-tabs .tab:has-text("Allgemein")').click(); await page.waitForTimeout(300); await check('eigen_allgemein');
  await page.screenshot({ path: `${outDir}/eigen_allgemein.png` });
  await page.locator('.pp-modal .pp2-tabs .tab:has-text("Bericht")').click(); await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/eigen_bericht.png` });
  await close();
} catch (e) { errors.push('eigen: ' + e.message.split('\n')[0]); }
try {
  await nav('Transfermarkt', 'Transfermarkt');
  await page.locator('.dtable tbody tr').nth(2).click(); await page.waitForTimeout(500);
  await charTab('fremd_mittel'); await close();
} catch (e) { errors.push('mittel: ' + e.message.split('\n')[0]); }
for (const [dir, name] of [['asc', 'fremd_wenig'], ['desc', 'fremd_viel']]) try {
  await page.setViewportSize({ width: 1920, height: 1080 }); await page.waitForTimeout(300);
  await nav('Transfermarkt', 'Spielerpool');
  const th = page.locator('th.mk-sort.mk-c-know').first();
  await th.click(); await page.waitForTimeout(500);
  let first = await page.locator('.dtable tbody tr').first().locator('.mk-know').getAttribute('aria-label').catch(() => '');
  console.log('sort', dir, 'first know:', first.replace(/\s+/g, ' '));
  const pc = (t) => Number((t || '').match(/(\d+) %/)?.[1] ?? -1);
  const want = { test: (t) => dir === 'asc' ? pc(t) < 45 : pc(t) >= 90 };
  if (!want.test(first)) { await th.click(); await page.waitForTimeout(500); first = await page.locator('.dtable tbody tr').first().locator('.mk-know').getAttribute('aria-label').catch(() => ''); console.log('  resort:', first.replace(/\s+/g, ' ')); }
  await page.setViewportSize({ width: vw, height: vh }); await page.waitForTimeout(500);
  await page.locator('.dtable tbody tr').first().click(); await page.waitForTimeout(600);
  await charTab(name); await close();
} catch (e) { errors.push(name + ': ' + e.message.split('\n')[0]); }
console.log(errors.length ? errors.join('\n') : 'ok');
await browser.close(); server.close();
