// =============================================================================
// DATEN DES GEFÜHRTEN VEREINS (Mehrspieler Schritt 2, docs/systems/multiplayer.md)
// Stab, Trainingsplan, Budget, Marketing, Planungen, Umfeld, Jugendcamps … gehören dem
// Verein, den ein Mensch führt. Heute liegen sie noch lose im Spielstand (`g.staff` …);
// Code liest und schreibt sie nur über `clubMgmt(g)`, damit sie später ohne Suche je
// Verein abgelegt werden können (dann `clubMgmt(g, clubId)`).
// =============================================================================
import type { Game } from './state';

/** Felder des Spielstands, die zum menschlich geführten Verein gehören. */
export type ClubMgmtKey =
  | 'staff' | 'hiredStaff' | 'trainingPlan' | 'trainingFocus' | 'budget'
  | 'marketing' | 'marketingFx' | 'marketingBrand' | 'activities' | 'planResults'
  | 'environment' | 'youthCamps' | 'foerderSpieler' | 'youthNotes' | 'youthProTraining'
  | 'youthApproaches' | 'devReportSnapshot' | 'euphoria' | 'transferInstallments';

export type ClubMgmt = Pick<Game, ClubMgmtKey>;

/** Daten des Vereins, den der Mensch am Zug führt (heute: Felder direkt im Spielstand). */
export function clubMgmt(g: Game): ClubMgmt {
  return g;
}
