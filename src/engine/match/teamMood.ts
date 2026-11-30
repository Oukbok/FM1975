// =============================================================================
// TEAMSTIMMUNG IM SPIEL (Wunsch Pascal: „gute Teammoral gibt einen Bonus auf die Leistung,
// eine besonders schlechte irgendwann einen Malus“)
// -----------------------------------------------------------------------------
// Teamstimmung 0–100 aus der Kabine (`Club.dressingRoom.mood`, engine/dressingRoom.ts; KI-Vereine
// sonntags aus ihrer Form). Wirkt auf alle Mannschaftsteile (Angriff/Kontrolle/Abwehr) in
// `refresh` (match/state.ts) – zusätzlich zur Moral jedes Spielers in der Tagesform.
//   ≥ 65   Bonus, linear bis +4 % bei 90 und mehr
//   35–65  neutral (übliche Stimmung, auch nach ein paar Niederlagen)
//   < 35   Malus erst in der Krise, linear bis −6 % bei 10 und weniger
// Bewusst moderat: Siege heben die Stimmung, Stimmung hebt die Leistung – der Kreislauf soll
// spürbar sein, aber keine Serien erzwingen. Messung `MODE=mood node scripts/matchbench.mjs`.
// =============================================================================
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export const MOOD_BONUS_FROM = 65;
export const MOOD_BONUS_MAX = 0.04;
export const MOOD_MALUS_FROM = 35;
export const MOOD_MALUS_MAX = 0.06;

/** Faktor auf die Mannschaftsteile aus der Teamstimmung (fehlt = 1). */
export function teamMoodFactor(mood: number | undefined): number {
  if (mood == null || !Number.isFinite(mood)) return 1;
  if (mood >= MOOD_BONUS_FROM) return 1 + MOOD_BONUS_MAX * clamp((mood - MOOD_BONUS_FROM) / 25, 0, 1);
  if (mood < MOOD_MALUS_FROM) return 1 - MOOD_MALUS_MAX * clamp((MOOD_MALUS_FROM - mood) / 25, 0, 1);
  return 1;
}
