// Gemeinsamer Ablauf „Neues Spiel“ für die Oberflächentests (Spielstart 11/2026:
// Epoche · Charakter · Fähigkeiten · Realismus · Land · Verein · (Nationalteam) · Feinschliff · Anpfiff,
// Reihenfolge Wunsch Pascal 11.12.2026).
//   startNewGame(page, { name, clubIndex, league, speed, shots, keepBriefing, career, year, national, nationalOnly, country, realism, legends })
//   nationalOnly = true → Einstieg „Nur Nationaltrainer“ (ohne Verein), Nation aus `national` (Standard NED)
//   country = Ländercode (z. B. 'gdr' für die DDR, 'eng') → im Schritt Land wählen
//   national = Kürzel (z. B. 'NED') → „Zusätzlich Nationaltrainer“ an + Nation wählen
//   realism = 'historic' | 'standard' | 'free'; stars = 'all' | 'most' | 'some' | 'none' wählt die Starspieler-Menge im Feinschliff
//   ironman = true → Spielmodus Ironman im Schritt Epoche (game/ironman.ts)
//   speed = Spieltempo für den Test (im Assistenten nicht wählbar → window.__FM_NEWGAME_SPEED__)
export const NG_NEXT = '.ng-foot button:has-text("Weiter")';

/** Schritt 1 (Epoche): optional Startjahr setzen und weiter zum Charakter. */
export async function pastEpoch(page, year) {
  await page.waitForSelector('.ng-epoch');
  if (year) await page.locator('.ng-year-range').fill(String(year));
  await page.click(NG_NEXT);
}

/** Schritt 2 (Charakter) ausfüllen (vorher Startjahr-Schritt mit `pastEpoch` verlassen). */
export async function fillCharacter(page, name = 'Test') {
  await page.waitForSelector('.ng-root');
  await page.waitForSelector('.ng-field input[placeholder*="Max"]');
  await page.fill('.ng-field input[placeholder*="Max"]', name);
  await page.fill('.ng-field input[placeholder*="Mustermann"]', 'Tester');
}

/** Vom Charakter (ausgefüllt) über Fähigkeiten bis zum Schritt Realismus. */
export async function toRealism(page, { shot } = {}) {
  await page.click(NG_NEXT);
  await page.waitForSelector('.ng-skillstep');
  if (shot) await shot('3_faehigkeiten');
  await page.click(NG_NEXT);
  await page.waitForSelector('.ng-rcards');
}

export async function startNewGame(page, opts = {}) {
  const { name = 'Test', clubIndex = 0, league, speed = '300', shots, career = false, year } = opts;
  const next = () => page.click(NG_NEXT);
  const shot = async (n) => { if (!shots) return; await page.waitForTimeout(450); await shots(n); };
  await page.evaluate((s) => { window.__FM_NEWGAME_SPEED__ = s; }, Number(speed));
  await page.click('text=Neues Spiel');
  // 1) Epoche (Startjahr zuerst, Wunsch Pascal 11.12.2026)
  await page.waitForSelector('.ng-epoch');
  if (year) await page.locator('.ng-year-range').fill(String(year));
  if (opts.ironman) await page.click('[data-ironman="on"]');
  await shot('1_epoche');
  await next();
  // 2) Charakter
  await fillCharacter(page, name);
  await shot('2_charakter');
  // 3) Fähigkeiten (nur mit Verein; „Nur Nationaltrainer“ wird erst im Schritt Verein gewählt) · 4) Realismus
  await toRealism(page, { shot: shots ? shot : null });
  if (opts.realism) await page.click(`.ng-rcard[data-realism="${opts.realism}"]`);
  await shot('4_realismus');
  await next();
  // 5) Land
  await page.waitForSelector('.ng-clist');
  if (opts.country) { await page.click(`.ng-clist [data-cc="${opts.country}"]`); await page.waitForTimeout(150); }
  await shot('5_land');
  await next();
  // 6) Verein
  await page.waitForSelector('.ng-clubstep');
  if (opts.nationalOnly) {
    // Nur Nationaltrainer (ohne Verein): Nation über `national` (Standard NED)
    await page.click('.ng-mode[data-mode="national"]');
    opts = { ...opts, national: opts.national ?? 'NED' };
  } else if (career) {
    await page.click('.ng-mode[data-mode="career"]');
    await page.click(`.ng-offer >> nth=${clubIndex}`);
  } else {
    await page.click(league ? `.ng-league:has-text("${league}")` : '.ng-league >> nth=0');
    await page.click(`.ng-club >> nth=${clubIndex}`);
  }
  if (opts.national && !opts.nationalOnly) await page.click('.ng-natswitch');
  await shot('6_verein');
  await next();
  // (Nationalteam)
  if (opts.national) {
    await page.waitForSelector('.ng-natstep');
    await page.locator(`.ng-natrow[data-nat="${opts.national}"]`).scrollIntoViewIfNeeded();
    await page.click(`.ng-natrow[data-nat="${opts.national}"]`);
    await shot('6b_nationalteam');
    await next();
  }
  // 7) Feinschliff
  await page.waitForSelector('.ng-options');
  if (opts.stars) await page.click(`.ng-stars [data-stars="${opts.stars}"]`);
  await shot('7_feinschliff');
  await next();
  // 8) Anpfiff: warten, bis die Spielwelt steht
  await page.waitForSelector('.ng-welcome-hero', { timeout: 30000 });
  await page.waitForTimeout(450);
  await shot('8_anpfiff');
  await page.click('.ng-foot button:has-text("Karriere starten")');
  if (!opts.keepBriefing) await closeBriefing(page);
}

/** Beendet die Auftakt-Animation des Saison-Briefings über „Los geht’s“, falls sie läuft. */
export async function skipIntro(page) {
  const stage = page.locator('.si-stage');
  try { await stage.waitFor({ state: 'visible', timeout: 2500 }); } catch { return false; }
  await page.click('.si-next .bf-continue', { force: true });
  await stage.waitFor({ state: 'detached', timeout: 3000 }).catch(() => {});
  return true;
}

/** Schließt das Saison-Briefing-Fenster (inkl. Auftakt-Animation), falls es offen ist. */
export async function closeBriefing(page) {
  await skipIntro(page);
  const btn = page.locator('.bfw .bf-continue');
  try { await btn.waitFor({ state: 'visible', timeout: 4000 }); } catch { return false; }
  await btn.click();
  await page.locator('.bfw').waitFor({ state: 'detached', timeout: 4000 }).catch(() => {});
  await closeBudget(page);
  return true;
}

/** Schließt das Saisonbudget (öffnet nach dem Briefing) mit „Budget bestätigen“, falls es offen ist. */
export async function closeBudget(page) {
  const btn = page.locator('.bud-modal .bud-confirm');
  try { await btn.waitFor({ state: 'visible', timeout: 2500 }); } catch { return false; }
  await btn.click();
  await page.locator('.bud-modal').waitFor({ state: 'detached', timeout: 4000 }).catch(() => {});
  return true;
}
