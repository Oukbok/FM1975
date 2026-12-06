// Amateur-Pool im Editor: Listen je Land, Bedarf aus der Ligastruktur, belegte Orte.
import { builtinDataset } from '../../../data/dataset/builtin';
import type { Dataset } from '../../../data/dataset/schema';
import { localCity } from '../../../data/clubNames/cities';
import { deepLevelsFor, hasDeepData } from '../../../data/world/deepStructure';
import { builtinWorldData } from '../../../data/world/index';
import type { AmateurTown } from '../../../data/world/amateurTowns';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

let builtin: Record<string, AmateurTown[]> | null = null;
/** Eingebaute Listen (nur lesen; einmal je Sitzung kopiert). */
export const builtinPools = () => (builtin ??= builtinDataset().amateurPools ?? {});

/** Liste eines Landes, wie sie im Spiel gilt (Datensatz, sonst eingebaut). Nur lesen. */
export function poolOf(ds: Dataset, cc: string): AmateurTown[] {
  return ds.amateurPools?.[cc] ?? builtinPools()[cc] ?? [];
}
/** Liste eines Landes zum Bearbeiten (legt sie im Datensatz an). */
export function editPool(ds: Dataset, cc: string): AmateurTown[] {
  const p = (ds.amateurPools ??= {});
  return (p[cc] ??= clone(builtinPools()[cc] ?? []));
}

const needCache = new Map<string, number>();
/** Höchste Zahl an Vereinen in Ebene 3/4 zwischen 1975 und 2030 (0 = Land hat nur zwei Ebenen). */
export function deepNeed(cc: string): number {
  const hit = needCache.get(cc);
  if (hit != null) return hit;
  let need = 0;
  if (hasDeepData(cc)) for (let y = 1975; y <= 2030; y++) need = Math.max(need, deepLevelsFor(cc, y, 4).reduce((s, l) => s + l.groups.reduce((a, b) => a + b, 0), 0));
  needCache.set(cc, need);
  return need;
}

/** Orte (in Landesform, klein), in denen das Land schon einen Verein hat. */
export function takenTowns(ds: Dataset, cc: string): Set<string> {
  const w = ds.worldData?.[cc] ?? builtinWorldData()[cc];
  return new Set((w?.clubs ?? []).map((c) => localCity(cc, c.city).toLowerCase()));
}
export const townSig = (cc: string, town: string) => localCity(cc, town).toLowerCase();

export interface PoolStatus { towns: number; free: number; need: number; target: number; ok: boolean }
/** Richtwert: tiefe Länder Bedarf der Ebenen 3/4 + 20 Reserve abzüglich echter Vereine unter Ebene 2; sonst 20. */
export function poolStatus(ds: Dataset, cc: string): PoolStatus {
  const list = poolOf(ds, cc);
  const taken = takenTowns(ds, cc);
  const free = list.filter((t) => !taken.has(townSig(cc, t.town))).length;
  const need = deepNeed(cc);
  const w = ds.worldData?.[cc] ?? builtinWorldData()[cc];
  const last = w ? Object.keys(w.seasons).map(Number).sort((a, b) => b - a)[0] : undefined;
  const row = last != null ? w!.seasons[last] : undefined;
  const top = row ? row.t1.length + (row.t2?.length ?? 0) + (row.t2b?.length ?? 0) : 0;
  const below = Math.max(0, (w?.clubs.length ?? 0) - top);
  const target = need ? Math.max(20, need + 20 - below) : 20;
  return { towns: list.length, free, need, target, ok: free >= target };
}
