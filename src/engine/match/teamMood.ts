// =============================================================================
// TEAMSTIMMUNG IM SPIEL (Wunsch Pascal: „gute Teammoral gibt einen Bonus auf die Leistung,
// eine besonders schlechte irgendwann einen Malus“)
// -----------------------------------------------------------------------------
// Teamstimmung 0–100 aus der Kabine (`Club.dressingRoom.mood`, engine/dressingRoom.ts; KI-Vereine
// sonntags aus ihrer Form). Wirkt seit 11/2026 als Faktor auf die Stärke JEDES Spielers
// (`MPlayer.cond` in MatchSim.makeTeam, wie die Moral in der Tagesform) – also auf alle Duelle,
// Abschlüsse, Paraden und die Mannschaftsteile. Vorher lag er nur auf `mods.att/ctrl/def`; die gehen
// in die Duelle nur gedämpft ein (LAMBDA 0,4 × log), −6 % waren dort ≈ −0,025 Logit – unmessbar klein.
//   ≥ 65   Bonus, linear bis +4 % bei 90 und mehr
//   35–65  neutral (übliche Stimmung, auch nach ein paar Niederlagen)
//   < 35   Malus erst in der Krise, linear bis −6 % bei 10 und weniger
// Bewusst moderat: Siege heben die Stimmung, Stimmung hebt die Leistung – der Kreislauf soll
// spürbar sein, aber keine Serien erzwingen. Messung `MODE=mood node scripts/matchbench.mjs`
// (11/2026, 1995, 300 Spiele: Stimmung 10 ≈ −0,17 Pkt/Sp, 25 ≈ −0,14, 80 ≈ +0,15, 95 ≈ +0,26).
// Im Spiel nur Worte (`teamMoodNote`), die Zahlen stehen im Wiki (Wunsch Pascal).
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

/** Satz für die Oberfläche (keine Zahlen, Wunsch Pascal); `null` = keine Wirkung im Spiel. */
export function teamMoodNote(mood: number | undefined): string | null {
  const f = teamMoodFactor(mood);
  if (f >= 1.02) return 'Durch die ausgezeichnete Stimmung performt die Mannschaft spürbar besser in Spielen.';
  if (f > 1) return 'Durch die gute Stimmung performt die Mannschaft etwas besser in Spielen.';
  if (f <= 0.97) return 'Die Krisenstimmung lähmt die Mannschaft – in Spielen bringt sie spürbar weniger Leistung.';
  if (f < 1) return 'Die gedrückte Stimmung kostet die Mannschaft in Spielen etwas Leistung.';
  return null;
}
