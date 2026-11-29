// =============================================================================
// STRAHLKRAFT (Vereinserbe) — Wunsch Pascal: Wer einen Verein über Jahrzehnte
// erfolgreich führt, baut eine größere Fanbasis auf (mehr Zuschauerpotenzial,
// Logen, Trikots, Sponsoren) als derselbe Verein, den man erst später übernimmt.
// -----------------------------------------------------------------------------
// Erbe L eines Vereins = Summe der Saisonpunkte, jedes Jahr × LEGACY_DECAY (Halbwertszeit
// ≈ 13,5 Jahre): 1. Liga 3 × Leistung² (Meister 3, Mitte 0,75, Letzter 0) plus Titel.
// Saisons VOR dem Spielbeginn zählen nur mit PRE_START_WEIGHT: Ein neuer Spielstand kennt
// die Größe des Vereins aus Ruf und Marke (daran ist das Finanzniveau geeicht); das Erbe
// einer eigenen Ära entsteht erst im Spiel. Gleiche Regel für alle Vereine (KI und du).
// Faktor = 1 + LEGACY_K × (L − Median der 1. Liga) / LEGACY_SCALE, begrenzt 0,85–1,5:
// relativ zur Liga (der Median bleibt bei 1 – kein Gesamtwachstum), gedeckelt (kein Schneeball).
// Wirkt auf Vermarktung/Fanartikel (commercialMultiplier), Sponsoren-Zugkraft, Zuschauer-
// potenzial (marketCeiling) und Hospitality-Markt (vipPool). Kein Spielstandfeld: der Faktor
// wird aus `game.clubRecords` gerechnet (game/clubLegacyGame.ts `bindLegacy`).
// =============================================================================

export const LEGACY_DECAY = 0.95;
export const PRE_START_WEIGHT = 0.4;
export const LEGACY_K = 0.3;
export const LEGACY_SCALE = 40;
export const LEGACY_MIN = 0.85;
export const LEGACY_MAX = 1.5;

/** Punkte je Titelart (Vereinshistorie, game/clubRecords.ts). */
export const LEGACY_TITLE_PTS: Record<string, number> = {
  meister: 2, ddr: 2, pokal: 0.8, ec: 3, cwc: 1.5, uefa: 1.5, weltpokal: 1, klubwm: 1, intercup: 1,
  super: 0.3, ligapokal: 0.3, uefasuper: 0.5,
};

/** Punkte einer Saison in der Liga (Ebene 1 bzw. DDR-Oberliga 101). */
export function legacySeasonPoints(tier: number, place: number, size: number): number {
  if (tier !== 1 && tier !== 101) return 0;
  const perf = size > 1 ? 1 - (place - 1) / (size - 1) : 0.5;
  return 3 * perf * perf;
}

/** Faktor aus Erbe und Liga-Bezug. */
export function legacyFactorOf(L: number, ref: number): number {
  return Math.max(LEGACY_MIN, Math.min(LEGACY_MAX, 1 + LEGACY_K * (L - ref) / LEGACY_SCALE));
}

let table: Record<string, number> = {};
let erbe: Record<string, number> = {};

/** Strahlkraft-Faktor eines Vereins (1 = wie der Ligadurchschnitt bzw. ohne Historie). */
export function legacyFx(clubId: string | undefined): number {
  return (clubId && table[clubId]) || 1;
}
/** Erbe-Punkte (Anzeige/Tests). */
export function legacyPoints(clubId: string): number { return erbe[clubId] ?? 0; }

export function setLegacyTable(fx: Record<string, number>, pts: Record<string, number>): void { table = fx; erbe = pts; }
export function resetLegacy(): void { table = {}; erbe = {}; }
