// Screenshots + Prüfung der geschätzten Werte fremder Spieler (game/knowledge.ts `shownPlayer`,
// components/EstValue.tsx): Vereinsprofil (Kader), Spielerprofil eines fremden Spielers (alle
// Reiter), Infokarte, Gegner-Seite, Leihkandidaten. Prüft: Spannen sichtbar, nichts abgeschnitten/übergelaufen,
// keine JS-Fehler. 1920×1080 und 1366×768.
//   npm run build && node tests/estimate-shots.mjs [ordner]   (SAVES=a,b Standard test-10-jahre + test-50-jahre)
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, basename } from 'node:path';
import { chromium } from 'playwright';

const outDir = process.argv[2] || 'test-output/estimate';
const SAVES = (process.env.SAVES || 'public/saves/test-10-jahre.txt,public/saves/test-50-jahre.txt').split(',');
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join(process.env.DIST || 'dist', path))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const errors = [], fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };

async function setup(vp, save) {
  const page = await browser.newPage({ viewport: vp });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(url);
  const raw = await readFile(save, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1800);
  for (let k = 0; k < 5; k++) {
    if (await page.locator('.pm-root').isVisible().catch(() => false)) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); continue; }
    const bf = page.locator('.bf-modal .bf-continue, .bf-continue').first();
    if (await bf.isVisible().catch(() => false)) { await bf.click(); await page.waitForTimeout(400); continue; }
    break;
  }
  return page;
}
async function goto(page, cat, sub) {
  await page.locator(`.hd-nav-item:has-text("${cat}")`).first().click();
  await page.waitForTimeout(250);
  await page.locator(`.tn-sub-item:has-text("${sub}")`).first().click();
  await page.waitForTimeout(700);
}
/** Spannen im Bereich: Zahl, abgeschnittene/übergelaufene Spannen. */
async function audit(page, sel) {
  return page.evaluate((sel) => {
    const root = document.querySelector(sel);
    if (!root) return null;
    const rng = [...root.querySelectorAll('.est-rng')];
    const clip = rng.filter((e) => {
      const r = e.getBoundingClientRect();
      let p = e.parentElement;
      while (p && p !== root.parentElement) {
        const cs = getComputedStyle(p);
        if (cs.overflow !== 'visible' || cs.overflowX !== 'visible') { const q = p.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) return true; }
        p = p.parentElement;
      }
      return e.scrollWidth > e.clientWidth + 1;
    }).map((e) => e.textContent);
    const wrapped = rng.filter((e) => e.getBoundingClientRect().height > 1.7 * parseFloat(getComputedStyle(e).fontSize)).map((e) => e.textContent);
    return { n: rng.length, clip, wrapped };
  }, sel);
}

for (const save of SAVES) {
  const tagS = basename(save, '.txt');
  for (const vp of [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }]) {
    const tag = `${tagS}_${vp.width}`;
    const page = await setup(vp, save);
    // Vereinsprofil eines fremden Vereins (Wettbewerbe › Liga)
    await goto(page, 'Wettbewerbe', 'Liga');
    await page.locator('.cmp-table tbody tr:not(.me) .club-link').nth(3).click();
    await page.waitForTimeout(700);
    await page.locator('.cmx-tabs .tab').nth(1).click();
    await page.waitForTimeout(500);
    let a = await audit(page, '.cmx-modal');
    check(!!a && a.clip.length === 0 && a.wrapped.length === 0, `${tag} Vereinskader: ${a?.n} Spannen, abgeschnitten ${a?.clip.join(',')} umgebrochen ${a?.wrapped.join(',')}`);
    await page.screenshot({ path: `${outDir}/${tag}_vereinskader.png` });
    // Spielerprofil des fünftbesten Spielers
    await page.locator('.cmx-modal .dtable tbody tr.clickable').nth(4).click();
    await page.waitForTimeout(900);
    for (const t of ['Allgemein', 'Charakter', 'Details', 'Statistiken', 'Bericht']) {
      await page.locator('.pp2-tabs .tab', { hasText: new RegExp(`^${t}$`) }).click().catch(() => {});
      await page.waitForTimeout(400);
      a = await audit(page, '.pp2');
      check(!!a && a.clip.length === 0 && a.wrapped.length === 0, `${tag} Profil ${t}: ${a?.n} Spannen, abgeschnitten ${a?.clip.join(',')} umgebrochen ${a?.wrapped.join(',')}`);
      await page.screenshot({ path: `${outDir}/${tag}_profil_${t.toLowerCase()}.png` });
    }
    const over = await page.evaluate(() => { const c = document.querySelector('.pp2-skill-cols'); return c ? c.scrollHeight - c.clientHeight : -1; });
    // Hinweis: bei 1366×768 scrollt die Box schon vorher um eine Zeile (Vorlage vor der Änderung gleich).
    console.log(`info ${tag} Fähigkeiten: Überhang ${over} px`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    // Gegner-Seite
    await goto(page, 'Aufstellung', 'Gegner');
    a = await audit(page, '.display-content');
    check(!!a && a.clip.length === 0, `${tag} Gegner: ${a?.n} Spannen, abgeschnitten ${a?.clip.join(',')}`);
    await page.screenshot({ path: `${outDir}/${tag}_gegner.png` });
    // Leihkandidaten anderer Vereine (Transfermarkt › Leihen) + Infokarte über den Info-Knopf
    await goto(page, 'Transfermarkt', 'Leihen');
    a = await audit(page, '.display-content');
    check(!!a && a.clip.length === 0, `${tag} Leihen: ${a?.n} Spannen, abgeschnitten ${a?.clip.join(',')}`);
    await page.screenshot({ path: `${outDir}/${tag}_leihen.png` });
    const btns = page.locator('tr:has(.est-rng) .pc-ibtn');
    const n = await btns.count();
    if (n) {
      await btns.nth(Math.min(2, n - 1)).hover();
      await page.waitForTimeout(500);
      a = await audit(page, '.pc-card');
      if (a) {
        check(a.clip.length === 0 && a.wrapped.length === 0, `${tag} Infokarte: ${a.n} Spannen, abgeschnitten ${a.clip.join(',')} umgebrochen ${a.wrapped.join(',')}`);
        await page.screenshot({ path: `${outDir}/${tag}_infokarte.png` });
      }
    }
    await page.close();
  }
}
await browser.close();
server.close();
check(errors.length === 0, `keine JS-Fehler (${errors.slice(0, 3).join(' | ')})`);
console.log(fails.length ? `\n${fails.length} Fehler` : '\nalles ok');
process.exit(fails.length ? 1 : 0);
