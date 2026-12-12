// Speicher und Ladezeiten im Browser (Wunsch Pascal 12/2026: „Spiel schneller und sparsamer“).
// Misst je Spielstand in einem frischen Browser-Kontext:
//   Hauptmenü sichtbar (ms), JS-Heap im Hauptmenü (nach GC), übertragenes JS bis zum Menü,
//   Laden des Spielstands bis zur Spieloberfläche (ms), JS-Heap nach dem Laden (nach GC),
//   Speicher des Seitenprozesses (RSS), Seitenwechsel (Summe/teuerste, warm) und Heap danach.
//   npm run build && node tests/perf-browser.mjs [läufe=1]
//   SAVES=public/saves/test-25-jahre.txt,public/saves/test-50-jahre.txt (Standard) · DIST=ordner · THROTTLE=4
//   PAGES=0 ohne Seitenwechsel · OUT=datei.json
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { gzipSync } from 'node:zlib';
import lz from 'lz-string';

const runs = Number(process.argv[2] ?? 1);
const throttle = Number(process.env.THROTTLE ?? 1);
const DIST = process.env.DIST ?? 'dist';
const SAVES = (process.env.SAVES ?? 'public/saves/test-25-jahre.txt,public/saves/test-50-jahre.txt').split(',').filter(Boolean);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let probe = null; // Inhalt der untergeschobenen Vorlage
let probeGz = null; // dieselbe als gzip-JSON (wie scripts/build.mjs; alte Builds lesen das Feld nicht)
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  if (path === '/saves/index.json') return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{ file: 'probe.txt', gz: process.env.GZ === '0' ? undefined : 'probe.json.gz', name: 'Probe', clubName: 'Probe', season: '', gameDate: '', generated: '2099-01-01', note: '' }]));
  if (path === '/saves/probe.txt') return res.writeHead(200, { 'Content-Type': 'text/plain' }).end(probe);
  if (path === '/saves/probe.json.gz') return res.writeHead(200, { 'Content-Type': 'application/gzip' }).end(probeGz);
  try { const body = await readFile(join(DIST, path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }).end(body); }
  catch { res.writeHead(404).end(); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;

/** RSS aller Renderer-Prozesse (MB) – ein Kontext offen, also der Seitenprozess. */
const rendererRss = () => {
  try {
    const out = execSync("ps -eo rss,args | grep -- '--type=renderer' | grep -v grep", { encoding: 'utf8' });
    return Math.max(...out.trim().split('\n').map((l) => Number(l.trim().split(/\s+/)[0]) / 1024));
  } catch { return 0; }
};

const browser = await chromium.launch();
const all = [];
for (const file of SAVES) {
  probe = await readFile(file, 'utf8');
  probeGz = gzipSync(Buffer.from(probe.startsWith('LZ1:') ? lz.decompressFromUTF16(probe.slice(4)) : probe, 'utf8'));
  for (let run = 0; run < runs; run++) {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('HeapProfiler.enable');
    const heap = async () => {
      await cdp.send('HeapProfiler.collectGarbage');
      await page.waitForTimeout(200);
      await cdp.send('HeapProfiler.collectGarbage');
      const h = await cdp.send('Runtime.getHeapUsage');
      return +(h.usedSize / 1048576).toFixed(1);
    };
    if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    const r = { save: file, errors };
    let t = Date.now();
    await page.goto(url);
    await page.waitForSelector('.st-btn[data-tone="load"]', { state: 'visible', timeout: 60000 });
    r.menuMs = Date.now() - t;
    r.menuJsKiB = Math.round(await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.js')).reduce((a, e) => a + (e.decodedBodySize || 0), 0)) / 1024);
    await page.waitForTimeout(1500);
    r.menuHeapMB = await heap();
    r.menuRssMB = Math.round(rendererRss());
    await page.click('text=Spiel laden');
    const row = page.locator('.svb-row', { hasText: 'Probe' }).locator('button:has-text("Laden")').first();
    await row.waitFor({ timeout: 30000 });
    if (process.env.HEAPPROF) await cdp.send('HeapProfiler.startSampling', { samplingInterval: 16384 });
    if (process.env.PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
    t = Date.now();
    await row.click();
    await page.waitForSelector('.hd-bar', { state: 'visible', timeout: 180000 });
    r.loadMs = Date.now() - t;
    if (process.env.PROFILE) {
      const { profile } = await cdp.send('Profiler.stop');
      await writeFile(`${process.env.PROFILE}-${run}-${file.split('/').pop()}.cpuprofile`, JSON.stringify(profile));
    }
    for (let i = 0; i < 6; i++) {
      for (const sel of ['button:has-text("Schließen")', 'button:has-text("Weiter zum")', 'button:has-text("Bestätigen")', 'button:has-text("OK")', '.modal-close']) {
        const b = page.locator(sel).first();
        if (await b.isVisible().catch(() => false)) await b.click().catch(() => {});
      }
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(3000);
    r.gameHeapMB = await heap();
    if (process.env.HEAPPROF) {
      const { profile } = await cdp.send('HeapProfiler.getSamplingProfile');
      await cdp.send('HeapProfiler.stopSampling');
      await writeFile(`${process.env.HEAPPROF}-${run}-${file.split('/').pop()}.heapprofile`, JSON.stringify(profile));
    }
    r.gameRssMB = Math.round(rendererRss());
    if (process.env.RUN) {
      // Zeit laufen lassen (Weiter), Fenster schließen, Tage zählen; optional CPU-Profil (RUNPROF=datei).
      const dateOf = () => page.evaluate(() => (document.querySelector('.tn-date')?.textContent || '').trim());
      const d0 = await dateOf();
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
      if (process.env.RUNPROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
      const tEnd = Date.now() + Number(process.env.RUN);
      let days = 0, last = d0;
      while (Date.now() < tEnd) {
        const btn = page.locator('.hd-continue:not(.pm-next):not(.mail):not(.compact)').first();
        const running = await page.locator('.hd-continue.running').count();
        if (!running) {
          for (const sel of ['button:has-text("Simulieren")', '.mrs-foot .hd-continue', 'button:has-text("Weiter"):not(.hd-continue)', '.modal-close', 'button:has-text("Schließen")', 'button:has-text("Weiter zum")', 'button:has-text("OK")', 'button:has-text("Bestätigen")']) {
            const b = page.locator(sel).first();
            if (await b.isVisible().catch(() => false)) await b.click({ timeout: 1000 }).catch(() => {});
          }
          const quick = page.locator('.hd-continue.compact:not(.text)').first();
          if (await quick.isVisible().catch(() => false)) await quick.click({ timeout: 2000 }).catch(() => {});
          else if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 2000 }).catch(() => {});
        }
        await page.waitForTimeout(250);
        const d = await dateOf();
        if (d !== last) { days++; last = d; }
      }
      r.runDays = { from: d0, to: last, changesSeen: days };
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('.png', '-end.png') });
      if (process.env.RUNPROF) { const { profile } = await cdp.send('Profiler.stop'); await writeFile(process.env.RUNPROF, JSON.stringify(profile)); }
    }
    if (process.env.PAGES !== '0') {
      const measure = (sel, idx) => page.evaluate(async ([sel, idx]) => {
        const el = document.querySelectorAll(sel)[idx];
        if (!el) return null;
        const frame = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));
        const t0 = performance.now();
        el.click();
        await frame();
        const limit = t0 + 20000;
        while (document.querySelector('.lazy-page, .lazy-overlay') && performance.now() < limit) await frame();
        return { ms: performance.now() - t0, label: el.textContent.trim() };
      }, [sel, idx]);
      const pages = {};
      const mains = await page.locator('.hd-nav-item').count();
      for (let pass = 0; pass < 2; pass++) {
        for (let m = 0; m < mains; m++) {
          const main = await measure('.hd-nav-item', m);
          const subs = await page.locator('.tn-sub-item').count();
          for (let s = 0; s < subs; s++) {
            const x = await measure('.tn-sub-item', s);
            if (!x) continue;
            const k = `${main?.label ?? m} › ${x.label}`;
            (pages[k] ??= [])[pass] = x.ms;
            const c = page.locator('.modal-close').first();
            if (await c.isVisible().catch(() => false)) await c.click().catch(() => {});
          }
        }
      }
      const rows = Object.entries(pages).map(([k, v]) => ({ k, cold: v[0] ?? 0, warm: v[1] ?? 0 }));
      r.pagesN = rows.length;
      r.pagesColdMs = Math.round(rows.reduce((a, x) => a + x.cold, 0));
      r.pagesWarmMs = Math.round(rows.reduce((a, x) => a + x.warm, 0));
      r.slowest = rows.sort((a, b) => b.warm - a.warm).slice(0, 8).map((x) => `${x.k} ${x.warm.toFixed(0)}/${x.cold.toFixed(0)}`);
      r.afterPagesHeapMB = await heap();
      r.afterPagesRssMB = Math.round(rendererRss());
    }
    all.push(r);
    console.log(JSON.stringify(r, null, 1));
    await ctx.close();
  }
}
await browser.close();
server.close();
if (process.env.OUT) await writeFile(process.env.OUT, JSON.stringify(all, null, 1));
