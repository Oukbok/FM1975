// =============================================================================
// Eignungs-Rahmen beim Ziehen (Wunsch Pascal): Während ein Spieler gezogen wird,
// leuchten die Karten in der Farbe der Eignung (`positionSuitability`, Skala
// `suitabilityColor` wie Spalte „EIG“) – Feldkarten nach Eignung des gezogenen
// Spielers für die jeweilige Position, Bankkarten nach ihrer Eignung für die
// Position des vom Feld gezogenen Spielers. Gemeinsam für Aufstellung › Aufstellung
// und den Wechsel-Bildschirm im Textmodus. CSS `.fit`/`.lu-fit-badge` in 08-lineup-match.css.
// Wunsch Pascal 12/2026: nur geeignete Spieler leuchten – grün ab 75 (wie „EIG“ grün), orange
// ab 45 (darunter in „EIG“ rot); ungeeignete bekommen weder Rahmen noch Zahl. Die Kaderliste
// links leuchtet wie die Bank (`listFit`): Bank und Reserve nach Eignung für die Position des vom
// Feld gezogenen Spielers; die Spalte „Eig.“ zeigt solange genau diese Eignung.
// =============================================================================
import type { CSSProperties } from 'react';
import type { Player, Position } from '../../types';
import { positionSuitability, suitabilityColor } from '../../engine/positions';

/** Eignung je Position, einmal je Zug gerechnet (Aufrufer memoisiert über Spieler + Positionen). */
export function fitByPosition(p: Player, positions: Iterable<Position>): Partial<Record<Position, number>> {
  const out: Partial<Record<Position, number>> = {};
  for (const pos of positions) out[pos] ??= positionSuitability(p, pos);
  return out;
}

/** Eignung je Spieler (Bank) für eine Position. */
export function fitByPlayer(list: { id: string; p: Player }[], pos: Position): Record<string, number> {
  const out: Record<string, number> = {};
  for (const x of list) out[x.id] = positionSuitability(x.p, pos);
  return out;
}

/** Leuchtfarbe beim Ziehen: grün (geeignet) oder orange (bedingt geeignet), ungeeignet null. */
export function glowColor(v: number | null | undefined): string | null {
  if (v == null || v < 45) return null;
  return v >= 75 ? suitabilityColor(v) : 'var(--orange)';
}

/** Klasse + CSS-Variable `--fit` für die Hülle einer Karte/Zeile. */
export const fitProps = (v: number | null | undefined): { cls: string; style?: CSSProperties } => {
  const c = glowColor(v);
  return c == null ? { cls: '' } : { cls: 'fit', style: { '--fit': c } as CSSProperties };
};

/** Kleine Zahl an der Karte: Eignung des betreffenden Spielers (nur bei geeigneten). */
export function FitBadge({ v, title }: { v: number | null | undefined; title?: string }) {
  return glowColor(v) == null ? null : <span className="lu-fit-badge" title={title}>{v}</span>;
}

/**
 * Eignung einer Zeile der Kaderliste beim Ziehen vom Feld: Bank/Reserve = eigene Eignung für die
 * Position, von der gezogen wurde (wie die Bankkarten). Startelf-Zeilen leuchten nicht – ihre
 * Karten auf dem Feld zeigen die Eignung des gezogenen Spielers, das wäre in der Liste missverständlich.
 */
export function listFit(srcPos: Position | null | undefined, p: Player, onField: boolean): number | null {
  return srcPos && !onField ? positionSuitability(p, srcPos) : null;
}
