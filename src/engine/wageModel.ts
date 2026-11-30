// =============================================================================
// Gehaltsmodell (Wunsch Pascal: Topspieler verdienen zu wenig – realistische
// Gehaltsstruktur über alle Epochen, steile Spitze). Recherche/Richtwerte und
// Messung vorher/nachher: docs/research/wages.md.
// -----------------------------------------------------------------------------
// • Marktgehalt `wageForOverall(stärke, jahr)` (1975-Basis, DM/Woche – Buchung
//   und Anzeige × economyScale wie alle Preisschilder): unter Stärke 72 wie bisher
//   (alle 11 Punkte doppelt so viel), darüber je Epoche steiler – 1975 alle
//   9,5 Punkte doppelt, 2025 alle 5,6 Punkte (Bosman, TV-Boom, Weltstars). Die Kurve
//   ist so normiert, dass ein typischer Erstliga-Kader insgesamt so viel kostet wie
//   mit der alten Kurve (`REF_SQUAD`): Die Spitze verdient mehr, die Breite weniger,
//   die Gehaltssumme der Liga (und damit die Finanzen) bleibt gleich.
// • Ruhm `fameFactor`: aktive Nationalspieler und Turnier-Schub verdienen bis zu
//   15 % mehr (Vermarktung, Bildrechte – ab 2005 voll, 1975 zu 40 %).
// • `marketWage(p, jahr)` = Kurve × Ruhm; Liga-Ebene und Vereinskraft kommen beim
//   Käufer dazu (clubWageLevel, Haushalt der KI, Reiz des Vereins).
// • KI-Haushalt `allocateAiWages`: der Personalrahmen (Umsatz × Quote) wird nach
//   Marktgehalt verteilt, Stars bekommen mindestens `STAR_FLOOR` ihres Marktgehalts,
//   ein Teil des Rahmens bleibt frei (`AI_WAGE_HEADROOM`) – den Gehaltsrahmen merkt
//   sich der Verein (`ClubFinances.aiWageFrame`). Zukäufe prüfen den Spielraum
//   (`aiWageRoom`), zu viele teure Stars für den Rahmen werden verkauft. So
//   verteilen sich Stars über die Gehälter auf zahlungskräftige Vereine (keine feste
//   Grenze), und wer Stars abgibt, hat danach Geld für neue.
// =============================================================================
import type { Club, Player } from '../types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Alte Kurve (bis 2026): alle 11 Stärkepunkte doppelt so viel. Nur noch für Umrechnungen alter Stände. */
export function wageForOverallBase(overall: number): number {
  return Math.max(80, Math.round(1400 * Math.pow(2, (overall - 72) / 11)));
}

/**
 * Steilheit über Stärke 72 je Epoche: Stärkepunkte bis zum doppelten Gehalt.
 * 1975 Stammspieler ≈ 70 Tsd., Stars 250–400 Tsd. DM; 1990 Stars 1–2 Mio. DM;
 * 2000 3–6 Mio. €; 2010 6–12 Mio. €; 2025 Bundesliga-Spitze 15–25 Mio. €,
 * Weltstars 25–60 Mio. € brutto (Quellen docs/research/wages.md).
 */
const STEEP: [number, number][] = [[1975, 9.5], [1985, 8.6], [1995, 7.2], [2005, 6.3], [2015, 5.9], [2025, 5.6], [2040, 5.4]];

export function wageSteepness(year: number): number {
  if (year <= STEEP[0][0]) return STEEP[0][1];
  for (let i = 1; i < STEEP.length; i++) {
    const [y1, d1] = STEEP[i];
    if (year <= y1) {
      const [y0, d0] = STEEP[i - 1];
      return d0 + (d1 - d0) * (year - y0) / (y1 - y0);
    }
  }
  return STEEP[STEEP.length - 1][1];
}

/** Stärkeverteilung eines typischen Erstliga-Kaders (Bezug der Normierung): [Stärke, Anteil]. */
const REF_SQUAD: [number, number][] = [[57, 11], [62, 37], [67, 83], [72, 100], [77, 83], [82, 56], [87, 16], [91, 4]];

/**
 * Spitzen-Aufschlag je Epoche (Wunsch Pascal: Gehaltsspitze „eher wie in der Wirklichkeit“): Faktor für
 * Weltklasse (Stärke ≥ 92) gegenüber der Steilheits-Kurve; ab Stärke 78 gleitend. Abgestimmt auf die
 * Spitzengehälter (Festgehalt, brutto, ohne Saudi-Arabien) in docs/research/gehaelter.md: Die
 * Spitze wuchs 1985–2015 schneller als das allgemeine Erlösniveau (`economyScale`) – Italien der
 * 1980er/90er, Bosman 1995, Real/Barça/Premier League der 2000er –, danach etwa gleich schnell.
 */
// Ab 2021 unter 1 (Wunsch Pascal 11/2026, Start 2026 realistisch): Die Weltspitze steht seitdem bei 89–92
// statt höchstens 88 (game/worldPool.ts `startTopCalibration`, Entwicklung im langen Spiel) – mit dem alten
// Aufschlag lag Welt Top 10 bei 38–43 Mio. € statt ≈ 26–30 (L'Équipe 2026, gehaelter.md).
const TOP_PREMIUM: [number, number][] = [[1975, 1.05], [1985, 1.5], [1990, 1.45], [1995, 1.25], [2000, 1.75], [2005, 1.5], [2010, 1.55], [2015, 1.4], [2020, 1.25], [2023, 0.95], [2026, 0.8], [2040, 0.78]];

export function topPremium(year: number): number {
  if (year <= TOP_PREMIUM[0][0]) return TOP_PREMIUM[0][1];
  for (let i = 1; i < TOP_PREMIUM.length; i++) {
    const [y1, p1] = TOP_PREMIUM[i];
    if (year <= y1) {
      const [y0, p0] = TOP_PREMIUM[i - 1];
      return p0 + (p1 - p0) * (year - y0) / (y1 - y0);
    }
  }
  return TOP_PREMIUM[TOP_PREMIUM.length - 1][1];
}

function shape(overall: number, d: number, prem = 1): number {
  if (overall <= 72) return Math.pow(2, (overall - 72) / 11);
  const t = clamp((overall - 78) / 14, 0, 1);
  return Math.pow(2, (overall - 72) / d) * (1 + (prem - 1) * t * t);
}

const normCache = new Map<number, number>();
/** Normierung je Steilheit und Spitzen-Aufschlag: gleiche Gehaltssumme des Bezugskaders wie mit der alten Kurve. */
function wageNorm(d: number, prem: number): number {
  const key = Math.round(d * 1000) * 10000 + Math.round(prem * 1000);
  let n = normCache.get(key);
  if (n == null) {
    const old = REF_SQUAD.reduce((a, [o, k]) => a + k * shape(o, 11), 0);
    const now = REF_SQUAD.reduce((a, [o, k]) => a + k * shape(o, d, prem), 0);
    n = old / now;
    normCache.set(key, n);
  }
  return n;
}

/**
 * Marktübliches Wochengehalt in der 1. Liga (1975-Basis) nach Stärke und Jahr.
 * Untergrenze 80 DM/Woche (Amateure).
 */
/**
 * Über Stärke 93 halbe Steigung (Kontrolllauf 11/2026): Seit den neuen Sterne-Spannen (5 ★ 96–99 statt 93–97,
 * Starspieler 3) stehen die Größten 3–4 Punkte höher als zuvor – ohne Stauchung verdiente Brückenhauer 1975
 * 402 Tsd. DM statt ≈ 350 Tsd. (gehaelter.md). Die gestauchte Spitze entspricht der alten Skala.
 */
export const WAGE_TOP_KNEE = 93;
const wageOverall = (o: number) => o <= WAGE_TOP_KNEE ? o : WAGE_TOP_KNEE + (o - WAGE_TOP_KNEE) * 0.5;

export function wageForOverall(overallRaw: number, year: number): number {
  const overall = wageOverall(overallRaw);
  const d = wageSteepness(year);
  const prem = topPremium(year);
  return Math.max(80, Math.round(1400 * shape(overall, d, prem) * wageNorm(d, prem)));
}

/** Ruhm: aktive Nationalspieler und Turnier-Schub (Bildrechte, Vermarktung) – bis + 15 %. */
export function fameFactor(p: Pick<Player, 'intl'>, year: number): number {
  const I = p.intl;
  if (!I) return 1;
  const era = 0.4 + 0.6 * clamp((year - 1975) / 30, 0, 1);
  const active = I.last && year - parseInt(I.last, 10) <= 2;
  const caps = active ? Math.min(0.12, I.caps * 0.003) : 0;
  const boost = I.boost ? 0.4 * I.boost.v * Math.max(0, 1 - (year - I.boost.year) / 2.5) : 0;
  return 1 + era * Math.min(0.15, caps + boost);
}

/** Marktübliches Wochengehalt (1975-Basis) eines Spielers: Stärke + Ruhm, Epoche. */
export function marketWage(p: Player, year: number): number {
  return Math.round(wageForOverall(p.overall, year) * fameFactor(p, year));
}

/**
 * Gehaltsniveau eines Vereins ohne vollen Kader (Weltspieler) gegenüber dem Marktgehalt:
 * Spitzenvereine zahlen mehr (Stärke 83 ≈ × 1,37, höchstens × 1,4 = STAR_CAP_TOP), schwache Erstligisten weniger;
 * unterklassig das Gehaltsniveau der Ebene (`tierLevel`).
 */
export function worldClubPay(strength: number, level: number, tierLevel: number): number {
  if (level >= 2) return tierLevel;
  return clamp(Math.pow(2, (strength - 78) / 11), 0.5, STAR_CAP_TOP);
}

// -----------------------------------------------------------------------------
// KI-Haushalt
// -----------------------------------------------------------------------------
/** Anteil des Gehaltsrahmens, den die KI für Zugänge frei hält. */
export const AI_WAGE_HEADROOM = 0.06;
/** Stars (Marktgehalt ≥ 2,5 × Kader-Median) bekommen mindestens diesen Anteil ihres Marktgehalts. */
export const STAR_FLOOR = 0.8;

/** Mehr als dieses Vielfache des Marktgehalts (× Liga-Niveau) zahlt die KI einem Zugang nicht. */
export const AI_MAX_DEMAND = 1.6;

/** Höchstgehalt eines Stars als Vielfaches seines Marktgehalts bei einem mittleren Erstligisten. */
export const STAR_CAP = 1.25;
/** Höchstgehalt eines Stars bei den zahlungskräftigsten Vereinen (wie Weltspitze `worldClubPay`). */
export const STAR_CAP_TOP = 1.4;

/**
 * Vereinskraft beim Gehalt (Wunsch Pascal: Gehalt nach Spielerstärke/Ruhm und Vereinskraft, keine
 * Deckelung nach der echten Bundesliga – im Spiel kann die eigene Liga die stärkste werden): gleiche
 * Kurve wie bei den Weltvereinen (`worldClubPay`) aus dem Ansehen, 0,5–1,4. Der Haushalt (Umsatz)
 * begrenzt weiterhin, was ein KI-Verein wirklich zahlen kann.
 */
export function clubPayPower(reputation: number): number {
  return clamp(Math.pow(2, (reputation - 78) / 11), 0.5, STAR_CAP_TOP);
}

/**
 * Startgehalt eines Stars bei einem großen Verein (neues Spiel, Kader erzeugt): Faktor auf das Marktgehalt wie
 * später im KI-Haushalt – große Vereine zahlen ihren Stars mehr (`starCapFor` über dem mittleren 1,25), gleitend ab
 * Stärke 78. Kleine und mittlere Vereine bleiben beim Marktgehalt.
 */
export function startStarPay(overall: number, reputation: number): number {
  const t = clamp((overall - 78) / 12, 0, 1);
  return 1 + (starCapFor(reputation) / STAR_CAP - 1) * t;
}

/** Star-Obergrenze eines Vereins (Vielfaches des Marktgehalts): 1,25 beim mittleren, bis 1,4 beim größten Verein. */
export function starCapFor(reputation: number): number {
  return clamp(STAR_CAP * clubPayPower(reputation), STAR_CAP, STAR_CAP_TOP);
}

/**
 * Obergrenze je Spieler als Vielfaches des Marktgehalts: Breite bis `capFactor` (reiche Vereine zahlen
 * allen mehr – FC Bayern 2025: Stammspieler ≈ 2–3 × Markt), Stars höchstens `STAR_CAP` (Spitzengehälter
 * bildet der Markt: Kane ≈ 25 Mio. €). Dazwischen gleitend nach Marktgehalt / Kader-Median.
 */
export function aiCapFactor(rel: number, capFactor: number, starCap = STAR_CAP): number {
  const top = Math.min(capFactor, starCap);
  if (rel <= 1) return capFactor;
  if (rel >= 4) return top;
  return capFactor + (top - capFactor) * Math.log2(rel) / 2;
}

/**
 * Zielgehälter eines KI-Kaders (Wochen, 1975-Basis) aus dem Gehaltsrahmen `frame`:
 * Verteilung nach Marktgehalt, Stars mindestens `STAR_FLOOR` × Marktgehalt × Liga-Niveau,
 * die übrigen teilen den Rest (höchstens bis auf 35 % ihres Marktgehalts herunter);
 * Obergrenze je Spieler `aiCapFactor`. Was über den Obergrenzen liegt, bleibt frei.
 */
export function allocateAiWages(squad: Player[], market: (p: Player) => number, frame: number, level: number, capFactor: number, starCap = STAR_CAP): Map<string, number> {
  const out = new Map<string, number>();
  if (!squad.length) return out;
  const plan = frame * (1 - AI_WAGE_HEADROOM);
  const mw = squad.map(market);
  const med = [...mw].sort((a, b) => a - b)[mw.length >> 1] || 1;
  const sum = mw.reduce((a, b) => a + b, 0) || 1;
  const f0 = plan / sum;
  let fixed = 0, rest = 0;
  const star = mw.map((w) => w >= 2.5 * med && f0 < STAR_FLOOR * level);
  mw.forEach((w, i) => { if (star[i]) fixed += STAR_FLOOR * w * level; else rest += w; });
  const f = star.some(Boolean) ? Math.max(0.35 * level, rest > 0 ? (plan - fixed) / rest : f0) : f0;
  squad.forEach((p, i) => {
    const want = star[i] ? STAR_FLOOR * mw[i] * level : mw[i] * f;
    out.set(p.id, Math.min(want, mw[i] * aiCapFactor(mw[i] / med, capFactor, starCap)));
  });
  return out;
}

/** Gehaltssumme (Woche, 1975-Basis) eines Kaders. */
export function wageBill(c: Club, players: Record<string, Player>): number {
  return c.playerIds.reduce((a, id) => a + (players[id]?.contract.weeklyWage ?? 0), 0);
}

/**
 * Gehaltsspielraum eines KI-Vereins (Woche, 1975-Basis) für einen Zugang: Rahmen der Saison
 * minus laufende Gehälter, dazu ein Teil eines Geldpolsters (`cashWeekly` = frei verfügbares
 * Guthaben je Woche über zwei Jahre). Ohne Rahmen (alter Stand vor dem ersten KI-Haushalt) unbegrenzt.
 */
export function aiWageRoom(c: Club, players: Record<string, Player>, cashWeekly = 0, leaving = 0): number {
  const frame = c.finances.aiWageFrame;
  if (frame == null) return Infinity;
  return frame * 1.03 - (wageBill(c, players) - leaving) + Math.max(0, cashWeekly);
}
