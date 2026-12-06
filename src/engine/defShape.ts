// =============================================================================
// Formation gegen den Ball (Wunsch Pascal 12/2026, Taktikerstellung Schritt „Defensiv“)
// -----------------------------------------------------------------------------
// Neben der Formation mit Ball (`Tactics.formation`) kann eine Taktik eine eigene Form
// gegen den Ball haben (`Tactics.defFormation`, fehlt = wie mit Ball). Die Spieler der
// Formation mit Ball werden den Plätzen dieser Form zugeordnet (kürzeste Wege, `mapShape`),
// die Höhe ergibt sich aus Pressing und Abwehrlinie (`squeezeShape`).
// Wirkung im Spiel bewusst leicht (`defShapeFx`): ein Mann mehr in der Kette senkt die
// Konteranfälligkeit, einer mehr vorn presst stärker, aber jede Umstellung kostet etwas Laufarbeit
// und mehr Abstand zum Tor beim Umschalten. Reine Funktionen, kein Zufall.
// =============================================================================
import type { Position, Tactics } from '../types';
import { getFormation, FORMATIONS, type Formation, type FormationSlot } from '../data/formations';
import { formationTraits } from '../data/formationAdvice';

export interface ShapeSpot { id: string; position: Position; x: number; y: number }

/** Eigene Form gegen den Ball (null = wie mit Ball oder unbekannt). */
export function defFormationOf(t: Pick<Tactics, 'formation' | 'defFormation'> | undefined): Formation | null {
  const id = t?.defFormation;
  if (!id) return null;
  const f = FORMATIONS.find((x) => x.id === id);
  if (!f || f.id === getFormation(t!.formation).id) return null;
  return f;
}

const cost = (a: FormationSlot, b: FormationSlot) => Math.abs(a.y - b.y) * 1.1 + Math.abs(a.x - b.x) * 0.8;

/**
 * Plätze der Form `def` für die Spieler der Slots `off` (gleiche IDs wie `off`): Torwart bleibt Torwart,
 * sonst kürzeste Gesamtwege (gierig, danach Tausch zweier Spieler, solange es kürzer wird).
 */
export function mapShape(off: readonly FormationSlot[], def: Formation): ShapeSpot[] {
  const gkO = off.find((s) => s.position === 'TW'), gkD = def.slots.find((s) => s.position === 'TW');
  const fo = off.filter((s) => s !== gkO), fd = def.slots.filter((s) => s !== gkD);
  const pairs: [number, number, number][] = [];
  fo.forEach((a, i) => fd.forEach((b, j) => pairs.push([cost(a, b), i, j])));
  pairs.sort((x, y) => x[0] - y[0]);
  const of = new Array<number>(fo.length).fill(-1), used = new Set<number>();
  for (const [, i, j] of pairs) if (of[i] < 0 && !used.has(j)) { of[i] = j; used.add(j); }
  for (let i = 0; i < fo.length; i++) if (of[i] < 0) { const j = fd.findIndex((_, k) => !used.has(k)); of[i] = j; used.add(j); }
  for (let round = 0, better = true; better && round < 20; round++) {
    better = false;
    for (let a = 0; a < fo.length; a++) for (let b = a + 1; b < fo.length; b++) {
      const now = cost(fo[a], fd[of[a]]) + cost(fo[b], fd[of[b]]), swap = cost(fo[a], fd[of[b]]) + cost(fo[b], fd[of[a]]);
      if (swap < now - 0.01) { [of[a], of[b]] = [of[b], of[a]]; better = true; }
    }
  }
  const out: ShapeSpot[] = fo.map((s, i) => { const d = fd[of[i]] ?? s; return { id: s.id, position: d.position, x: d.x, y: d.y }; });
  if (gkO) out.unshift({ id: gkO.id, position: 'TW', x: gkD?.x ?? 50, y: gkD?.y ?? 90 });
  return out;
}

/**
 * Form gegen den Ball auf dem Feld: Abwehr auf der Höhe der Abwehrlinie, die vorderste Reihe auf der Höhe
 * des Pressings (Stufen 0–4), dazwischen gleichmäßig; das Ganze etwas enger.
 */
export function squeezeShape(spots: readonly ShapeSpot[], pressStep: number, lineStep: number): ShapeSpot[] {
  const lineY = 82 - lineStep * 5, frontY = 58 - pressStep * 8;
  return spots.map((s) => {
    if (s.position === 'TW') return { ...s, y: 91 - lineStep * 1.2 };
    const k = Math.max(0, Math.min(1, (88 - s.y) / 66));
    const wide = ['LA', 'RA', 'LM', 'RM'].includes(s.position);
    return { ...s, x: 50 + (s.x - 50) * (wide ? 0.84 : 0.9), y: lineY - k * (lineY - frontY) };
  });
}

export interface DefShapeFx {
  /** Mehr (+) oder weniger (−) Spieler in der Abwehrkette als mit Ball. */
  back: number;
  /** Mehr (+) oder weniger (−) Spieler vorn als mit Ball. */
  front: number;
}

/** Unterschied der Form gegen den Ball zur Form mit Ball (0/0 = keine eigene Form). */
export function defShapeFx(t: Pick<Tactics, 'formation' | 'defFormation'> | undefined): DefShapeFx {
  const d = defFormationOf(t);
  if (!d) return { back: 0, front: 0 };
  const a = formationTraits(getFormation(t!.formation)), b = formationTraits(d);
  const c = (v: number) => Math.max(-2, Math.min(2, v));
  return { back: c(b.back - a.back), front: c(b.front - a.front) };
}
