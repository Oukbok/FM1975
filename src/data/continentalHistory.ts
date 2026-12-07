// =============================================================================
// KONTINENTALTURNIERE VOR DEM SPIELSTART – Sieger und Finalisten (Wunsch Pascal
// 12/2026, Seite Wettbewerbe › Kontinentalturniere). Nur Länder, keine Personen.
// Kürzel wie data/nationalTeams.ts. Quelle: Siegerlisten der Turniere (allgemein
// bekannt). Gastgeber/Teilnehmerzahl ab 1975 aus data/continentalCups.ts.
// Ab dem Startjahr spielt das Spiel die Turniere selbst; diese Liste füllt nur
// Ausgaben vor dem Start und dient dem Turnier der Kontinentalmeister als
// „letzter Titelträger“, solange im Spielstand noch keiner ermittelt ist.
// Afrikameisterschaft 2025: Sieger nach dem Urteil des Verbandes (März 2026).
// =============================================================================
import type { HistoricTournament } from './nationalHistory';
import { CUPS } from './continentalCups';
import { MORE_HISTORY } from './moreCups';
import type { TournamentKind } from './nationalTeams';

const ROWS: [TournamentKind, number, string, string, string?][] = [
  // Südamerikameisterschaft (ohne die zweite Ausgabe 1959)
  ...([[1916, 'URU', 'ARG'], [1917, 'URU', 'ARG'], [1919, 'BRA', 'URU'], [1920, 'URU', 'ARG'], [1921, 'ARG', 'BRA'], [1922, 'BRA', 'PAR'],
    [1923, 'URU', 'ARG'], [1924, 'URU', 'ARG'], [1925, 'ARG', 'BRA'], [1926, 'URU', 'ARG'], [1927, 'ARG', 'URU'], [1929, 'ARG', 'PAR'],
    [1935, 'URU', 'ARG'], [1937, 'ARG', 'BRA'], [1939, 'PER', 'URU'], [1941, 'ARG', 'URU'], [1942, 'URU', 'ARG'], [1945, 'ARG', 'BRA'],
    [1946, 'ARG', 'BRA'], [1947, 'ARG', 'PAR'], [1949, 'BRA', 'PAR'], [1953, 'PAR', 'BRA'], [1955, 'ARG', 'CHI'], [1956, 'URU', 'CHI'],
    [1957, 'ARG', 'BRA'], [1959, 'ARG', 'BRA'], [1963, 'BOL', 'PAR'], [1967, 'URU', 'ARG'],
    [1975, 'PER', 'COL'], [1979, 'PAR', 'CHI'], [1983, 'URU', 'BRA'], [1987, 'URU', 'CHI'], [1989, 'BRA', 'URU'], [1991, 'ARG', 'BRA'],
    [1993, 'ARG', 'MEX'], [1995, 'URU', 'BRA'], [1997, 'BRA', 'BOL'], [1999, 'BRA', 'URU'], [2001, 'COL', 'MEX'], [2004, 'BRA', 'ARG'],
    [2007, 'BRA', 'ARG'], [2011, 'URU', 'PAR'], [2015, 'CHI', 'ARG'], [2016, 'CHI', 'ARG'], [2019, 'BRA', 'PER'], [2021, 'ARG', 'BRA'],
    [2024, 'ARG', 'COL']] as [number, string, string][]).map(([y, w, r]) => ['SA', y, w, r] as [TournamentKind, number, string, string]),
  // Afrikameisterschaft
  ...([[1957, 'EGY', 'ETH'], [1959, 'EGY', 'SUD'], [1962, 'ETH', 'EGY'], [1963, 'GHA', 'SUD'], [1965, 'GHA', 'TUN'], [1968, 'COD', 'GHA'],
    [1970, 'SUD', 'GHA'], [1972, 'CGO', 'MLI'], [1974, 'COD', 'ZAM'], [1976, 'MAR', 'GUI'], [1978, 'GHA', 'UGA'], [1980, 'NGA', 'ALG'],
    [1982, 'GHA', 'LBY'], [1984, 'CMR', 'NGA'], [1986, 'EGY', 'CMR'], [1988, 'CMR', 'NGA'], [1990, 'ALG', 'NGA'], [1992, 'CIV', 'GHA'],
    [1994, 'NGA', 'ZAM'], [1996, 'RSA', 'TUN'], [1998, 'EGY', 'RSA'], [2000, 'CMR', 'NGA'], [2002, 'CMR', 'SEN'], [2004, 'TUN', 'MAR'],
    [2006, 'EGY', 'CIV'], [2008, 'EGY', 'CMR'], [2010, 'EGY', 'GHA'], [2012, 'ZAM', 'CIV'], [2013, 'NGA', 'BFA'], [2015, 'CIV', 'GHA'],
    [2017, 'CMR', 'EGY'], [2019, 'ALG', 'SEN'], [2021, 'SEN', 'EGY'], [2023, 'CIV', 'NGA'], [2025, 'MAR', 'SEN']] as [number, string, string][])
    .map(([y, w, r]) => ['AF', y, w, r] as [TournamentKind, number, string, string]),
  // Asienmeisterschaft
  ...([[1956, 'KOR', 'ISR'], [1960, 'KOR', 'ISR'], [1964, 'ISR', 'IND'], [1968, 'IRN', 'MYA'], [1972, 'IRN', 'KOR'], [1976, 'IRN', 'KUW'],
    [1980, 'KUW', 'KOR'], [1984, 'KSA', 'CHN'], [1988, 'KSA', 'KOR'], [1992, 'JPN', 'KSA'], [1996, 'KSA', 'UAE'], [2000, 'JPN', 'KSA'],
    [2004, 'JPN', 'CHN'], [2007, 'IRQ', 'KSA'], [2011, 'JPN', 'AUS'], [2015, 'AUS', 'KOR'], [2019, 'QAT', 'JPN'], [2023, 'QAT', 'JOR']] as [number, string, string][])
    .map(([y, w, r]) => ['AS', y, w, r] as [TournamentKind, number, string, string]),
  // Nord- und Mittelamerikameisterschaft
  ...([[1963, 'CRC', ''], [1965, 'MEX', ''], [1967, 'GUA', ''], [1969, 'CRC', ''], [1971, 'MEX', ''], [1973, 'HAI', ''], [1977, 'MEX', 'HAI'],
    [1981, 'HON', 'MEX'], [1985, 'CAN', 'HON'], [1989, 'CRC', 'USA'], [1991, 'USA', 'HON'], [1993, 'MEX', 'USA'], [1996, 'MEX', 'BRA'],
    [1998, 'MEX', 'USA'], [2000, 'CAN', 'COL'], [2002, 'USA', 'CRC'], [2003, 'MEX', 'BRA'], [2005, 'USA', 'PAN'], [2007, 'USA', 'MEX'],
    [2009, 'MEX', 'USA'], [2011, 'MEX', 'USA'], [2013, 'USA', 'PAN'], [2015, 'MEX', 'JAM'], [2017, 'USA', 'JAM'], [2019, 'MEX', 'USA'],
    [2021, 'USA', 'MEX'], [2023, 'MEX', 'PAN'], [2025, 'MEX', 'USA']] as [number, string, string][])
    .map(([y, w, r]) => ['NA', y, w, r] as [TournamentKind, number, string, string]),
  // Ozeanienmeisterschaft
  ...([[1973, 'NZL', 'TAH'], [1980, 'AUS', 'TAH'], [1996, 'AUS', 'TAH'], [1998, 'NZL', 'AUS'], [2000, 'AUS', 'NZL'], [2002, 'NZL', 'AUS'],
    [2004, 'AUS', 'SOL'], [2008, 'NZL', 'NCL'], [2012, 'TAH', 'NCL'], [2016, 'NZL', 'PNG'], [2024, 'NZL', 'VAN']] as [number, string, string][])
    .map(([y, w, r]) => ['OC', y, w, r] as [TournamentKind, number, string, string]),
  // Turnier der Kontinentalmeister
  ...([[1992, 'ARG', 'KSA', '3:1'], [1995, 'DEN', 'ARG', '2:0'], [1997, 'BRA', 'AUS', '6:0'], [1999, 'MEX', 'BRA', '4:3'], [2001, 'FRA', 'JPN', '1:0'],
    [2003, 'FRA', 'CMR', '1:0 n. V.'], [2005, 'BRA', 'ARG', '4:1'], [2009, 'BRA', 'USA', '3:2'], [2013, 'BRA', 'ESP', '3:0'], [2017, 'GER', 'CHI', '1:0']] as [number, string, string, string][])
    .map(([y, w, r, s]) => ['KM', y, w, r, s] as [TournamentKind, number, string, string, string]),
  // Duell der Kontinentalmeister
  ['FI', 1985, 'FRA', 'URU', '2:0'], ['FI', 1993, 'ARG', 'DEN', '1:1 i. E.'], ['FI', 2022, 'ARG', 'ITA', '3:0'],
  // Olympia, Goldpokal, Golfpokal, Südost-/Ostasien, Jugend (data/moreCups.ts)
  ...MORE_HISTORY.map(([k, y, w, r]) => [k, y, w, r ?? ''] as [TournamentKind, number, string, string]),
];

export const HISTORIC_CUPS: HistoricTournament[] = ROWS.map(([kind, year, winner, runnerUp, score]) => {
  const def = CUPS.find((c) => c.kind === kind && c.year === year);
  return { kind, year, hosts: def?.hosts ?? [], place: def?.place ?? '', teams: def?.teams ?? 0, winner, runnerUp: runnerUp || undefined, score };
});
