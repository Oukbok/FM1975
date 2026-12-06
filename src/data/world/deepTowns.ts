// =============================================================================
// STÄDTE FÜR DIE TIEFEREN AUSLANDSLIGEN UND DEN NACHSCHUB (aktive Liste je Land)
// -----------------------------------------------------------------------------
// Echte Vereinsdaten gibt es nur für die 1./2. Ebene (data/world/clubs/<cc>.ts). Darunter
// spielen zuerst die übrigen Vereine des Landes aus den Weltdaten (Unterbau), danach
// erfundene Vereine aus diesen Orten – benannt nur nach dem Ort (bei zwei Vereinen eines
// Orts mit Farbe, engine/worldCountries.ts `newClub`). Eingebaute Orte: data/world/amateurTowns/.
// Ein Datensatz (`amateurPools`, Editor „Amateur-Pool“) ersetzt die Liste eines Landes
// (data/dataset/apply.ts `setAmateurTowns`). Deutschland nutzt die Amateur-Städte data/poolTowns.ts.
// =============================================================================
import { poolTownList } from '../poolTowns';
import { BUILTIN_AMATEUR_TOWNS } from './amateurTowns';

const fresh = (): Record<string, string[]> => JSON.parse(JSON.stringify(BUILTIN_AMATEUR_TOWNS));

export const DEEP_TOWNS: Record<string, string[]> = fresh();
Object.defineProperty(DEEP_TOWNS, 'ger', { get: () => poolTownList().map((t) => t.town), enumerable: false });

/** Orte je Land aus einem Datensatz setzen (fehlendes Land = eingebaut); null = alles eingebaut. */
export function setAmateurTowns(over: Record<string, string[]> | null): void {
  const base = fresh();
  for (const k of Object.keys(DEEP_TOWNS)) delete DEEP_TOWNS[k];
  for (const [cc, list] of Object.entries(base)) DEEP_TOWNS[cc] = over?.[cc] ?? list;
  for (const [cc, list] of Object.entries(over ?? {})) if (cc !== 'ger' && !DEEP_TOWNS[cc]) DEEP_TOWNS[cc] = list;
}
