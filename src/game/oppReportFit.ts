// =============================================================================
// Gegnerbericht › Stand der Vorbereitung für das heutige Spiel (Anzeige auf der Aufstellungsseite).
// Nur wenn der Bericht für das fällige Spiel gelesen wurde; sonst null. Eigene Datei, damit
// game/oppReport.ts und game/ownMatch.ts sich nicht gegenseitig importieren.
// =============================================================================
import { humanDataPeek } from './humanData';
import { buildOppReport, prepFitOf, type PrepFit } from './oppReport';
import { findOwnMatchDue } from './ownMatch';
import type { Game } from './state';

export function duePrepFit(g: Game): PrepFit | null {
  const e = humanDataPeek(g)?.oppReport;
  if (!e?.read) return null;
  const due = findOwnMatchDue(g);
  if (!due || due.matchId !== e.matchId) return null;
  const r = buildOppReport(g, due.side === 'home' ? due.awayId : due.homeId);
  return r ? prepFitOf(r, g.clubs[g.managedClubId]?.tactics) : null;
}
