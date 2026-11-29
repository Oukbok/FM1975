// =============================================================================
// Scouting: Sterne sind eine EINSCHÄTZUNG des verdeckten Potenzials mit Spanne.
// Genauigkeit wächst mit Scout-Qualität und Vertrautheit (eigener Kader: Trainerteam und
// Jahre im Verein – nach drei vollen Saisons ist das Potenzial genau bekannt).
// Die Einschätzung kann danebenliegen (fester Schätzfehler je Spieler).
// =============================================================================
import { Player, potentialToStars, clampStars } from '../types';

const q = (x: number) => Math.round(x * 4) / 4;

/** Wahres Potenzial ohne Import-Zyklus mit development.ts. */
function truePot(p: Player): number {
  const d = p.development;
  return Math.max(30, Math.min(99, (d.basePotential ?? d.potentialAbility ?? p.overall) + (d.unfold ?? 0)));
}

/** Nach so vielen vollen Saisons im Verein kennt der eigene Verein das Potenzial genau. */
export const KNOWN_AFTER_SEASONS = 3;

/**
 * Volle Saisons seit dem Eintritt in den Verein (Jugendjahre zählen mit). Die Saison beginnt
 * am 1.7.; wer bis Ende August kommt, hat die laufende Saison voll dabei, ein Zugang ab
 * September (Winterwechsel) zählt erst ab der nächsten Saison. `seasonStartYear` = Jahr,
 * in dem die laufende Saison begann (z. B. 1977 für 1977/78).
 */
export function fullSeasonsSince(joinISO: string | undefined, seasonStartYear: number): number {
  if (!joinISO || joinISO.length < 7) return 0;
  const y = +joinISO.slice(0, 4), m = +joinISO.slice(5, 7);
  if (!y || !m) return 0;
  return Math.max(0, seasonStartYear - (m >= 9 ? y + 1 : y));
}

/** Jahr, in dem die Saison zum Datum begann (Saisonbeginn 1.7.). */
export const seasonStartOf = (iso: string): number => +iso.slice(0, 4) - (+iso.slice(5, 7) >= 7 ? 0 : 1);

/**
 * Neue Sterne-Spanne berechnen.
 * @param quality 0 (kein Scout) … 1 (Weltklasse-Scouting); beim eigenen Kader das Bessere
 *   aus Scouts und Trainerteam (game/potentialKnowledge.ts)
 * @param own eigener Spieler (Vertrautheit → schmalere Spanne)
 * @param seasons volle Saisons im Verein (nur eigener Kader): jede macht die Spanne schmaler
 *   und den Schätzfehler kleiner, ab `KNOWN_AFTER_SEASONS` ist das Potenzial genau bekannt.
 */
export function updateScoutEstimate(p: Player, quality: number, own: boolean, seasons = 0): void {
  const trueStars = potentialToStars(truePot(p));
  // `potentialStars` bleibt der WAHRE Wert (verdeckt); die UI zeigt die Spanne.
  p.potentialStars = clampStars(trueStars);
  const bias0 = (p.development.scoutBias ?? 0) * (1 - quality * 0.7);
  // Halbe Spannweite: 1,0 Sterne (blind) … 0,25 (eigener Spieler, Top-Scout); ältere Spieler sind leichter einzuschätzen.
  let half = 1.0 - quality * 0.55 - (own ? 0.2 : 0);
  if (p.age >= 27) half -= 0.25;
  half = Math.max(0.25, half);
  if (!own) {
    const center = trueStars + bias0;
    p.scoutedPotentialMin = clampStars(q(center - half));
    p.scoutedPotentialMax = clampStars(q(center + half));
    return;
  }
  // Eigener Kader: Breite in Viertelsternen, je volle Saison ein Drittel schmaler (nie breiter,
  // auch nicht durch Rundung oder den Rand bei 1/5 Sternen), Schätzfehler schrumpft mit.
  const t = Math.min(1, Math.max(0, seasons) / KNOWN_AFTER_SEASONS);
  const center = clampStars(trueStars + bias0 * (1 - t));
  const w0 = 2 * Math.max(1, Math.round(half * 4));
  const w = t >= 1 ? 0 : Math.max(1, Math.round(w0 * (1 - t)));
  let lo = center - Math.floor(w / 2) * 0.25;
  lo = Math.max(1, Math.min(5 - w * 0.25, lo));
  p.scoutedPotentialMin = clampStars(lo);
  p.scoutedPotentialMax = clampStars(lo + w * 0.25);
}

/** Anzeige-Spanne (fehlt sie, wird eine grobe Spanne erzeugt). */
export function scoutRange(p: Player): [number, number] {
  if (p.scoutedPotentialMin != null && p.scoutedPotentialMax != null) return [p.scoutedPotentialMin, p.scoutedPotentialMax];
  const s = p.potentialStars;
  return [clampStars(q(s - 0.75)), clampStars(q(s + 0.75))];
}

/** Text wie „3,5–4,5 ★“. */
export function scoutRangeText(p: Player): string {
  const [a, b] = scoutRange(p);
  return starRangeText(a, b);
}

/** Sterne-Spanne als Text, z. B. „3,5–4,5 ★“. */
export function starRangeText(a: number, b: number): string {
  const f = (x: number) => x.toLocaleString('de-DE', { minimumFractionDigits: x % 1 ? 1 : 0, maximumFractionDigits: 2 });
  return a === b ? `${f(a)} ★` : `${f(a)}–${f(b)} ★`;
}
