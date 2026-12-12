// =============================================================================
// DATEN DER PERSON (Mehrspieler Schritt 2, docs/systems/multiplayer.md)
// Profil, Karriere, Privatleben, Nationaltrainer-Posten, Scouting, Merklisten, Postfach,
// laufende Gespräche … gehören dem Menschen, nicht dem Verein (reisen beim Vereinswechsel
// mit). Gespeichert in `humans[id]`; Code liest und schreibt sie nur über `personOf(g)`.
// =============================================================================
import type { FlatGame, Game, PersonFields } from './state';
import { activeHumanId, humanData } from './humanData';

/** Felder des Spielstands, die zur Person gehören. */
export const PERSON_KEYS = [
  'manager', 'career', 'private', 'privateOff',
  'nationalJob', 'nationalOffer', 'nationalDeclined', 'nationalSackable', 'nationalOnly',
  'promiseTrust', 'scouting', 'watchlist', 'watchLists', 'savedTactics', 'savedLineups', 'pressConf',
  'transferTalks', 'loanTalks', 'staffTalks', 'sponsorTalks',
  /** Postfach: jede Person hat ihr eigenes (Nachrichten der Welt für alle stehen in `newsWire`). */
  'messages',
] as const satisfies readonly (keyof PersonFields)[];

export type PersonKey = (typeof PERSON_KEYS)[number];
export type Person = PersonFields;

/** Daten der Person am Zug. */
export function personOf(g: Game): Person {
  return humanData(g, activeHumanId(g)) as Person;
}

/** Alte flache Felder in das Bündel der Person am Zug verschieben (idempotent). */
export function bundlePerson(g: Game): void {
  const flat = g as FlatGame & Record<string, unknown>;
  if (!PERSON_KEYS.some((k) => k in flat)) return;
  const b = personOf(g) as unknown as Record<string, unknown>;
  for (const k of PERSON_KEYS) if (k in flat) { b[k] = flat[k]; delete flat[k]; }
}
