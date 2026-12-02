// =============================================================================
// Seitenwechsel aus beliebigen Bausteinen (z. B. Knopf im leeren Zustand `Empty`).
// GameShell meldet `setScreenOpener` an; außerhalb eines Spiels gibt `openScreen` false zurück.
// =============================================================================
import type { Screen } from '../shell/navigation';

let opener: ((s: Screen) => void) | null = null;

/** Von GameShell gesetzt. Rückgabe = Abmelden. */
export function setScreenOpener(fn: ((s: Screen) => void) | null): () => void {
  opener = fn;
  return () => { if (opener === fn) opener = null; };
}

/** Seite öffnen; false, wenn keine Shell angemeldet ist. */
export function openScreen(s: Screen): boolean {
  if (!opener) return false;
  opener(s);
  return true;
}

export function canOpenScreen(): boolean { return !!opener; }
