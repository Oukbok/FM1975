// =============================================================================
// DATEN JE MENSCHLICHEM MANAGER (Projektregel 12/2026, Vorbereitung Mehrspieler):
// Neue Systeme legen alles, was dem Menschen gehört (Sammlungen, Vermächtnis …),
// gebündelt unter `game.humans[<id>]` ab statt lose im Spielstand. Heute gibt es
// genau einen Menschen (`HUMAN_ID`). Optionales Feld, alte Spielstände brauchen nichts.
// =============================================================================
import type { Game } from './state';
import type { AlbumState } from './legacy/album';

/** Kennung des (heute einzigen) menschlichen Managers. */
export const HUMAN_ID = 'h1';

export interface HumanBundle {
  /** Sammelalbum (game/legacy/album.ts). */
  album?: AlbumState;
  /** Vermächtnis: Amtszeiten der Generationen (game/legacy/generations.ts). */
  legacy?: import('./legacy/generations').LegacyState;
}

type G = Game & { humans?: Record<string, HumanBundle> };

/** Daten eines Menschen (legt das Bündel bei Bedarf an). */
export function humanData(g: Game, id: string = HUMAN_ID): HumanBundle {
  const all = ((g as G).humans ??= {});
  return (all[id] ??= {});
}

/** Nur lesen, ohne anzulegen (Anzeigen). */
export function humanDataPeek(g: Game, id: string = HUMAN_ID): HumanBundle | undefined {
  return (g as G).humans?.[id];
}
