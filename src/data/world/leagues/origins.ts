// =============================================================================
// ERSTE LIGEN – Herkünfte der Spieler für Länder ohne eigene Herkunft in data/origins.ts
// (Wunsch Pascal: Kader für alle Länder; die Spieler tragen die Nationalität ihres Landes,
// damit die Nationalmannschaften – game/national – echte Spieler mit Verein finden).
// Namen aus der Namensliste der Nation (data/nationNames.ts über data/worldNations.ts
// `NATION_NAMES`), Gesichtsgruppe nach Sprachraum. Angelegt als `n_<cc>` in ORIGINS beim
// Laden des Moduls und nach dem Anwenden eines Datensatzes (data/dataset/apply.ts).
// =============================================================================
import { ORIGINS, type FaceGroup, type Origin } from '../../origins';
import { nameListFor } from '../../nationNames';
import { NATION_NAMES } from '../../worldNations';
import type { LeagueDef } from './types';

/** Gesichtsgruppe je Namensliste (grob; nie sichtbar, nur fürs Gesicht). */
const FACE: Record<string, FaceGroup> = {
  lux: 'mitteleuropa', mlt: 'suedeuropa', fro: 'nordeuropa', alb: 'balkan', rou: 'osteuropa', est: 'nordeuropa', lva: 'nordeuropa', ltu: 'nordeuropa',
  geo: 'tuerkei', arm: 'tuerkei', aze: 'tuerkei', kaz: 'tuerkei', central_asia: 'tuerkei', rus: 'osteuropa', srb: 'balkan', cro: 'balkan', sui: 'mitteleuropa', ita: 'suedeuropa', esp: 'suedeuropa', eng: 'nordeuropa',
  sahel: 'westafrika', sen: 'westafrika', luso_af: 'westafrika', east_af: 'westafrika', eth: 'westafrika', sud: 'nordafrika', ssd: 'westafrika', som: 'westafrika',
  south_af: 'westafrika', ind_ocean: 'westafrika', cmr: 'westafrika', civ: 'westafrika', gha: 'westafrika', cod: 'westafrika', egy: 'nordafrika',
  levant: 'nordafrika', ksa: 'nordafrika', pak: 'nordafrika', south_asia: 'nordafrika',
  mng: 'ostasien', tha: 'ostasien', malay: 'ostasien', phi: 'ostasien', vie: 'ostasien', indochina: 'ostasien', chn: 'ostasien', kor: 'ostasien',
  pacific: 'lateinamerika', pacific_fr: 'lateinamerika', carib_en: 'westafrika', hai: 'westafrika', carib_nl: 'westafrika',
  per: 'lateinamerika', col: 'lateinamerika', crc: 'lateinamerika', mex: 'lateinamerika', usa: 'mitteleuropa',
};

/** Herkunft eines Landes anlegen (idempotent). */
export function leagueOrigin(def: LeagueDef): Origin | undefined {
  if (!def.origin.startsWith('n_') || !def.nat) return ORIGINS[def.origin];
  const have = ORIGINS[def.origin];
  if (have) return have;
  const listId = NATION_NAMES[def.nat] ?? 'eng';
  const names = nameListFor(listId);
  const base = ORIGINS[listId];
  const o: Origin = { id: def.origin, nationality: def.nat, face: base?.face ?? FACE[listId] ?? 'westafrika', first: [...names.first], last: [...names.last] };
  ORIGINS[def.origin] = o;
  return o;
}

/** Alle fehlenden Herkünfte der ersten Ligen anlegen. */
export function registerLeagueOrigins(defs: LeagueDef[]): void {
  for (const d of defs) leagueOrigin(d);
}
