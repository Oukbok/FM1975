// Screenshots und Prüfungen der Taktik-Seite (Aufstellung › Taktik; Aufbau nach Pascals Vorlage:
// links Mannschaft, Mitte Spielfeld mit Einzeichnungen, rechts gewählter Spieler).
//   node tests/tactics-shots.mjs [ordner]
//   VIEW=1366x768 · SAVE=public/saves/test-10-jahre.txt (sonst neues Spiel 1975) · FORMS=4-3-3,4-4-2,3-5-2 (Formationen,
//   werden unter Aufstellung gewählt) · QUICK=1 (nur die Grundzustände)
// Prüft je Zustand: Seite scrollt nicht, keine Box läuft über, Beschriftungen liegen nicht unter Karten/Legenden,
// keine abgeschnittenen Texte in den Wahl-Boxen und Kacheln, keine Formationswahl auf der Seite.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { startNewGame } from './newgame-flow.mjs';
import { pickOption } from './select3.mjs';

const out = process.argv[2] || 'test-output/tactics';
await mkdir(out, { recursive: true });
const [vw, vh] = (process.env.VIEW || '1920x1080').split('x').map(Number);
const SAVE = process.env.SAVE || '';
const FORMS = (process.env.FORMS ?? '').split(',').filter(Boolean);
const tag = `${SAVE ? 'save' : '1975'}_${vw}`;
const ONLY_FORMS = !!process.env.ONLY_FORMS; // Startformation überspringen
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }).end(await readFile(join('dist', p))); } catch { res.writeHead(404).end(); }
}).listen(0);
// FONTS=1: Schriften wirklich laden (Sofia Sans/Archivo), sonst wie alle Oberflächentests ohne Netz
const FONTS = !!process.env.FONTS;
const proxy = FONTS && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
const browser = await chromium.launch(proxy ? { proxy } : {});
const page = await browser.newPage({ viewport: { width: vw, height: vh }, ignoreHTTPSErrors: FONTS });
const errors = [], fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };
page.on('pageerror', (e) => errors.push(e.message));
if (!FONTS) await page.route(/fonts\.(googleapis|gstatic)\.com/, (x) => x.abort());
await page.goto(`http://127.0.0.1:${server.address().port}/`);
if (SAVE) {
  const raw = await readFile(SAVE, 'utf8');
  await page.evaluate((r) => { localStorage.setItem('fm1980_save_sim', r); localStorage.setItem('fm1980_saves_index', JSON.stringify(['sim'])); }, raw);
  await page.reload();
  await page.click('text=Spiel laden');
  await page.click('.svb-row:has(button:has-text("Löschen")) button:has-text("Laden") >> nth=0');
  await page.waitForTimeout(1500);
  const bf = page.locator('.bfw .bf-continue');
  if (await bf.isVisible().catch(() => false)) await bf.click();
} else await startNewGame(page, {});
if (FONTS) { await page.waitForTimeout(1500); console.log('Schriften:', await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).filter((v, i, a) => a.indexOf(v) === i).join(', '))); }
const goto = async (sub) => {
  await page.locator('.hd-nav-item:has-text("Aufstellung")').click();
  await page.waitForTimeout(200);
  await page.locator(`.tn-sub-item:has-text("${sub}")`).click();
  await page.waitForTimeout(600);
};

/** Prüfungen im Browser: Überlauf, verdeckte Beschriftungen, abgeschnittene Texte. */
const audit = () => page.evaluate(() => {
  const bad = [];
  const R = (el) => el.getBoundingClientRect();
  const hit = (a, b, pad = 0) => a.left < b.right - pad && b.left < a.right - pad && a.top < b.bottom - pad && b.top < a.bottom - pad;
  const de = document.scrollingElement;
  if (de.scrollHeight > de.clientHeight + 1 || de.scrollWidth > de.clientWidth + 1) bad.push('Seite scrollt');
  const pg = R(document.querySelector('.tax-page'));
  const foot = document.querySelector('.dashx-foot');
  if (foot && pg.bottom > R(foot).top + 1) bad.push(`Seite ragt in den Fuß (${Math.round(pg.bottom - R(foot).top)} px)`);
  for (const box of document.querySelectorAll('.tax-box, .tax-tabbody, .tax-hm-list, .tax-pi')) {
    if (box.scrollHeight > box.clientHeight + 2) bad.push(`Überlauf ${box.className.split(' ').slice(0, 3).join('.')} um ${box.scrollHeight - box.clientHeight} px`);
    if (box.scrollWidth > box.clientWidth + 2) bad.push(`Überlauf quer ${box.className.split(' ').slice(0, 3).join('.')}`);
  }
  // Texte passen in ihre Boxen
  for (const el of document.querySelectorAll('.tax-opt:not(.tax-role), .tax-tile, .tax-tile-t, .tax-row-l, .tax-phase-b, .tax-tab, .tax-ph-fit, .tax-legend-r, .tax-sl-btn')) {
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) bad.push(`Text abgeschnitten: „${el.textContent.trim().slice(0, 30)}“ (${el.className.split(' ')[0]})`);
  }
  for (const el of document.querySelectorAll('.tax-opt-t, .tax-role-b')) {
    const p = R(el.closest('.tax-opt')), r = R(el);
    if (r.left < p.left - 0.5 || r.right > p.right + 0.5 || r.top < p.top - 0.5 || r.bottom > p.bottom + 0.5) bad.push(`Wahl-Box zu klein: „${el.textContent.trim()}“`);
  }
  // Beschriftungen: nicht unter Karten, Legenden oder anderen Beschriftungen, im Feld
  const field = R(document.querySelector('.tax-field'));
  const cards = [...document.querySelectorAll('.tax-slot')].map((s) => { const c = R(s.querySelector('.lu-card')), h = s.querySelector('.lu-card-head'); const hr = h ? R(h) : c; return { left: c.left, right: c.right, top: Math.min(c.top, hr.top), bottom: c.bottom }; });
  const legends = [...document.querySelectorAll('.tax-legend, .tax-hints')].map(R);
  const lbls = [...document.querySelectorAll('.tax-lbl, .tax-over > .tax-htag')];
  lbls.forEach((l, i) => {
    const r = R(l), name = l.textContent.trim();
    if (r.left < field.left - 1 || r.right > field.right + 1 || r.top < field.top - 1 || r.bottom > field.bottom + 1) bad.push(`Beschriftung außerhalb: ${name}`);
    if (cards.some((c) => hit(r, c, 3))) bad.push(`Beschriftung auf Karte: ${name}`);
    if (legends.some((c) => hit(r, c, 2))) bad.push(`Beschriftung auf Legende: ${name}`);
    lbls.forEach((m, j) => { if (j > i && hit(r, R(m), 2)) bad.push(`Beschriftungen überlappen: ${name} / ${m.textContent.trim()}`); });
  });
  for (const lg of legends) if (cards.some((c) => hit(lg, c, 4))) bad.push('Legende verdeckt eine Karte');
  // keine Pillen: Radius höchstens 8 px
  for (const el of document.querySelectorAll('.tax-opt, .tax-htag, .tax-tile, .tax-phase-b, .tax-fo-ov')) {
    if (parseFloat(getComputedStyle(el).borderTopLeftRadius) > 8) { bad.push(`runde Form: ${el.className}`); break; }
  }
  if (document.querySelector('.tax-page .lu-formation, .tax-page .sel3[aria-label*="Formation"], .tax-head .sel3')) bad.push('Formationswahl auf der Taktik-Seite');
  return bad;
});
const shot = async (name) => {
  await page.waitForTimeout(250);
  await page.mouse.move(5, 5);
  await page.screenshot({ path: `${out}/${tag}_${name}.png` });
  const bad = await audit();
  check(bad.length === 0, `${name}${bad.length ? `: ${[...new Set(bad)].join(' · ')}` : ''}`);
};
const phase = (p) => page.locator(`.tax-phase-b[data-phase="${p}"]`).click();
const opt = async (k, i) => { const b = page.locator(`.tax-row[data-instr="${k}"] .tax-opt`).nth(i); if (!(await b.count())) return; if (!(await b.getAttribute('aria-disabled'))) await b.click(); await page.waitForTimeout(60); };
const tab = (t) => page.locator(`.tax-tab[data-tab="${t}"]`).click();
/** Slot nach Position wählen (n-ter Treffer); liefert false, wenn es die Position nicht gibt. */
const pickPos = async (posList, n = 0) => {
  for (const pos of posList) {
    const s = page.locator(`.tax-slot:has(.lu-card-pos:text-is("${pos}"))`);
    if (await s.count() > n) { await s.nth(n).click(); await page.waitForTimeout(120); return pos; }
  }
  return null;
};
const KINDS = [['tw', ['TW']], ['av', ['LV', 'RV', 'LIB']], ['zm', ['ZM', 'DM', 'OM']], ['fluegel', ['LA', 'RA', 'LM', 'RM']], ['spitze', ['MS', 'HS']]];

async function tour(form) {
  const f = form.replace(/[^a-z0-9]+/gi, '');
  await goto('Taktik');
  check(await page.locator('.tax-slot').count() === 11, `${form}: elf Karten auf dem Feld`);
  // Mit Ball: alle fünf Spielertypen mit Vorgaben
  await phase('ball');
  await tab('anweisungen');
  for (const [name, list] of KINDS) {
    if (!(await pickPos(list))) continue;
    await shot(`${f}_ball_${name}`);
    await phase('gegen'); await shot(`${f}_gegen_${name}`); await phase('ball');
    if (process.env.QUICK) break;
  }
  if (process.env.QUICK) return;
  // Alle Zeichen des Spielers: riskante Pässe, Dribbling, Fernschüsse, Läufe; danach sichere Pässe
  for (const [name, list] of KINDS.slice(1)) {
    if (!(await pickPos(list))) continue;
    for (const k of ['pa', 'dr', 'ls', 'ru']) await opt(`pi-${k}`, 2);
    await shot(`${f}_ball_${name}_alles`);
    await opt('pi-pa', 0); await opt('pi-ru', 0);
    await shot(`${f}_ball_${name}_sicher`);
    await phase('gegen'); await opt('pi-pr', 2); await opt('pi-mk', 1);
    await shot(`${f}_gegen_${name}_anlaufen`);
    await phase('ball');
    await page.locator('.tax-reset').click();
  }
  // Mannschaft: Extreme mit Ball
  await pickPos(['ZM', 'DM', 'OM']);
  await opt('buildup', 0); await opt('width', 4); await opt('cross', 2); await opt('tempo', 4);
  await shot(`${f}_ball_kurz_fluegel_hoch`);
  check(await page.locator('.tax-ptxt', { hasText: 'Flanke' }).count() === 2, `${form}: Flügelspiel zeigt Flanken`);
  await opt('buildup', 2); await opt('width', 0); await opt('tempo', 0);
  await shot(`${f}_ball_lang_mitte`);
  check(await page.locator('.tax-ptxt', { hasText: 'Flanke' }).count() === 0, `${form}: Spiel durch die Mitte ohne Flanken`);
  await opt('buildup', 1); await opt('width', 2); await opt('cross', 1); await opt('tempo', 2);
  // Gegen den Ball: Extreme, Deckung, Fokus
  await phase('gegen');
  await opt('pressing', 4); await opt('line', 4); await opt('trap', 1); await opt('marking', 1);
  await shot(`${f}_gegen_hoch_falle`);
  await opt('pressing', 0); await opt('line', 0); await opt('trap', 0); await opt('marking', 0);
  const sel = page.locator('.tax-focus-sel');
  if (await sel.count()) {
    await sel.click(); await page.waitForTimeout(200);
    await page.screenshot({ path: `${out}/${tag}_${f}_fokus_liste.png` });
    await page.locator('.sel3-opt:not([aria-disabled="true"])').nth(1).click();
    await page.waitForTimeout(200);
    await opt('focus-mode', 2);
    await shot(`${f}_gegen_tief_fokus`);
    check(await page.locator('.tax-lbl[data-lbl="focus"]').count() === 1, `${form}: Gegenspieler im Fokus eingezeichnet`);
    await opt('focus-mode', 0);
  } else await shot(`${f}_gegen_tief`);
  await opt('pressing', 2); await opt('line', 2);
  // Harmonie: Spieler mit den meisten Nachbarn finden
  await tab('harmonie');
  let most = 0, mostN = 0;
  for (let i = 0; i < 11; i++) { await page.locator('.tax-slot').nth(i).click(); const n = Number(await page.locator('.tax-hm').getAttribute('data-n').catch(() => 0)); if (n > mostN) { mostN = n; most = i; } }
  await page.locator('.tax-slot').nth(most).click();
  await shot(`${f}_harmonie_${mostN}_nachbarn`);
  check(mostN >= 2 && await page.locator('.tax-over > .tax-htag').count() === mostN, `${form}: ${mostN} Harmonie-Stufen auf den Linien`);
  await pickPos(['LM', 'LV', 'LA', 'RM']);
  await shot(`${f}_harmonie_aussen`);
  await tab('anweisungen'); await phase('ball');
}

// ---- Grundzustand, Bedienung ---------------------------------------------------------
await goto('Taktik');
await page.waitForTimeout(600);
check(await page.locator('.tax-phase-b').count() === 2 && await page.locator('.tax-tile').count() === 6, 'Umschalter und sechs Kacheln');
check(await page.locator('.tax-phase-b[aria-pressed="true"]').count() === 1 && await page.locator('.tax-slot[aria-pressed="true"]').count() === 1, 'Schalter mit aria-pressed, ein Spieler gewählt');
const startForm = await page.locator('.tax-page').getAttribute('data-formation');
// Tastatur: Karte fokussieren und mit Enter wählen
await page.locator('.tax-slot').nth(3).focus(); await page.keyboard.press('Enter');
check(await page.locator('.tax-slot').nth(3).getAttribute('aria-pressed') === 'true', 'Karte per Tastatur wählbar');
// Rolle wählen, i-Hilfe der Rolle
await pickPos(['ZM', 'DM', 'OM']);
const roles = page.locator('.tax-role');
if (await roles.count() > 1) {
  await roles.nth(1).locator('.tax-role-b').click();
  check(await roles.nth(1).locator('.tax-role-b').getAttribute('aria-pressed') === 'true', 'Rolle gewählt');
  await roles.nth(1).locator('.itip').hover(); await page.waitForTimeout(350);
  check(await page.locator('.itip-pop').count() === 1, 'i an der Rolle erklärt sie');
  await page.screenshot({ path: `${out}/${tag}_rolle_info.png` });
  await page.mouse.move(5, 5);
  await roles.nth(0).locator('.tax-role-b').click();
}
// Einblendung an einer Wahl-Box, gesperrte Wahl
await phase('gegen');
const locked = page.locator('.tax-opt.locked').first();
if (await locked.count()) {
  await locked.hover(); await page.waitForTimeout(250);
  check(await page.locator('.tax-tip .tax-tip-lock').count() === 1, 'gesperrte Wahl nennt den Grund');
  await page.screenshot({ path: `${out}/${tag}_sperre_tipp.png` });
  const before = await page.locator('.tax-opt.on').count();
  await locked.click({ force: true });
  check(await page.locator('.tax-opt.on').count() === before && !(await locked.getAttribute('class')).includes(' on'), 'gesperrte Wahl lässt sich nicht setzen');
}
await page.mouse.move(5, 5);
await phase('ball');
// Speichern und Laden: Formation bleibt
await page.locator('[data-act="tactic-save"]').click();
await page.locator('.tax-pop-new input').fill('Probe');
await page.screenshot({ path: `${out}/${tag}_speichern.png` });
await page.locator('.tax-pop-new button').click();
await page.locator('[data-act="tactic-load"]').click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/${tag}_laden.png` });
check(await page.locator('.tax-pop.load .tax-pop-pick[data-saved]').count() >= 1 && await page.locator('.tax-pop.load .tax-pop-pick[data-preset]').count() >= 5, 'Laden zeigt eigene Taktiken und Vorlagen');
await page.locator('.tax-pop.load .tax-pop-pick[data-preset="fluegel"]').click();
check(await page.locator('.tax-page').getAttribute('data-formation') === startForm, 'Vorlage laden ändert die Formation nicht');
check((await page.locator('.tax-sl-note').innerText()).includes('Flügelspiel'), 'Hinweis nach dem Laden');
await shot('grund_nach_vorlage');

// ---- Rundgang je Formation ------------------------------------------------------------
if (!ONLY_FORMS) await tour(startForm ?? 'start');
for (const form of FORMS) {
  await goto('Aufstellung');
  await pickOption(page, page.locator('.lu-formation'), form);
  await page.waitForTimeout(300);
  const auto = page.locator('.lu-right button:has-text("Auto")');
  if (await auto.count()) { await auto.first().click(); await page.waitForTimeout(300); }
  await tour(form);
}
// eigene Taktik aus anderer Formation laden: nur Anweisungen der Mannschaft
if (FORMS.length) {
  await page.locator('[data-act="tactic-load"]').click();
  await page.locator('.tax-pop.load .tax-pop-pick[data-saved]').first().click();
  check((await page.locator('.tax-sl-note').innerText()).includes('andere Formation'), 'Laden bei anderer Formation: Hinweis, nur Anweisungen der Mannschaft');
  check(await page.locator('.tax-page').getAttribute('data-formation') !== startForm, 'Formation bleibt beim Laden einer eigenen Taktik');
}
await browser.close();
server.close();
console.log(errors.length ? `JS-Fehler:\n${[...new Set(errors)].join('\n')}` : 'Keine JS-Fehler.');
if (fails.length || errors.length) process.exitCode = 1;
