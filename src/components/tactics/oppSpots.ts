// =============================================================================
// Taktik: die Spieler des kommenden Gegners für „Gegenspieler im Fokus“ – seine
// voraussichtliche Elf (KI-Vereine stellen zu jedem Spiel neu auf: `resolveLineup`)
// mit der Lage auf UNSEREM Feld (gespiegelt: sein Sturm steht vor unserem Tor),
// danach der übrige Kader. Reine Anzeige-Hilfe, ändert nichts.
// =============================================================================
import type { Club, Player, Position } from '../../types';
import { PITCH_GRID } from '../../data/pitchGrid';
import { resolveLineup } from '../../engine/match/team';

export interface OppSpot {
  p: Player; pos: Position;
  /** Lage in Prozent unseres Felds (x 0 = links, y 0 = sein Tor). */
  x: number; y: number;
  /** Steht in der voraussichtlichen Elf. */
  xi: boolean;
}

/** Übliche Lage einer Position (aus Sicht der eigenen Mannschaft). */
function gridOf(pos: Position): { x: number; y: number } {
  const pts = PITCH_GRID.filter((g) => g.position === pos);
  if (!pts.length) return { x: 50, y: 50 };
  return { x: pts.reduce((s, g) => s + g.x, 0) / pts.length, y: pts.reduce((s, g) => s + g.y, 0) / pts.length };
}

export function opponentSpots(opp: Club | null | undefined, players: Record<string, Player>, year: number): OppSpot[] {
  if (!opp) return [];
  const out: OppSpot[] = [];
  const seen = new Set<string>();
  try {
    const lu = resolveLineup(opp, players, false, 0, { year });
    const by = new Map((lu.slots ?? []).map((s) => [s.id, s]));
    for (const x of lu.xi) {
      const s = x.slot ? by.get(x.slot) : undefined;
      const at = s ?? gridOf(x.pos);
      out.push({ p: x.p, pos: x.pos, x: 100 - at.x, y: 100 - at.y, xi: true });
      seen.add(x.p.id);
    }
  } catch { /* ohne Aufstellung: nur der Kader */ }
  // vorn zuerst (Sturm, Mittelfeld, Abwehr, Torwart)
  out.sort((a, b) => b.y - a.y || a.x - b.x);
  const rest = opp.playerIds.map((id) => players[id]).filter((p): p is Player => !!p && !seen.has(p.id)).sort((a, b) => b.overall - a.overall);
  for (const p of rest) { const at = gridOf(p.naturalPosition); out.push({ p, pos: p.naturalPosition, x: 100 - at.x, y: 100 - at.y, xi: false }); }
  return out;
}
