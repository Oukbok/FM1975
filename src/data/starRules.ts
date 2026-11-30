// =============================================================================
// STARSPIELER – feste Regeln (Wunsch Pascal, game/legendsGame.ts)
// -----------------------------------------------------------------------------
// • Länder der Starspieler (Kürzel der Liste, z. B. GER, BRA) → Land der
//   Hintergrund-Welt (Schlüssel wie 'England', game/worldPool.ts). Länder ohne
//   Ligen in der Welt (Südamerika, Afrika, Asien, Nordamerika) heißen „Übersee“:
//   Dort wächst ein Starspieler unsichtbar auf und wechselt im üblichen Alter nach
//   Europa (`overseasAge`, Ziele `OVERSEAS_LINKS`).
// • Ostblock: vor der politischen Öffnung kein Wechsel in den Westen
//   (`EAST_OPEN`, Saison-Startjahr). Sowjetunion 1988 (erste Freigaben ins Ausland),
//   Polen und Ungarn 1989 (Runder Tisch, Grenzöffnung), Tschechoslowakei, Rumänien,
//   Bulgarien 1990, Albanien 1991, DDR mit dem Mauerfall (9.11.1989 → Saison 1990).
//   Jugoslawien gehörte nicht zum Ostblock: Spieler durften ins Ausland (Bundesliga
//   der 1970er), hier frei. Vorher nur sehr selten durch Flucht (game/starFlight.ts).
// • Zufällige Starspieler je Jahrgang (nur noch Lücken der Liste + 2–3 Überraschungen): Länder nach Fußballstärke und Epoche
//   (`STAR_NATIONS`, grobe Einordnung nach Anteil an Weltklassespielern der Zeit),
//   Positionen ausgewogen (`STAR_POSITIONS`).
// Bewusst grob – es geht um Verhältnisse, nicht um genaue Zahlen.
// =============================================================================
import type { Position } from '../types';

/** Kürzel der Liste → Land der Hintergrund-Welt je Saison (null = Übersee, nicht simuliert). */
export function worldKeyOf(code: string, year: number): string | null {
  switch (code) {
    case 'GER': return 'Deutschland';
    case 'DDR': return year >= 1990 ? 'Deutschland' : 'DDR';
    case 'ENG': return 'England';
    case 'SCO': return 'Schottland';
    case 'WAL': return 'Wales';
    case 'NIR': return 'Nordirland';
    case 'IRL': return 'Irland';
    case 'NED': return 'Niederlande';
    case 'BEL': return 'Belgien';
    case 'FRA': return 'Frankreich';
    case 'ITA': return 'Italien';
    case 'ESP': return 'Spanien';
    case 'POR': return 'Portugal';
    case 'DEN': return 'Daenemark';
    case 'SWE': return 'Schweden';
    case 'NOR': return 'Norwegen';
    case 'FIN': return 'Finnland';
    case 'ISL': return 'Island';
    case 'AUT': return 'Oesterreich';
    case 'SUI': return 'Schweiz';
    case 'POL': return 'Polen';
    case 'HUN': return 'Ungarn';
    case 'ROU': return 'Rumaenien';
    case 'BUL': return 'Bulgarien';
    case 'ALB': return 'Albanien';
    case 'ISR': return 'Israel';
    case 'CYP': return 'Zypern';
    case 'GRE': return 'Griechenland';
    case 'TUR': return 'Tuerkei';
    case 'CZE': case 'TCH': return year <= 1992 ? 'Tschechoslowakei' : 'Tschechien';
    case 'SVK': return year <= 1992 ? 'Tschechoslowakei' : 'Slowakei';
    case 'RUS': case 'URS': return year <= 1991 ? 'Sowjetunion' : 'Russland';
    case 'UKR': return year <= 1991 ? 'Sowjetunion' : 'Ukraine';
    case 'YUG': case 'SRB': return year <= 1991 ? 'Jugoslawien' : 'Serbien';
    case 'CRO': return year <= 1991 ? 'Jugoslawien' : 'Kroatien';
    // Nachfolger ohne eigene Ligen in der Welt: bis zum Zerfall im alten Staat, danach Übersee-Weg.
    case 'BIH': case 'SVN': case 'MKD': case 'MNE': return year <= 1991 ? 'Jugoslawien' : null;
    case 'GEO': return year <= 1991 ? 'Sowjetunion' : null;
    default: return null;
  }
}

/** Saison (Startjahr), ab der Spieler eines Ostblock-Landes in den Westen wechseln dürfen. */
export const EAST_OPEN: Record<string, number> = {
  Sowjetunion: 1988, Polen: 1989, Ungarn: 1989, Tschechoslowakei: 1990, Rumaenien: 1990, Bulgarien: 1990, Albanien: 1991, DDR: 1990,
};

/**
 * Flucht aus dem Ostblock (game/starFlight.ts): Wahrscheinlichkeit je Saison für einen Fall aus der
 * DDR bzw. aus den übrigen geschlossenen Ländern; `ddrStar` = Gewicht eines noch unsichtbaren
 * DDR-Starspielers gegen 1 für einen Oberliga-Spieler ohne Namen (BRD-Start).
 * Recherche (docs/research/legends.md): Fußball stellte die meisten Republikflüchtlinge des DDR-
 * Leistungssports (Nachtweih/Pahl 1976, Eigendorf 1979, Götz/Schlegel 1983, Lippmann 1986 …) –
 * etwa ein bekannter Fall alle ein bis zwei Jahre; aus Polen, Ungarn und der ČSSR durften ältere
 * Spieler ab Ende der 1970er legal ins Ausland, Fluchten waren dort seltener.
 */
export const FLIGHT = { ddr: 0.5, east: 0.3, ddrStar: 0.12 };
/** Gewicht eines Landes bei der Flucht aus den übrigen Ostblockländern (legale Wechsel älterer Spieler = seltener). */
export const FLIGHT_WEIGHT: Record<string, number> = {
  Sowjetunion: 0.5, Polen: 0.5, Ungarn: 0.6, Tschechoslowakei: 0.8, Rumaenien: 1, Bulgarien: 0.8, Albanien: 0.3,
};

/** Wechsel zwischen den Ländern `a` und `b` in der Saison `year` gesperrt (Eiserner Vorhang)? */
export function eastClosed(a: string, b: string, year: number): boolean {
  if (a === b) return false;
  const oa = EAST_OPEN[a], ob = EAST_OPEN[b];
  // Innerhalb des Ostblocks (z. B. DDR ↔ Polen) gab es ebenfalls kaum Wechsel.
  return (oa != null && year < oa) || (ob != null && year < ob);
}

/** Bis zur Saison 1979/80 durften italienische Vereine keine Ausländer verpflichten (Öffnung 1980). */
export function closedForForeigners(country: string, year: number): boolean {
  return country === 'Italien' && year < 1980;
}

/**
 * Wechselalter eines Starspielers aus Übersee nach Europa (Saisonjahr): früher erst im
 * besten Alter, ab 2001 meist mit 18 (FIFA-Minderjährigenschutz). `r` 0…1, `m` Frühreife −1…1.
 */
export function overseasAge(year: number, r: number, m: number): number {
  const base = year < 1985 ? 22 : year < 1995 ? 20.5 : year < 2001 ? 19.5 : 18.6;
  const spread = year < 1985 ? 4 : year < 2001 ? 3 : 2;
  return Math.max(18, Math.round(base + (r - 0.5) * spread - m * 0.8));
}

/** Übersee → bevorzugte Ziel-Länder in Europa (Sprache, Kolonialgeschichte, übliche Wege). */
export const OVERSEAS_LINKS: Record<string, [string, number][]> = {
  BRA: [['Portugal', 3], ['Spanien', 3], ['Italien', 3], ['Frankreich', 1.5], ['Deutschland', 1.5], ['Niederlande', 1], ['England', 1]],
  ARG: [['Spanien', 4], ['Italien', 4], ['Frankreich', 1], ['Portugal', 1], ['England', 1], ['Deutschland', 0.5]],
  URU: [['Spanien', 3], ['Italien', 3], ['Portugal', 1], ['Frankreich', 1]],
  CHI: [['Spanien', 3], ['Italien', 2], ['Deutschland', 1], ['England', 1]],
  PER: [['Spanien', 2], ['Italien', 2], ['Deutschland', 1], ['Niederlande', 1]],
  COL: [['Spanien', 2], ['Italien', 2], ['Portugal', 2], ['England', 1], ['Deutschland', 1]],
  MEX: [['Spanien', 4], ['Niederlande', 1], ['Deutschland', 1], ['England', 1]],
  USA: [['England', 3], ['Deutschland', 2], ['Niederlande', 1], ['Italien', 1]],
  LBR: [['Frankreich', 4], ['Italien', 1], ['England', 1]],
  CIV: [['Frankreich', 4], ['Belgien', 2], ['England', 2], ['Deutschland', 0.5]],
  CMR: [['Frankreich', 4], ['Belgien', 1], ['Spanien', 1], ['Italien', 1]],
  GHA: [['Deutschland', 2], ['England', 2], ['Italien', 1], ['Frankreich', 1], ['Niederlande', 1]],
  NGA: [['England', 2], ['Niederlande', 2], ['Frankreich', 1], ['Belgien', 1], ['Deutschland', 1], ['Spanien', 1]],
  MAR: [['Frankreich', 4], ['Belgien', 2], ['Niederlande', 2], ['Spanien', 1]],
  EGY: [['England', 2], ['Schweiz', 1], ['Italien', 1], ['Portugal', 1]],
  JPN: [['Deutschland', 3], ['Niederlande', 1], ['England', 1], ['Italien', 1], ['Spanien', 1]],
  KOR: [['Deutschland', 3], ['England', 2], ['Niederlande', 1], ['Frankreich', 1]],
};
export const OVERSEAS_DEFAULT: [string, number][] = [['Spanien', 2], ['Italien', 2], ['England', 2], ['Frankreich', 2], ['Deutschland', 2], ['Portugal', 1], ['Niederlande', 1]];

/**
 * Länder zufälliger Starspieler: Gewicht je Stichjahr 1975 / 1990 / 2005 / 2020 (dazwischen
 * linear). Grob nach dem Anteil an Weltklassespielern der Zeit (Weltauswahlen, Ballon-d'Or-
 * Listen, Weltmeisterschaften): Italien/Deutschland/England/Niederlande in den 1970ern stark,
 * Frankreich ab Ende der 1980er, Spanien/Portugal/Belgien ab den 2000ern, Afrika ab 1990.
 */
export const STAR_NATIONS: [string, number, number, number, number][] = [
  ['GER', 10, 9, 8, 8], ['ENG', 8, 7, 8, 9], ['ITA', 9, 9, 7, 6], ['ESP', 5, 6, 9, 9], ['FRA', 5, 8, 10, 11], ['NED', 7, 6, 5, 5],
  ['POR', 2, 4, 5, 5], ['BEL', 2, 2, 4, 4], ['BRA', 9, 9, 9, 8], ['ARG', 6, 6, 6, 6], ['URU', 2, 2, 2, 2], ['COL', 0.5, 1, 1.5, 1.5],
  ['CHI', 0.5, 0.5, 1, 1], ['MEX', 0.5, 1, 1, 1], ['USA', 0, 0.5, 1, 1.5], ['SCO', 2, 1.5, 1, 1], ['IRL', 0.5, 0.7, 0.7, 0.5],
  ['DEN', 2, 2.5, 2, 2], ['SWE', 2, 2, 2, 1.5], ['NOR', 0.5, 1, 1, 1.5], ['POL', 3, 2, 2, 2], ['HUN', 2, 1, 0.5, 0.7],
  ['CZE', 2.5, 2, 2, 1], ['YUG', 4, 4, 0, 0], ['CRO', 0, 0, 2.5, 2.5], ['SRB', 0, 0, 2, 2], ['RUS', 4, 4, 2, 1.5], ['UKR', 0, 0, 1.5, 1],
  ['ROU', 1.5, 2, 1, 0.5], ['BUL', 1, 1.5, 0.5, 0.3], ['AUT', 1, 1, 1, 1.5], ['SUI', 0.5, 0.7, 1.5, 1.5], ['TUR', 0.5, 1, 2, 2],
  ['GRE', 0.5, 0.5, 1, 0.7], ['NGA', 0.5, 2, 2.5, 2.5], ['CMR', 0.5, 1.5, 1.5, 1.2], ['CIV', 0.3, 0.7, 2, 2], ['GHA', 0.5, 1, 2, 2],
  ['MAR', 0.3, 0.7, 1, 2], ['EGY', 0.3, 0.5, 0.7, 0.8], ['JPN', 0, 0.5, 1, 1.5], ['KOR', 0.2, 0.5, 1, 1.2], ['DDR', 2, 2, 0, 0],
];

/** Gewicht eines Landes im Jahrgang (Spawn-Jahr). Vor 1992 kein CRO/SRB/UKR, danach kein YUG; DDR bis 1990. */
export function starNationWeight(row: [string, number, number, number, number], year: number): number {
  const [code, a, b, c, d] = row;
  if (code === 'DDR' && year >= 1990) return 0;
  if (code === 'YUG' && year >= 1992) return 0;
  if ((code === 'CRO' || code === 'SRB' || code === 'UKR') && year < 1992) return 0;
  const pts: [number, number][] = [[1975, a], [1990, b], [2005, c], [2020, d]];
  if (year <= 1975) return a;
  if (year >= 2020) return d;
  for (let i = 0; i < 3; i++) {
    const [y0, v0] = pts[i], [y1, v1] = pts[i + 1];
    if (year <= y1) return v0 + (v1 - v0) * (year - y0) / (y1 - y0);
  }
  return d;
}

/** Positionen zufälliger Starspieler (ausgewogen über alle Mannschaftsteile). */
export const STAR_POSITIONS: [Position, number][] = [
  ['TW', 2], ['IV', 3.5], ['RV', 1.5], ['LV', 1.5], ['DM', 2], ['ZM', 2.5], ['OM', 2], ['RA', 1.5], ['LA', 1.5], ['HS', 0.5], ['MS', 3],
];

/**
 * Starspieler je Geburtsjahrgang (Wunsch Pascal 11/2026: ~10 bekannte Gesichter je Jahrgang).
 * Zusammen mit der Liste entstehen `STARS_TARGET` + `STAR_EXTRA` (13–14) je Geburtsjahrgang: Lücken
 * der Liste füllen zufällige auf, dazu unbekannte Überraschungen. Bei der eingebauten Liste
 * (meist 10–12 je Jahrgang) sind das wie bisher 2–3 Überraschungen; stehen mehr Stars eines
 * Jahrgangs in der Liste (eigene im Editor), entstehen entsprechend weniger (game/starGen.ts `genCount`).
 */
export const STARS_TARGET = 10;
export const STAR_EXTRA: [number, number] = [3, 4];
