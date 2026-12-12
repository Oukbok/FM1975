// =============================================================================
// DATEN DER PERSON (Mehrspieler Schritt 2, docs/systems/multiplayer.md)
// Profil, Karriere, Privatleben, Nationaltrainer-Posten, Scouting, Merklisten, laufende
// Gespräche … gehören dem Menschen, nicht dem Verein (reisen beim Vereinswechsel mit).
// Heute liegen sie noch lose im Spielstand; Code liest und schreibt sie nur über
// `personOf(g)`, damit sie später ohne Suche in `humans[id]` wandern können.
// =============================================================================
import type { Game } from './state';

/** Felder des Spielstands, die zur Person am Zug gehören. */
export type PersonKey =
  | 'manager' | 'career' | 'private' | 'privateOff'
  | 'nationalJob' | 'nationalOffer' | 'nationalDeclined' | 'nationalSackable' | 'nationalOnly'
  | 'promiseTrust' | 'firedMilestones' | 'unlockedFeatures'
  | 'scouting' | 'watchlist' | 'watchLists' | 'savedTactics' | 'savedLineups' | 'pressConf'
  | 'transferTalks' | 'loanTalks' | 'staffTalks' | 'sponsorTalks'
  /** Postfach: jede Person hat ihr eigenes (Nachrichten der Welt für alle stehen in `newsWire`). */
  | 'messages';

export type Person = Pick<Game, PersonKey>;

/** Daten der Person am Zug (heute: Felder direkt im Spielstand). */
export function personOf(g: Game): Person {
  return g;
}
