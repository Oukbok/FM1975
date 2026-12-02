// =============================================================================
// JUNGE SPIELER SIND WENIG BEKANNT (Wunsch Pascal 12/2026: „Jugendspieler sind alle zu bekannt –
// so kauft man sich zu einfach ein junges Team aus den besten Talenten zusammen.“)
// -----------------------------------------------------------------------------
// Fremde Spieler bis 21 Jahre: Die öffentliche Bekanntheit (Liga, Medien, internationale Präsenz,
// Duelle, eigene Scouts) zählt nur zum Teil – je jünger, desto weniger. Bekannt wird ein junger
// Spieler erst, wenn er sich zeigt: Profieinsätze, Länderspiele oder ein Stammplatz bei den Profis
// („Bewährung“ 0..1). Scouting-Berichte und Verhandlungen wirken unverändert (game/playerPool.ts
// `knowledge`) – wer ein Talent sicher kennen will, muss es beobachten lassen.
// Das Potenzial junger fremder Spieler stammt nie aus der Akademie-Spanne ihres Vereins
// (engine/youthWeekly.ts nähert die vereinseigene Spanne wöchentlich an das wahre Potenzial an),
// sondern aus derselben Schätzung wie bei Weltspielern (playerPool.ts `estimate`).
// =============================================================================
import type { KnowCtx, PoolRow } from './playerPool';
import { worldClubs } from './worldPool';

/** Bis zu diesem Alter gilt ein Spieler als „jung“ (weniger bekannt). */
export const YOUNG_MAX_AGE = 21;

/** Anteil der öffentlichen Bekanntheit ohne jede Bewährung, je Alter (≤ 17 … 21). */
const BASE: Record<number, number> = { 17: 0.3, 18: 0.35, 19: 0.45, 20: 0.55, 21: 0.7 };

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Stärke-Schwelle für einen Stammplatz (11. bester Spieler) je Verein mit vollem Kader. */
function xiThreshold(ctx: KnowCtx & { xi?: Map<string, number> }, clubId: string): number {
  const m = (ctx.xi ??= new Map());
  let t = m.get(clubId);
  if (t == null) {
    const ids = ctx.g.clubs[clubId]?.playerIds ?? [];
    const ovs = ids.map((id) => ctx.g.players[id]?.overall ?? 0).sort((a, b) => b - a);
    t = ovs.length >= 11 ? ovs[10] : 0;
    m.set(clubId, t);
  }
  return t;
}

/** Bewährung 0..1: Profieinsätze, Länderspiele, Stammplatz bei den Profis. */
export function youngProof(ctx: KnowCtx, r: PoolRow): number {
  if (r.kind === 'youth') return 0; // Akademie-Spieler: noch nie bei den Profis
  // Stammplatz zählt erst ab etwa 17 und voll ab 20 (ein Jahr Stammspieler sagt mehr als ein Spiel).
  const seasons = clamp01((r.age - 16) / 4);
  const p = r.player;
  if (p) {
    const apps = p.careerStats?.appearances ?? 0;
    const caps = p.intl?.caps ?? 0;
    const starter = !p.isYouth && p.overall >= xiThreshold(ctx, p.clubId) ? seasons : 0;
    return clamp01(Math.max(apps / 50, caps / 6, starter));
  }
  if (r.youth) return 0; // Weltjugend
  const cs = (ctx.clubs ??= worldClubs(ctx.g)).get(r.clubId)?.strength;
  if (cs == null) return 0.5 * seasons;
  return clamp01((r.ov - (cs - 6)) / 10) * seasons;
}

/** Anteil der öffentlichen Bekanntheit, die bei einem jungen Spieler ankommt (1 = keine Minderung). */
export function youngFactor(ctx: KnowCtx, r: PoolRow): number {
  if (r.age > YOUNG_MAX_AGE && !r.youth) return 1;
  const base = r.youth ? Math.min(BASE[Math.max(17, Math.min(21, r.age))], 0.35) : BASE[Math.max(17, r.age)];
  return base + (1 - base) * youngProof(ctx, r);
}
