import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
const srv = createServer(async (q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; try { r.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { r.writeHead(404).end(); } }).listen(0);
const out = process.argv[2]; const base = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch(); const errs = [];
for (const [w, h] of [[3840, 2160], [1920, 1080], [1366, 768]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto(base); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: `${out}/start-${w}.png` });
  await pg.goto(base + 'editor/'); await pg.waitForTimeout(1500);
  await pg.screenshot({ path: `${out}/editor-${w}.png` });
  const bb = await pg.locator('.ed-brand').boundingBox();
  if (bb) await pg.screenshot({ path: `${out}/editor-logo-${w}.png`, clip: bb });
  await pg.close();
}
console.log(errs.length ? errs.join('\n') : 'ok'); await b.close(); srv.close();
