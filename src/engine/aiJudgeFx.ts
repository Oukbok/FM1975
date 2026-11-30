// =============================================================================
// FEHLER DER KI BEI DER AUFSTELLUNG (Wunsch Pascal 11/2026: KI-Vereine sollen auch mal falsch
// entscheiden – abhängig von der Güte ihres Trainerteams). Tabelle Verein → Urteilsvermögen 0–1
// am Platz, gesetzt täglich von game/aiJudgement.ts `bindAiJudgement`; gelesen in
// engine/match/team.ts `resolveLineup` (nur KI-Vereine, nie der eigene). Kein Zufallsstrom der
// Engine: Die Fehleinschätzung ist fest je Verein, Spieler und Woche (Hash).
// =============================================================================
let table: Map<string, number> = new Map();
let salt = '';

/** Höchste Fehleinschätzung der Eignung (Anteil) bei Urteilsvermögen 0. */
export const LINEUP_NOISE_MAX = 0.08;

export function setLineupJudge(t: Map<string, number>, weekSalt: string): void { table = t; salt = weekSalt; }
export function resetLineupJudge(): void { table = new Map(); salt = ''; }

function h01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Faktor auf die Eignung eines Spielers, wie das Trainerteam ihn diese Woche sieht (1 = richtig). */
export function lineupView(clubId: string, playerId: string): number {
  const q = table.get(clubId);
  if (q == null) return 1;
  return 1 + LINEUP_NOISE_MAX * (1 - q) * (h01(`${salt}|${clubId}|${playerId}`) * 2 - 1);
}
