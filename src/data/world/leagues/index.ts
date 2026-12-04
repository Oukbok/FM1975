// =============================================================================
// ERSTE LIGEN ALLER LÄNDER – Register und Zugriff (Typen in types.ts, Vereine in fill.ts,
// Ablauf in game/overseasLeagues.ts). Neue Länder: Rahmendaten in einer Regionsdatei
// eintragen und hier in `LEAGUE_DEFS` aufnehmen.
// =============================================================================
import { CT_BY_CC, ctClubActive, ctStrength, type CtClub, type CtCountry } from '../continents';
import { CONTINENTAL_LEAGUES } from './continental';
import { EUROPE_LEAGUES } from './europe';
import { AMERICAS_LEAGUES } from './americas';
import { AFRICA_LEAGUES } from './africa';
import { ASIA_LEAGUES } from './asia';
import { OCEANIA_LEAGUES } from './oceania';
import { registerLeagueOrigins } from './origins';
import { anchorAt, fillerClubs, levelCurve } from './fill';
import type { Anchor4, LeagueDef } from './types';

export * from './types';
export { anchorAt, townSlug } from './fill';

export const LEAGUE_DEFS: LeagueDef[] = [...CONTINENTAL_LEAGUES, ...EUROPE_LEAGUES, ...AMERICAS_LEAGUES, ...AFRICA_LEAGUES, ...ASIA_LEAGUES, ...OCEANIA_LEAGUES];
registerLeagueOrigins(LEAGUE_DEFS); // eigene Herkünfte `n_<cc>` (Namen + Nationalität der Spieler)
export const LEAGUE_BY_CC: Record<string, LeagueDef> = Object.fromEntries(LEAGUE_DEFS.map((d) => [d.cc, d]));
export const LEAGUE_BY_KEY: Record<string, LeagueDef> = Object.fromEntries(LEAGUE_DEFS.map((d) => [d.key, d]));
/** Herkunft der Spielernamen je Länderschlüssel (engine/euroLight.ts `COUNTRY_ORIGIN`). */
export const LEAGUE_ORIGIN_BY_KEY: Record<string, string> = Object.fromEntries(LEAGUE_DEFS.map((d) => [d.key, d.origin]));

const clubCache = new Map<string, CtClub[]>();
/** Alle Vereine eines Landes: Kontinentalvereine zuerst, dann die Städtevereine (fest, zwischengespeichert). */
export function leagueClubsOf(def: LeagueDef): CtClub[] {
  let out = clubCache.get(def.cc);
  if (!out) {
    const ct: CtCountry | undefined = CT_BY_CC[def.cc];
    out = [...(ct?.clubs ?? []), ...fillerClubs(def, ct)];
    clubCache.set(def.cc, out);
  }
  return out;
}

const inSpan = (spans: [number, number][] | undefined, y: number) => !spans || spans.some(([a, b]) => y >= a && y <= b);

/** Spielbetrieb der Liga im Jahr (Saison-Startjahr). */
export const leagueDefActive = (def: LeagueDef, year: number): boolean =>
  inSpan(def.league ?? CT_BY_CC[def.cc]?.league, year) && year >= def.size[0][0];

/** Sollgröße der 1. Liga im Jahr (gerade). */
export function leagueSizeAt(def: LeagueDef, year: number): number {
  let v = def.size[0][1];
  for (const [y, s] of def.size) if (year >= y) v = s;
  return v - (v % 2);
}

/** Aktive Vereine des Landes im Jahr mit Stärke > 0. */
export const activeLeagueClubs = (def: LeagueDef, year: number): CtClub[] =>
  leagueClubsOf(def).filter((cl) => ctClubActive(cl, year) && ctStrength(cl, year) > 0);

/**
 * Rohwert des Ligaansehens (Skala data/leagueReputation.ts, beste Liga der Zeit = 100): `rep` oder
 * aus dem Landesniveau (Stärke 78 ≈ 77, 60 ≈ 34 wie Japan 1990). null = kein Land hier.
 */
export function leagueDefRepRaw(key: string, year: number): number | null {
  const def = LEAGUE_BY_KEY[key];
  if (!def) return null;
  if (def.rep) return anchorAt(def.rep, year);
  const lv = anchorAt(levelCurve(def, CT_BY_CC[def.cc]) as Anchor4, year);
  return Math.max(5, Math.min(80, 2.4 * (lv - 50) + 10));
}

/**
 * Übersee-Ligen der Liste `OVERSEAS` (game/overseasLeagues.ts) mit Saison im Kalenderjahr: Brasilien, USA, Japan
 * (1985–1992 Herbst bis Frühjahr), China, Argentinien bis 1984 und wieder ab 2021 (Metropolitano/Nacional bzw. Liga 2021–).
 */
const OVERSEAS_CAL: Record<string, [number, boolean][]> = {
  Brasilien: [[1975, true]], USA: [[1975, true]], Japan: [[1975, true], [1985, false], [1993, true]], China: [[1975, true]],
  Argentinien: [[1975, true], [1985, false], [2021, true]],
};

/** Spielt das Land (Länderschlüssel) in der Saison mit Startjahr `year` im Kalenderjahr? */
export function calendarLeague(key: string, year: number): boolean {
  const steps = LEAGUE_BY_KEY[key]?.cal ?? OVERSEAS_CAL[key];
  if (!steps) return false;
  let v = false;
  for (const [y, on] of steps) if (year >= y) v = on;
  return v;
}
