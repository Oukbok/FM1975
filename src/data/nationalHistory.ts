// =============================================================================
// WM/EM vor dem Spielstart – echte Endspiele (Wunsch Pascal 12/2026: Wettbewerbe ›
// Weltmeisterschaft / Europameisterschaft zeigen auch die Turniere vor deinem Start).
// Nur Länder, Gastgeber und Endspiel, keine Personen. Kürzel wie data/nationalTeams.ts
// (BR Deutschland = GER). Quelle: Endspiel-Listen der Turniere (allgemein bekannt).
// Turniere ab dem Startjahr spielt das Spiel selbst (game/national/tournamentArchive.ts);
// diese Liste füllt nur Ausgaben, die im Spielstand fehlen.
// WM 1950 hatte kein Endspiel: das entscheidende Spiel der Finalrunde steht als „Finale“.
// WM 2026: Ergebnis hier nicht hinterlegt (Start 2027 zeigt das Turnier ohne Sieger).
// =============================================================================
import type { TournamentKind } from './nationalTeams';

export interface HistoricTournament {
  kind: TournamentKind; year: number; hosts: string[]; place: string; teams: number;
  winner?: string; runnerUp?: string;
  /** Endspiel aus Sicht des Siegers, z. B. „3:1 n. V.“ */
  score?: string;
}

const W = (year: number, hosts: string[], place: string, teams: number, winner?: string, runnerUp?: string, score?: string): HistoricTournament =>
  ({ kind: 'WM', year, hosts, place, teams, winner, runnerUp, score });
const E = (year: number, hosts: string[], place: string, teams: number, winner: string, runnerUp: string, score: string): HistoricTournament =>
  ({ kind: 'EM', year, hosts, place, teams, winner, runnerUp, score });

export const HISTORIC_TOURNAMENTS: HistoricTournament[] = [
  W(1930, ['URU'], 'in Uruguay', 13, 'URU', 'ARG', '4:2'),
  W(1934, ['ITA'], 'in Italien', 16, 'ITA', 'TCH', '2:1 n. V.'),
  W(1938, ['FRA'], 'in Frankreich', 15, 'ITA', 'HUN', '4:2'),
  W(1950, ['BRA'], 'in Brasilien', 13, 'URU', 'BRA', '2:1 (Finalrunde)'),
  W(1954, ['SUI'], 'in der Schweiz', 16, 'GER', 'HUN', '3:2'),
  W(1958, ['SWE'], 'in Schweden', 16, 'BRA', 'SWE', '5:2'),
  W(1962, ['CHI'], 'in Chile', 16, 'BRA', 'TCH', '3:1'),
  W(1966, ['ENG'], 'in England', 16, 'ENG', 'GER', '4:2 n. V.'),
  W(1970, ['MEX'], 'in Mexiko', 16, 'BRA', 'ITA', '4:1'),
  W(1974, ['GER'], 'in der Bundesrepublik', 16, 'GER', 'NED', '2:1'),
  W(1978, ['ARG'], 'in Argentinien', 16, 'ARG', 'NED', '3:1 n. V.'),
  W(1982, ['ESP'], 'in Spanien', 24, 'ITA', 'GER', '3:1'),
  W(1986, ['MEX'], 'in Mexiko', 24, 'ARG', 'GER', '3:2'),
  W(1990, ['ITA'], 'in Italien', 24, 'GER', 'ARG', '1:0'),
  W(1994, ['USA'], 'in den USA', 24, 'BRA', 'ITA', '0:0 i. E.'),
  W(1998, ['FRA'], 'in Frankreich', 32, 'FRA', 'BRA', '3:0'),
  W(2002, ['KOR', 'JPN'], 'in Südkorea und Japan', 32, 'BRA', 'GER', '2:0'),
  W(2006, ['GER'], 'in Deutschland', 32, 'ITA', 'FRA', '1:1 i. E.'),
  W(2010, ['RSA'], 'in Südafrika', 32, 'ESP', 'NED', '1:0 n. V.'),
  W(2014, ['BRA'], 'in Brasilien', 32, 'GER', 'ARG', '1:0 n. V.'),
  W(2018, ['RUS'], 'in Russland', 32, 'FRA', 'CRO', '4:2'),
  W(2022, ['QAT'], 'in Katar', 32, 'ARG', 'FRA', '3:3 i. E.'),
  W(2026, ['USA', 'CAN', 'MEX'], 'in Nordamerika', 48),
  E(1960, ['FRA'], 'in Frankreich', 4, 'URS', 'YUG', '2:1 n. V.'),
  E(1964, ['ESP'], 'in Spanien', 4, 'ESP', 'URS', '2:1'),
  E(1968, ['ITA'], 'in Italien', 4, 'ITA', 'YUG', '2:0 (Wiederholung)'),
  E(1972, ['BEL'], 'in Belgien', 4, 'GER', 'URS', '3:0'),
  E(1976, ['YUG'], 'in Jugoslawien', 4, 'TCH', 'GER', '2:2 i. E.'),
  E(1980, ['ITA'], 'in Italien', 8, 'GER', 'BEL', '2:1'),
  E(1984, ['FRA'], 'in Frankreich', 8, 'FRA', 'ESP', '2:0'),
  E(1988, ['GER'], 'in der Bundesrepublik', 8, 'NED', 'URS', '2:0'),
  E(1992, ['SWE'], 'in Schweden', 8, 'DEN', 'GER', '2:0'),
  E(1996, ['ENG'], 'in England', 16, 'GER', 'CZE', '2:1 n. V.'),
  E(2000, ['BEL', 'NED'], 'in Belgien und den Niederlanden', 16, 'FRA', 'ITA', '2:1 n. V.'),
  E(2004, ['POR'], 'in Portugal', 16, 'GRE', 'POR', '1:0'),
  E(2008, ['AUT', 'SUI'], 'in Österreich und der Schweiz', 16, 'ESP', 'GER', '1:0'),
  E(2012, ['POL', 'UKR'], 'in Polen und der Ukraine', 16, 'ESP', 'ITA', '4:0'),
  E(2016, ['FRA'], 'in Frankreich', 24, 'POR', 'FRA', '1:0 n. V.'),
  E(2021, [], 'in elf Ländern Europas', 24, 'ITA', 'ENG', '1:1 i. E.'),
  E(2024, ['GER'], 'in Deutschland', 24, 'ESP', 'ENG', '2:1'),
];
