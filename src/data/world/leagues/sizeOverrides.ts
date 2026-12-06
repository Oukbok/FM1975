// =============================================================================
// Größe der 1. Liga je Zeitraum für die Länder außerhalb der Weltdaten (Datensatz-Feld `leagueSizes`,
// Editor › Länder & Ligen › Ligasystem & Reformen). Die eingebauten Werte stehen in LeagueDef.size
// (data/world/leagues/*.ts) und werden beim Laden dieses Moduls gesichert; ein Datensatz ersetzt je
// Land die ganze Liste ([ab Saison, Vereine], aufsteigend). Gelesen live über leagueSizeAt/leagueDefActive.
// =============================================================================
import { LEAGUE_DEFS } from './index';

const BUILTIN = new Map(LEAGUE_DEFS.map((d) => [d.cc, d.size.map(([y, n]) => [y, n] as [number, number])]));

/** Eingebaute Größen eines Landes (Kopie) oder null. */
export const builtinLeagueSizes = (cc: string): [number, number][] | null => BUILTIN.get(cc)?.map(([y, n]) => [y, n]) ?? null;

export function applyLeagueSizes(over: Record<string, [number, number][]> | null | undefined): void {
  for (const d of LEAGUE_DEFS) {
    const o = over?.[d.cc];
    const ok = Array.isArray(o) && o.length > 0 && o.every((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1]));
    d.size = (ok ? o! : BUILTIN.get(d.cc) ?? d.size).map(([y, n]) => [y, n] as [number, number]).sort((a, b) => a[0] - b[0]);
  }
}
