// Screenshots Editor › Wettbewerbe › Spieltage & Anstoßzeiten (Meisterliga 2024/25, 1. Liga Deutschland 2021/22 bearbeitet).
//   node tests/match-times-shots.mjs [ausgabeordner]   – Voraussetzung `npm run build`.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { pickOption, optionsOf } from './select3.mjs';
import { goSec } from './editor-nav.mjs';

const outDir = process.argv[2] || 'test-output/match-times';
await mkdir(outDir, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(await readFile(join('dist', path))); } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(base + 'editor/');
await page.waitForSelector('.ed-nav-item');
await goSec(page, 'competitions');
await page.waitForSelector('.ed-comp-main[data-comp="ec"]');
const toSeason = async (s) => {
  const i = (await optionsOf(page, page.locator('.ed-comp-pick'))).findIndex((o) => o.label.startsWith(s));
  await pickOption(page, page.locator('.ed-comp-pick'), { index: Math.max(0, i) });
  await page.waitForTimeout(200);
};
await toSeason('2025/26');
await page.locator('[data-part="times"]').scrollIntoViewIfNeeded();
await page.screenshot({ path: `${outDir}/1-meisterliga.png` });
await page.locator('.ed-comp-list input').fill('Deutschland');
await page.locator('.ed-comp-item[data-rowid="league:ger:1"]').click();
await toSeason('2021/22');
await page.locator('[data-act="kickoffs-edit"]').click();
await page.waitForTimeout(150);
await page.locator('[data-part="times"]').scrollIntoViewIfNeeded();
await page.screenshot({ path: `${outDir}/2-liga-bearbeiten.png` });
await page.locator('.ed-comp-list input').fill('Landesmeister');
await page.locator('.ed-comp-list input').fill('');
await page.locator('.ed-comp-item[data-rowid="ec"]').click();
await toSeason('1975/76');
await page.locator('[data-part="times"]').scrollIntoViewIfNeeded();
await page.screenshot({ path: `${outDir}/3-landesmeister-1975.png` });
console.log(errors.length ? `Fehler: ${errors.join(' | ')}` : 'ok');
await browser.close(); server.close();
