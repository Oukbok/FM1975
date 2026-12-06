// =============================================================================
// Datensatz-Feld `amateurPools` (Wunsch Pascal 6.12.2026: Amateur-Pool je Land, im Editor änderbar).
// Je Land eine Liste von Orten; Deutschland mit Region (englische Werte im Datensatz, im Spiel die
// Staffeln von data/poolTowns.ts). Fehlt ein Land, gilt die eingebaute Liste. Ersetzt das alte Feld
// `poolTowns` (nur Deutschland); alte Datensätze stellt upgrade.ts um.
// =============================================================================
import { LV_POOL, OBERLIGA_TOWNS, POOL_TOWNS, POOL_TOWNS_DEFAULT, poolTownList, setPoolTownExtras, type PoolRegion, type PoolTown } from '../poolTowns';
import { DEEP_TOWNS, setAmateurTowns } from '../world/deepTowns';
import type { AmateurRegion, AmateurTown } from '../world/amateurTowns';

export type AmateurPools = Record<string, AmateurTown[]>;

const EN: Record<PoolRegion, AmateurRegion> = { nord: 'north', west: 'west', sued: 'south', nordost: 'northeast' };
const DE: Record<AmateurRegion, PoolRegion> = { north: 'nord', west: 'west', south: 'sued', northeast: 'nordost' };
export const isAmateurRegion = (v: unknown): v is AmateurRegion => typeof v === 'string' && v in DE;

/** Aktive Listen aller Länder im Datensatz-Format (eingebauter Datensatz, Export). */
export function currentAmateurPools(): AmateurPools {
  const out: AmateurPools = { ger: poolTownList().map((t) => ({ town: t.town, region: EN[t.group] })) };
  for (const [cc, list] of Object.entries(DEEP_TOWNS)) out[cc] = list.map((town) => ({ town }));
  return out;
}

/** Altes Feld `poolTowns` (nur die Grundliste) → deutsche Liste samt Zusatzstädten der Oberliga-Zeit. */
export function legacyGermanPool(list: PoolTown[]): AmateurTown[] {
  const ok = list.filter((t) => t && typeof t.town === 'string' && t.town.trim() && t.group in EN);
  const known = new Set(ok.map((t) => t.town));
  return [...ok.map((t) => ({ town: t.town.trim(), region: EN[t.group] })),
    ...OBERLIGA_TOWNS.filter((t) => !known.has(t.town)).map((t) => ({ town: t.town, region: EN[LV_POOL[t.lv]] }))];
}

const clean = (list: unknown, ger: boolean): AmateurTown[] | undefined => {
  if (!Array.isArray(list)) return undefined;
  const seen = new Set<string>();
  const out: AmateurTown[] = [];
  for (const t of list as AmateurTown[]) {
    const town = typeof t?.town === 'string' ? t.town.trim() : '';
    if (!town || seen.has(town) || (ger && !isAmateurRegion(t.region))) continue;
    seen.add(town);
    out.push(ger ? { town, region: t.region } : { town });
  }
  return out;
};

/** Datensatz anwenden (data/dataset/apply.ts); `base` = eingebaute Listen. */
export function applyAmateurPools(pools: AmateurPools | undefined, base: AmateurPools | undefined): void {
  const ger = clean(pools?.ger, true);
  if (ger?.length && JSON.stringify(ger) !== JSON.stringify(base?.ger)) {
    POOL_TOWNS.splice(0, POOL_TOWNS.length, ...ger.map((t) => ({ town: t.town, group: DE[t.region!] })));
    setPoolTownExtras(false);
  } else {
    POOL_TOWNS.splice(0, POOL_TOWNS.length, ...POOL_TOWNS_DEFAULT.map((t) => ({ ...t })));
    setPoolTownExtras(true);
  }
  const over: Record<string, string[]> = {};
  for (const [cc, list] of Object.entries(pools ?? {})) {
    if (cc === 'ger') continue;
    const c = clean(list, false);
    if (c && JSON.stringify(c) !== JSON.stringify(base?.[cc])) over[cc] = c.map((t) => t.town);
  }
  setAmateurTowns(Object.keys(over).length ? over : null);
}
