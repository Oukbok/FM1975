// =============================================================================
// DOMINANZ IM EUROPAPOKAL → die letzten Punkte des Ligaansehens (Wunsch Pascal 11/2026:
// „Es soll schwer sein, auf 100 zu kommen. Dazu müsste eine Liga mehrere Male hintereinander
// viele oder fast alle internationalen Wettbewerbe gewinnen.“)
// -----------------------------------------------------------------------------
// Je Saison bekommt jedes Land einen Titelanteil: Summe der Gewichte der gewonnenen Wettbewerbe
// (Landesmeister/Champions 1, Pokalsieger 0,6, Verbandspokal 0,6) durch die Summe der Gewichte
// aller ausgetragenen. Gespeichert werden die letzten fünf Saisons (`WorldState.repTitles`,
// optional – fehlt = noch keine Titel gezählt). Dominanz = Summe der fünf Anteile / 5:
//   ≤ 0,3 → kein Zuschlag; 0,8 und mehr → volle 10 Punkte (also fünf Jahre lang rund vier von
//   fünf Titelgewichten). Ein Jahr mit allen Titeln allein bringt 0 (1/5 = 0,2).
// Beispiel echte Geschichte: Spanien 2014–2018 (5 × Landesmeister, 3 × Verbandspokal) ≈ 0,9 → 100.
// =============================================================================
import type { WorldState } from './worldTypes';

/** Schlüssel des Heimatlands in `repTitles` (wie HOME_KEY in engine/world.ts). */
export const HOME_TITLE_KEY = '__home__';

/** Gewicht der Wettbewerbe für den Titelanteil. */
export const TITLE_WEIGHT: Record<string, number> = { ec: 1, cwc: 0.6, uefa: 0.6 };
/** Höchster Zuschlag durch Dominanz (Ruf-Punkte). */
export const DOMINANCE_MAX = 10;
/** Dominanz ab hier zählt … */
export const DOMINANCE_FROM = 0.3;
/** … und ist hier voll. */
export const DOMINANCE_FULL = 0.8;
/** Gezählte Saisons. */
export const TITLE_SEASONS = 5;

/** Saison im Verlauf: Startjahr der neuen Saison + Titelanteil je Land (nur Länder mit Titel). */
export interface RepTitleSeason { y: number; s: Record<string, number> }

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Titelanteile der abgelaufenen Saison eintragen (engine/world.ts advanceWorldSeason, Schritt 1).
 * `countryOf` liefert das Land eines Siegers (Heimatverein = Hintergrund-Schlüssel des Heimatlands).
 */
export function recordEuroTitles(
  w: WorldState, endYear: number,
  cups: Record<string, { winnerClubId?: string | null } | null | undefined> | undefined,
  countryOf: (id: string) => string | null,
): void {
  if (!cups) return;
  let held = 0;
  const won: Record<string, number> = {};
  for (const [comp, wt] of Object.entries(TITLE_WEIGHT)) {
    const cup = cups[comp];
    if (!cup) continue;
    held += wt;
    const c = cup.winnerClubId ? countryOf(cup.winnerClubId) : null;
    if (c) won[c] = (won[c] ?? 0) + wt;
  }
  if (held <= 0) return;
  const list = (w.repTitles ??= []);
  if (list.length && list[list.length - 1].y === endYear) return; // nicht doppelt zählen
  const s: Record<string, number> = {};
  for (const [k, v] of Object.entries(won)) s[k] = Math.round((v / held) * 1000) / 1000;
  list.push({ y: endYear, s });
  while (list.length > TITLE_SEASONS) list.shift();
}

/** Dominanz 0–1 eines Landes (Summe der Titelanteile der letzten fünf Saisons / 5). */
export function dominanceOf(w: Pick<WorldState, 'repTitles'> | undefined, key: string): number {
  let sum = 0;
  for (const x of w?.repTitles ?? []) sum += x.s[key] ?? 0;
  return sum / TITLE_SEASONS;
}

/** Zuschlag auf den Ligaruf durch Dominanz (0 … DOMINANCE_MAX). */
export function dominanceBonus(w: Pick<WorldState, 'repTitles'> | undefined, key: string): number {
  if (!w?.repTitles?.length) return 0;
  const d = dominanceOf(w, key);
  return DOMINANCE_MAX * clamp((d - DOMINANCE_FROM) / (DOMINANCE_FULL - DOMINANCE_FROM), 0, 1);
}
