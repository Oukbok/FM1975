// Leertaste am Spieltag (Wunsch Pascal 12/2026): Vorschau „Nächstes Spiel“ per Esc schließen,
// dann Leertaste → Vorschau ist wieder da; nochmal Leertaste → Anpfiff in der hervorgehobenen
// Spielart (Textmodus bzw. Schnell simulieren). Früher passierte nach Esc auf Leertaste nichts.
//   npm run build && node tests/prematch-space.mjs
import { chromium } from 'playwright';
import { serveDist } from './popup-probe.mjs';
import { startNewGame } from './newgame-flow.mjs';
import { walkToPrematch } from './prematch-walk.mjs';

const { server, url } = serveDist();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.setDefaultTimeout(8000);
const errors = [];
page.on('pageerror', (e) => errors.push('JS-Fehler: ' + e.message));
await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const done = async (code, msg) => {
  console.log(msg); for (const e of errors) console.log(e);
  if (code) await page.screenshot({ path: 'test-output/prematch-space-fehler.png' }).catch(() => {});
  await browser.close(); server.close(); process.exit(code);
};
const abort = (m) => done(1, 'FEHLER: ' + m);
const visible = (sel) => page.locator(sel).first().isVisible().catch(() => false);
const waitFor = async (sel, ms = 8000) => { for (let t = 0; t < ms; t += 200) { if (await visible(sel)) return true; await page.waitForTimeout(200); } return false; };
const waitGone = async (sel, ms = 8000) => { for (let t = 0; t < ms; t += 200) { if (!(await visible(sel))) return true; await page.waitForTimeout(200); } return false; };

await page.goto(url());
await startNewGame(page);
await walkToPrematch(page, 'Erstes eigenes Spiel', 150, abort);

// 1) Esc schließt die Vorschau, Kopfleiste zeigt „Nächstes Spiel“.
await page.keyboard.press('Escape');
if (!(await waitGone('.pm-root'))) await abort('Esc schließt die Vorschau nicht');
if (!(await waitFor('.hd-continue.pm-next'))) await abort('Kopfleiste zeigt nach Esc nicht „Nächstes Spiel“');

// 2) Leertaste öffnet die Vorschau wieder (statt nichts zu tun).
await page.keyboard.press('Space');
if (!(await waitFor('.pm-root'))) await abort('Leertaste nach Esc öffnet die Vorschau nicht wieder');
console.log('ok: Leertaste nach Esc öffnet die Vorschau');

// 3) Leertaste in der Vorschau pfeift an (hervorgehobene Spielart, Standard Textmodus).
const primary = (await page.locator('.pm-go-btn.primary').first().innerText().catch(() => '')).trim();
await page.keyboard.press('Space');
if (!(await waitGone('.pm-root'))) await abort('Leertaste in der Vorschau startet das Spiel nicht');
const started = primary.includes('Textmodus') ? await waitFor('.tm-root', 15000) : await waitGone('.hd-continue.pm-next', 15000);
if (!started) await abort(`Spiel startet nach Leertaste nicht (Spielart „${primary}“)`);
console.log(`ok: Leertaste startet das Spiel („${primary}“)`);
await done(errors.length ? 1 : 0, errors.length ? 'FEHLER: JS-Fehler' : 'Leertaste am Spieltag: alles ok');
