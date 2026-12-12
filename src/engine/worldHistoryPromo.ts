// =============================================================================
// AUFSTEIGER IN HISTORISCHER REIHENFOLGE (Wunsch Pascal 12/2026: „erstelle einen Pool an weiteren
// Vereinen in den europäischen Ländern, die in historisch richtiger Reihenfolge in die 1. Liga
// aufsteigen. Falls ein Verein schon in der 1. Liga ist, steigt ein anderer aus dem Pool des Landes auf.“)
// -----------------------------------------------------------------------------
// Für Länder mit Weltdaten (data/world/seasons) ist der Pool die Liste der echten Aufsteiger: alle
// Vereine, die in einer Saison neu in der 1. Liga standen, Saison für Saison in der Reihenfolge der
// Daten (`historicQueue`). Welche Vereine absteigen und wie viele aufsteigen, entscheidet weiter die
// Simulation (engine/worldSecond.ts). Danach ersetzt `historicPromotion` die sportlichen Aufsteiger durch
// die nächsten Vereine aus dem Pool, die nicht schon in der 1. Liga spielen und nicht gerade abgestiegen
// sind. Ausnahme (Wunsch Pascal 12/2026, „warum ist der Verein nicht aufgestiegen?“): der Meister jeder
// Staffel der 2. Ebene steigt immer sportlich auf; der Pool füllt nur die übrigen Aufstiegsplätze. Ein Verein des Pools, den es in der Welt noch nicht gibt, wird angelegt. Der ersetzte Aufsteiger
// bleibt in der 2. Liga, deren schwächster Verein geht in den Unterbau. Nach der letzten echten Saison
// (2025/26) und in Ländern ohne Daten bleibt es beim sportlichen Aufstieg.
// =============================================================================
import type { EuroClub } from '../data/europe';
import { COUNTRY_BY_KEY } from '../data/world/countries';
import { countryWorld } from '../data/world/index';
import { identOf } from '../game/worldCompose';
import type { WorldCountry, WorldState } from './worldTypes';

const queueCache = new Map<string, Map<number, string[]>>();

/** Echte Aufsteiger je Saison (Startjahr) eines Landes: Vereine der 1. Liga, die im Vorjahr nicht dabei waren. */
function promotionsByYear(cc: string): Map<number, string[]> {
  let m = queueCache.get(cc);
  if (m) return m;
  m = new Map();
  const seasons = countryWorld(cc)?.seasons as Record<string, { t1?: string[] }> | undefined;
  if (seasons) {
    for (const y of Object.keys(seasons).map(Number).sort((a, b) => a - b)) {
      const prev = seasons[y - 1]?.t1, cur = seasons[y]?.t1;
      if (!prev?.length || !cur?.length) continue;
      const before = new Set(prev);
      const up = cur.filter((id) => !before.has(id));
      if (up.length) m.set(y, up);
    }
  }
  queueCache.set(cc, m);
  return m;
}

/** Pool ab Saison `year`: echte Aufsteiger dieser und aller späteren Saisons (Welt-IDs `w_…`), ohne Doppelte. */
export function historicQueue(cc: string, year: number): string[] {
  const m = promotionsByYear(cc);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const y of [...m.keys()].sort((a, b) => a - b)) {
    if (y < year) continue;
    for (const id of m.get(y)!) { const wid = `w_${id}`; if (!seen.has(wid)) { seen.add(wid); out.push(wid); } }
  }
  return out;
}

/** Hat das Land für die Saison `year` echte Aufsteiger in den Daten? */
const hasHistory = (cc: string, year: number) => promotionsByYear(cc).has(year) || [...promotionsByYear(cc).keys()].some((y) => y > year);

/**
 * Sportliche Aufsteiger in die 1. Liga der neuen Saison `endYear` durch die nächsten Vereine des historischen
 * Pools ersetzen. `oldT1` = 1. Liga der abgelaufenen Saison, `winners` = Staffelmeister der 2. Ebene (steigen immer
 * sportlich auf und werden nie ersetzt). Liefert die Zahl der Ersetzungen.
 */
export function historicPromotion(w: WorldState, euroClubs: Record<string, EuroClub>, c: WorldCountry, oldT1: string[], endYear: number, winners: string[] = []): number {
  const cc = COUNTRY_BY_KEY[c.name]?.cc;
  if (!cc || !hasHistory(cc, endYear)) return 0;
  const before = new Set(oldT1);
  const t1 = c.tiers[0];
  const won = new Set(winners);
  const promoted = t1.filter((id) => !before.has(id) && !won.has(id));
  if (!promoted.length) return 0;
  const relegated = new Set(oldT1.filter((id) => !t1.includes(id)));
  const inT1 = new Set(t1);
  const picks = historicQueue(cc, endYear).filter((id) => !relegated.has(id) && !won.has(id) && (!inT1.has(id) || promoted.includes(id))).slice(0, promoted.length);
  const keep = new Set(picks.filter((id) => promoted.includes(id)));
  const victims = promoted.filter((id) => !keep.has(id));
  let n = 0;
  for (const q of picks) {
    if (keep.has(q)) continue;
    const victim = victims.shift();
    if (!victim) break;
    if (!ensureClub(w, euroClubs, c, cc, q, endYear, euroClubs[victim]?.strength)) { victims.unshift(victim); continue; }
    // Aufsteiger aus dem Pool an die Stelle des sportlichen Aufsteigers.
    const t2 = c.tiers[1];
    const i2 = t2.indexOf(q);
    t1[t1.indexOf(victim)] = q;
    // Kam der historische Aufsteiger aus der 2. Liga, nimmt der ersetzte Verein einfach seinen Platz ein
    // (sonst schrumpfte die 2. Liga bei leerem Unterbau um einen Verein, z. B. Niederlande 1976/77).
    if (i2 < 0) removeEverywhere(c, q);
    if (i2 >= 0) t2[i2] = victim;
    else if (t2.length) {
      // Der ersetzte Verein bleibt zweitklassig: er nimmt den Platz des schwächsten Vereins der 2. Liga, der geht in den Unterbau.
      let wi = 0;
      for (let i = 1; i < t2.length; i++) if ((euroClubs[t2[i]]?.strength ?? 0) < (euroClubs[t2[wi]]?.strength ?? 0)) wi = i;
      (c.pool ??= []).push(t2[wi]);
      t2[wi] = victim;
    } else (c.pool ??= []).push(victim);
    const e = euroClubs[q];
    if (e && euroClubs[victim]) e.strength = Math.max(e.strength, euroClubs[victim].strength);
    n++;
  }
  return n;
}

/** Verein aus der 2. Liga, dem Unterbau oder den tieferen Ebenen nehmen (die Lücke füllt der Aufrufer). */
function removeEverywhere(c: WorldCountry, id: string): void {
  const t2 = c.tiers[1];
  const i2 = t2.indexOf(id);
  if (i2 >= 0) {
    // Lücke in der 2. Liga: bester Verein des Unterbaus rückt nach (Größe der Staffeln bleibt).
    const fill = c.pool?.shift();
    if (fill) t2[i2] = fill; else { t2.splice(i2, 1); if (c.groups?.length) c.groups = undefined; c.tier2 = t2.length; }
    return;
  }
  if (c.pool) c.pool = c.pool.filter((x) => x !== id);
  for (const d of c.deep ?? []) {
    const k = d.ids.indexOf(id);
    if (k < 0) continue;
    const fill = c.pool?.shift();
    if (fill) d.ids[k] = fill; else d.ids.splice(k, 1);
  }
}

/** Verein des Pools anlegen, falls es ihn in der Welt noch nicht gibt (Name/Farben aus den Weltdaten). */
function ensureClub(w: WorldState, euroClubs: Record<string, EuroClub>, c: WorldCountry, cc: string, wid: string, year: number, strength = 50): boolean {
  if (euroClubs[wid] && w.meta[wid]) {
    if (euroClubs[wid].country !== c.name) return false; // inzwischen in einem anderen Land (Teilung)
    return true;
  }
  const ident = identOf(cc, wid.slice(2), year);
  if (!ident) return false;
  euroClubs[wid] = { id: wid, name: ident.name, shortName: ident.shortName, city: ident.city, country: c.name, strength, colors: { primary: ident.primary, secondary: ident.secondary }, comp: 'uefa' };
  w.meta[wid] = { country: c.name, size: 0.3, home: 0.3, cycle: 0 };
  return true;
}
