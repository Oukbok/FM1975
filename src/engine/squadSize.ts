// =============================================================================
// Kadergröße je Epoche und Verein (Wunsch Pascal 6.12.2026: „Recherchiere, wie groß
// Durchschnittskader heute sind und früher waren, und halte zu Spielstart und im
// laufenden Spiel ungefähr diese Größe – Vereine gehen unterschiedlich an die Sache ran“).
// -----------------------------------------------------------------------------
// Profikader (ohne Jugend), Stützwerte aus den Spielerlisten des Fußballbund-Datencenters
// (1. Liga 1979/80: 20–25 Spieler je Verein, 1989/90 um 27, 1999/2000 bis 31, 2009/10 um 30)
// und den Auswertungen eines Fußball-Forschungsinstituts für die großen Ligen heute
// (Ø 25 eingesetzte Spieler je Saison, gemeldete Kader 25–30, Spanne einzelner Vereine
// groß). Mehr Auswechslungen (2 → 3 ab 1995 → 5 ab 2020), Bosman-Urteil und Rotation
// in mehreren Wettbewerben haben die Kader über die Jahrzehnte wachsen lassen.
// Unterklassige Vereine halten etwas kleinere Kader, Topvereine etwas größere; jeder Verein
// hat dazu einen festen Stil (−3 … +3), damit nicht alle gleich groß sind (Wunsch Pascal:
// moderne 1. Ligen wirklich 25–30, sonst 3–7 Spieler Unterschied zwischen den Vereinen).
// =============================================================================

/** Ø Profikader eines Erstligisten nach Jahr (Stützstellen, dazwischen linear). */
const ERA: [number, number][] = [[1963, 19.5], [1975, 21.5], [1985, 23.5], [1995, 25], [2005, 27], [2015, 27.5], [2100, 27.5]];

export interface SquadSize {
  /** Darunter kauft bzw. füllt der Verein auf. */
  min: number;
  /** Übliche Größe, die der Verein anstrebt. */
  target: number;
  /** Darüber gibt er Spieler ab und holt niemanden mehr. */
  max: number;
}

/** Ø Profikader der 1. Liga im Jahr (Saisonstart). */
export function eraSquadTarget(year: number): number {
  for (let i = 1; i < ERA.length; i++) {
    const [y1, v1] = ERA[i], [y0, v0] = ERA[i - 1];
    if (year <= y1) return year <= y0 ? v0 : v0 + ((v1 - v0) * (year - y0)) / (y1 - y0);
  }
  return ERA[ERA.length - 1][1];
}

function hashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Fester Kaderstil eines Vereins: −3 (kleiner, eingespielter Kader) … +3 (großer Kader mit viel Rotation). */
export function squadStyle(clubId: string): number {
  return (hashId(`squad|${clubId}`) % 7) - 3;
}

/**
 * Kadergröße eines Vereins. `tier` = Liga-Ebene (1 = 1. Liga), `reputation` 0–100.
 * Spanne: Ziel ± 2, nie unter 17 und nie über 33. Moderne 1. Ligen (ab 2010) liegen bei 25–30.
 */
export function squadSizeFor(clubId: string, year: number, tier = 1, reputation = 65): SquadSize {
  const era = eraSquadTarget(year);
  const tierAdj = tier <= 1 ? 0 : tier === 2 ? -1 : -2;
  const repAdj = reputation >= 85 ? 1 : reputation < 55 ? -1 : 0;
  let target = Math.max(18, Math.min(31, Math.round(era + tierAdj + repAdj + squadStyle(clubId))));
  if (tier <= 1 && year >= 2010) {
    target = Math.max(25, Math.min(30, target));
    return { min: Math.max(25, target - 2), target, max: Math.min(30, target + 2) };
  }
  return { min: Math.max(17, target - 2), target, max: Math.min(33, target + 2) };
}
