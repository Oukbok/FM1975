// =============================================================================
// Weltdaten-Register: echte (verfremdete) Vereine + Ligazusammensetzung je Land/Saison
// -----------------------------------------------------------------------------
// NEUES LAND EINBINDEN = EINE ZEILE unten im Block „Länder“:
//   import * as eng1 from './clubs/eng'; import * as eng2 from './seasons/eng'; add('eng', eng1, eng2);
// (`add` sucht die Exporte CLUBS_<CC>/SEASONS_<CC> selbst.) Fehlt ein Land, läuft es wie
// bisher mit erfundenen Städtevereinen (data/worldSeed.ts) bzw. Deutschland mit den
// Vereinen von 1975 (data/generate.ts). Format: docs/specs/WORLD_DATA_SPEC.md.
// Ein Datensatz (Editor) kann je Land Vereine/Saisons überschreiben (`setWorldOverride`).
// =============================================================================
import type { RealClub, SeasonRow } from './types';
import { projectRow } from './projection';
import { addClubNameSource, clubName, resetClubNames } from '../clubNames/index';

export interface CountryWorld {
  clubs: RealClub[];
  /** Schlüssel = Saison-Startjahr (1975 = 1975/76). */
  seasons: Record<number, SeasonRow>;
}

/** Eingebaute Daten aus den Länderdateien. */
const BUILTIN: Record<string, CountryWorld> = {};
/** Überschreibungen aus dem aktiven Datensatz (Editor). */
let OVERRIDE: Record<string, CountryWorld> = {};

const cache = new Map<string, Map<string, RealClub>>();
const builtinNameCache = new Map<string, Set<string>>();
/** Zähler je Datenänderung (registerCountryData/setWorldOverride) – für abgeleitete Zwischenspeicher (data/world/structure.ts). */
let dataVersion = 0;
export const worldDataVersion = (): number => dataVersion;

type Mod = Record<string, unknown>;
function add(cc: string, ...mods: Mod[]): void {
  const up = cc.toUpperCase();
  const clubs = mods.map((m) => m[`CLUBS_${up}`]).find(Array.isArray) as RealClub[] | undefined;
  const seasons = mods.map((m) => m[`SEASONS_${up}`]).find((x) => x && typeof x === 'object' && !Array.isArray(x)) as Record<number, SeasonRow> | undefined;
  registerCountryData(cc, clubs ?? [], seasons ?? {});
}

// --- Länder (eine Zeile je Land) ---------------------------------------------
import * as ger1 from './clubs/ger'; import * as ger2 from './seasons/ger'; add('ger', ger1, ger2);
import * as gdr1 from './clubs/gdr'; import * as gdr2 from './seasons/gdr'; add('gdr', gdr1, gdr2);
import * as eng1 from './clubs/eng'; import * as eng2 from './seasons/eng'; add('eng', eng1, eng2);
import * as sco1 from './clubs/sco'; import * as sco2 from './seasons/sco'; add('sco', sco1, sco2);
import * as ita1 from './clubs/ita'; import * as ita2 from './seasons/ita'; add('ita', ita1, ita2);
import * as esp1 from './clubs/esp'; import * as esp2 from './seasons/esp'; add('esp', esp1, esp2);
import * as por1 from './clubs/por'; import * as por2 from './seasons/por'; add('por', por1, por2);
import * as fra1 from './clubs/fra'; import * as fra2 from './seasons/fra'; add('fra', fra1, fra2);
import * as ned1 from './clubs/ned'; import * as ned2 from './seasons/ned'; add('ned', ned1, ned2);
import * as bel1 from './clubs/bel'; import * as bel2 from './seasons/bel'; add('bel', bel1, bel2);
import * as swe1 from './clubs/swe'; import * as swe2 from './seasons/swe'; add('swe', swe1, swe2);
import * as den1 from './clubs/den'; import * as den2 from './seasons/den'; add('den', den1, den2);
import * as nor1 from './clubs/nor'; import * as nor2 from './seasons/nor'; add('nor', nor1, nor2);
import * as irl1 from './clubs/irl'; import * as irl2 from './seasons/irl'; add('irl', irl1, irl2);
import * as nir1 from './clubs/nir'; import * as nir2 from './seasons/nir'; add('nir', nir1, nir2);
import * as fin1 from './clubs/fin'; import * as fin2 from './seasons/fin'; add('fin', fin1, fin2);
import * as isl1 from './clubs/isl'; import * as isl2 from './seasons/isl'; add('isl', isl1, isl2);
import * as wal1 from './clubs/wal'; import * as wal2 from './seasons/wal'; add('wal', wal1, wal2);
import * as lux1 from './clubs/lux'; import * as lux2 from './seasons/lux'; add('lux', lux1, lux2);
import * as aut1 from './clubs/aut'; import * as aut2 from './seasons/aut'; add('aut', aut1, aut2);
import * as sui1 from './clubs/sui'; import * as sui2 from './seasons/sui'; add('sui', sui1, sui2);
import * as tur1 from './clubs/tur'; import * as tur2 from './seasons/tur'; add('tur', tur1, tur2);
import * as gre1 from './clubs/gre'; import * as gre2 from './seasons/gre'; add('gre', gre1, gre2);
import * as cyp1 from './clubs/cyp'; import * as cyp2 from './seasons/cyp'; add('cyp', cyp1, cyp2);
import * as isr1 from './clubs/isr'; import * as isr2 from './seasons/isr'; add('isr', isr1, isr2);
import * as mlt1 from './clubs/mlt'; import * as mlt2 from './seasons/mlt'; add('mlt', mlt1, mlt2);
import * as alb1 from './clubs/alb'; import * as alb2 from './seasons/alb'; add('alb', alb1, alb2);
import * as urs1 from './clubs/urs'; import * as urs2 from './seasons/urs'; add('urs', urs1, urs2);
import * as pol1 from './clubs/pol'; import * as pol2 from './seasons/pol'; add('pol', pol1, pol2);
import * as hun1 from './clubs/hun'; import * as hun2 from './seasons/hun'; add('hun', hun1, hun2);
import * as tch1 from './clubs/tch'; import * as tch2 from './seasons/tch'; add('tch', tch1, tch2);
import * as yug1 from './clubs/yug'; import * as yug2 from './seasons/yug'; add('yug', yug1, yug2);
import * as rou1 from './clubs/rou'; import * as rou2 from './seasons/rou'; add('rou', rou1, rou2);
import * as bul1 from './clubs/bul'; import * as bul2 from './seasons/bul'; add('bul', bul1, bul2);
import * as rus1 from './clubs/rus'; import * as rus2 from './seasons/rus'; add('rus', rus1, rus2);
import * as ukr1 from './clubs/ukr'; import * as ukr2 from './seasons/ukr'; add('ukr', ukr1, ukr2);
import * as srb1 from './clubs/srb'; import * as srb2 from './seasons/srb'; add('srb', srb1, srb2);
import * as cro1 from './clubs/cro'; import * as cro2 from './seasons/cro'; add('cro', cro1, cro2);
import * as cze1 from './clubs/cze'; import * as cze2 from './seasons/cze'; add('cze', cze1, cze2);
import * as svk1 from './clubs/svk'; import * as svk2 from './seasons/svk'; add('svk', svk1, svk2);
// ------------------------------------------------------------------------------

/** Daten eines Landes eintragen (auch für Tests mit Beispieldaten aus tests/fixtures/). */
export function registerCountryData(cc: string, clubs: RealClub[], seasons: Record<number, SeasonRow>): void {
  BUILTIN[cc] = { clubs, seasons };
  cache.clear(); builtinNameCache.delete(cc); resetClubNames(); dataVersion++;
}

/** Eingebaute Daten (für den Datensatz-Schnappschuss/Editor). */
export function builtinWorldData(): Record<string, CountryWorld> { return BUILTIN; }

/** Datensatz-Überschreibung setzen (data/dataset/apply.ts); null = keine. */
export function setWorldOverride(o: Record<string, CountryWorld> | null | undefined): void {
  OVERRIDE = o ? JSON.parse(JSON.stringify(o)) : {};
  cache.clear(); dataVersion++;
}

/** Wirksame Daten eines Landes: Überschreibung > eingebaut > keine. */
export function countryWorld(cc: string): CountryWorld | null {
  const o = OVERRIDE[cc], b = BUILTIN[cc];
  if (!o && !b) return null;
  if (!o) return b;
  if (!b) return o;
  // Überschreibung ergänzt/ersetzt einzelne Vereine und Saisons.
  const byId = new Map(b.clubs.map((c) => [c.id, c]));
  for (const c of o.clubs ?? []) byId.set(c.id, c);
  return { clubs: [...byId.values()], seasons: { ...b.seasons, ...(o.seasons ?? {}) } };
}

/** Länder, für die Daten vorliegen. */
export function worldCountriesWithData(): string[] {
  return [...new Set([...Object.keys(BUILTIN), ...Object.keys(OVERRIDE)])].filter((cc) => countryWorld(cc));
}

/** Saisonzeile eines Landes (Startjahr) oder null. */
export function worldSeason(cc: string, year: number): SeasonRow | null {
  const w = countryWorld(cc);
  const row = w?.seasons[year] ?? (w?.seasons as Record<string, SeasonRow> | undefined)?.[String(year)];
  if (row && Array.isArray(row.t1) && row.t1.length >= 2) return row;
  // Nach der letzten echten Saison (2025/26): fortgeschrieben bis zum spätesten Startjahr (data/world/projection.ts).
  if (!w) return null;
  const key = `${cc}|${year}|${dataVersion}`;
  if (!projCache.has(key)) projCache.set(key, projectRow(w.seasons, year));
  return projCache.get(key) ?? null;
}
const projCache = new Map<string, SeasonRow | null>();

/** Verein eines Landes nach ID. */
export function realClub(cc: string, id: string): RealClub | undefined {
  let m = cache.get(cc);
  if (!m) { m = new Map((countryWorld(cc)?.clubs ?? []).map((c) => [c.id, c])); cache.set(cc, m); }
  return m.get(id);
}

/**
 * Name eines Vereins im Jahr (Umbenennungen `rename`). Mit Landeskürzel: Heimatname in Landessprache
 * (data/clubNames) – nur für Namen aus den eingebauten Daten; eigene Namen eines Datensatzes bleiben.
 */
export function realClubName(c: RealClub, year: number, cc?: string): string {
  let n = c.name;
  for (const [y, name] of c.rename ?? []) if (year >= y) n = name;
  if (cc && builtinNames(cc).has(n)) return clubName(cc, n, c.city);
  return n;
}

/** Deutsche Spielnamen der eingebauten Vereine eines Landes (Name + Umbenennungen). */
function builtinNames(cc: string): Set<string> {
  let s = builtinNameCache.get(cc);
  if (!s) {
    s = new Set();
    for (const c of BUILTIN[cc]?.clubs ?? []) { s.add(c.name); for (const [, n] of c.rename ?? []) s.add(n); }
    builtinNameCache.set(cc, s);
  }
  return s;
}

// Eingebaute Vereine als feste Quelle der Heimatnamen (zuerst angemeldet = Vorrang bei Doppelungen).
addClubNameSource((cc) => {
  const out: [string, string | undefined][] = [];
  for (const c of BUILTIN[cc]?.clubs ?? []) { out.push([c.name, c.city]); for (const [, n] of c.rename ?? []) out.push([n, c.city]); }
  return out;
}, 1);

/** Jahre mit Saisondaten eines Landes (aufsteigend). */
export function worldYears(cc: string): number[] {
  const w = countryWorld(cc);
  return w ? Object.keys(w.seasons).map(Number).filter((y) => worldSeason(cc, y)).sort((a, b) => a - b) : [];
}

export type { RealClub, SeasonRow } from './types';
