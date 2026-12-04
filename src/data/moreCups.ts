// =============================================================================
// WEITERE LÄNDERTURNIERE (Wunsch Pascal 12/2026: „alle nationalen Wettbewerbe,
// inkl. nicht mehr existente“, Entscheidung: mit Jugendturnieren) – neutral benannt:
//   OL Olympisches Turnier (bis 1988 A-Nationalteams, ab 1992 U23, ab 1996 mit drei älteren)
//   MU Goldpokal der Weltmeister 1980/81 („Mundialito“, Uruguay) · GC Golfpokal ·
//   SE Südostasienmeisterschaft (ab 1996) · EA Ostasienmeisterschaft (ab 2003) ·
//   U20 Junioren-Weltmeisterschaft (ab 1977) · U17 U17-Weltmeisterschaft (ab 1985) ·
//   U21 U21-Europameisterschaft (ab 1978).
// Gastgeber, Termine, Teilnehmerzahl und Format je Ausgabe wie historisch (allgemein
// bekannte Turnierlisten). Vereinfacht: Teilnehmer ohne eigene Qualifikationsgruppen
// (Plätze je Kontinent `quota` bzw. feste Mitglieder `field`, die Besten nach Stärke),
// U21 1978–1998 ohne Hin- und Rückspiele (Spiele über den Zeitraum verteilt).
// Altersgrenze `age` = höchstes Alter im Turnierjahr (Jahr − Geburtsjahr), `over` = ältere
// Spieler im Aufgebot (Olympia ab 1996). Aufgebote, Stärke: game/national/youthPool.ts.
// =============================================================================
import type { Conf, CupFormat, TournamentDef, TournamentKind } from './nationalTeams';

const C = (kind: TournamentKind, year: number, hosts: string[], place: string, start: string, end: string, teams: number, more: Partial<TournamentDef> = {}): TournamentDef =>
  ({ kind, year, hosts, place, start, end, teams, ...more });
const G = (groups: number, adv: number, more: Partial<CupFormat> = {}): CupFormat => ({ groups, adv, ...more });

/** Altersgrenzen der Jugendturniere. */
export const AGE_LIMIT: Partial<Record<TournamentKind, number>> = { U17: 17, U20: 20, U21: 22 };
/** Turniere, die nicht mit der A-Nationalmannschaft gespielt werden (keine Weltrangliste, keine A-Länderspiele). */
export const isYouthKind = (k: TournamentKind) => k === 'U17' || k === 'U20' || k === 'U21' || k === 'OL';
/** Turniere aller Verbände (Gastgeber aus der ganzen Welt). */
export const WORLD_KINDS: TournamentKind[] = ['WM', 'OL', 'U20', 'U17'];
/** Turniere der Seite Wettbewerbe › Weitere Turniere. */
export const MORE_KINDS = new Set<TournamentKind>(['OL', 'MU', 'GC', 'SE', 'EA', 'U20', 'U17', 'U21']);

// ---- Plätze je Verband (inkl. Gastgeber) -----------------------------------------
const OL_OLD: Partial<Record<Conf, number>> = { UEFA: 5, CAF: 3, AFC: 3, CONMEBOL: 2, CONCACAF: 3 };
const OL_NEW: Partial<Record<Conf, number>> = { UEFA: 4, CAF: 4, AFC: 3, CONMEBOL: 2, CONCACAF: 2, OFC: 1 };
const U20_16: Partial<Record<Conf, number>> = { UEFA: 6, CONMEBOL: 3, CAF: 2, AFC: 2, CONCACAF: 2, OFC: 1 };
const U20_24: Partial<Record<Conf, number>> = { UEFA: 6, CONMEBOL: 4, CAF: 4, AFC: 4, CONCACAF: 4, OFC: 2 };
const U17_16: Partial<Record<Conf, number>> = { UEFA: 4, CONMEBOL: 3, CAF: 3, AFC: 3, CONCACAF: 2, OFC: 1 };
const U17_24: Partial<Record<Conf, number>> = { UEFA: 6, CONMEBOL: 4, CAF: 4, AFC: 4, CONCACAF: 4, OFC: 2 };
const U17_48: Partial<Record<Conf, number>> = { UEFA: 11, CONMEBOL: 7, CAF: 10, AFC: 9, CONCACAF: 8, OFC: 3 };

// ---- Feste Mitglieder ----------------------------------------------------------------
const GULF_OLD = ['KUW', 'KSA', 'BHR', 'QAT', 'UAE', 'OMA', 'IRQ'];
const GULF_MID = ['KUW', 'KSA', 'BHR', 'QAT', 'UAE', 'OMA'];
const GULF_NEW = [...GULF_OLD, 'YEM'];
const ASEAN = ['THA', 'VIE', 'IDN', 'MAS', 'SIN', 'MYA', 'PHI', 'LAO', 'CAM', 'BRU', 'TLS'];
const EAST = (fourth: string) => ['JPN', 'KOR', 'CHN', fourth];

const ol = (year: number, hosts: string[], place: string, start: string, end: string, teams = 16, more: Partial<TournamentDef> = {}) =>
  C('OL', year, hosts, place, start, end, teams, { quota: year <= 1988 ? OL_OLD : OL_NEW, ...(year >= 1992 ? { age: 23, over: year >= 1996 ? 3 : 0 } : {}), ...more });
const u20 = (year: number, hosts: string[], place: string, start: string, end: string, teams: number) =>
  C('U20', year, hosts, place, start, end, teams, { quota: teams > 16 ? U20_24 : U20_16, age: 20 });
const u17 = (year: number, hosts: string[], place: string, start: string, end: string, teams: number) =>
  C('U17', year, hosts, place, start, end, teams, { quota: teams > 24 ? U17_48 : teams > 16 ? U17_24 : U17_16, age: 17 });
const u21 = (year: number, hosts: string[], place: string, start: string, end: string, teams: number, more: Partial<TournamentDef> = {}) =>
  C('U21', year, hosts, place, start, end, teams, { age: 22, ...more });

export const MORE_CUPS: TournamentDef[] = [
  // ---- Olympisches Turnier -----------------------------------------------------
  ol(1976, ['CAN'], 'in Montreal', '1976-07-18', '1976-07-31', 13, { fmt: G(4, 2) }),
  ol(1980, ['URS'], 'in Moskau', '1980-07-20', '1980-08-02'),
  ol(1984, ['USA'], 'in Los Angeles', '1984-07-29', '1984-08-11'),
  ol(1988, ['KOR'], 'in Seoul', '1988-09-17', '1988-10-01'),
  ol(1992, ['ESP'], 'in Barcelona', '1992-07-24', '1992-08-08'),
  ol(1996, ['USA'], 'in Atlanta', '1996-07-20', '1996-08-03'),
  ol(2000, ['AUS'], 'in Sydney', '2000-09-13', '2000-09-30'),
  ol(2004, ['GRE'], 'in Athen', '2004-08-11', '2004-08-28'),
  ol(2008, ['CHN'], 'in Peking', '2008-08-07', '2008-08-23'),
  ol(2012, ['ENG'], 'in London', '2012-07-26', '2012-08-11'),
  ol(2016, ['BRA'], 'in Rio de Janeiro', '2016-08-04', '2016-08-20'),
  ol(2020, ['JPN'], 'in Tokio', '2021-07-22', '2021-08-07'),
  ol(2024, ['FRA'], 'in Paris', '2024-07-24', '2024-08-09'),
  ol(2028, ['USA'], 'in Los Angeles', '2028-07-13', '2028-07-29', 12, { fmt: G(3, 2, { best: 2 }) }),
  // ---- Goldpokal der Weltmeister („Mundialito“) ------------------------------------
  C('MU', 1980, ['URU'], 'in Montevideo', '1980-12-30', '1981-01-10', 6, { fmt: G(2, 1), field: ['URU', 'ARG', 'BRA', 'ITA', 'NED', 'GER'] }),
  // ---- Golfpokal ---------------------------------------------------------------
  C('GC', 1976, ['QAT'], 'in Katar', '1976-03-15', '1976-04-03', 7, { fmt: G(0, 0, { league: true }), field: GULF_OLD }),
  C('GC', 1979, ['IRQ'], 'im Irak', '1979-03-23', '1979-04-08', 7, { fmt: G(0, 0, { league: true }), field: GULF_OLD }),
  C('GC', 1982, ['UAE'], 'in den Vereinigten Arabischen Emiraten', '1982-03-19', '1982-04-04', 7, { fmt: G(0, 0, { league: true }), field: GULF_OLD }),
  C('GC', 1984, ['OMA'], 'in Oman', '1984-03-09', '1984-03-26', 7, { fmt: G(0, 0, { league: true }), field: GULF_OLD }),
  C('GC', 1986, ['BHR'], 'in Bahrain', '1986-03-23', '1986-04-09', 7, { fmt: G(0, 0, { league: true }), field: GULF_OLD }),
  C('GC', 1988, ['KSA'], 'in Saudi-Arabien', '1988-03-01', '1988-03-18', 7, { fmt: G(0, 0, { league: true }), field: GULF_OLD }),
  C('GC', 1990, ['KUW'], 'in Kuwait', '1990-02-26', '1990-03-13', 5, { fmt: G(0, 0, { league: true }), field: ['KUW', 'KSA', 'BHR', 'QAT', 'UAE'] }),
  C('GC', 1992, ['QAT'], 'in Katar', '1992-11-27', '1992-12-10', 6, { fmt: G(0, 0, { league: true }), field: GULF_MID }),
  C('GC', 1994, ['UAE'], 'in den Vereinigten Arabischen Emiraten', '1994-11-03', '1994-11-18', 6, { fmt: G(0, 0, { league: true }), field: GULF_MID }),
  C('GC', 1996, ['OMA'], 'in Oman', '1996-10-14', '1996-10-28', 6, { fmt: G(0, 0, { league: true }), field: GULF_MID }),
  C('GC', 1998, ['BHR'], 'in Bahrain', '1998-10-30', '1998-11-14', 6, { fmt: G(0, 0, { league: true }), field: GULF_MID }),
  C('GC', 2002, ['KSA'], 'in Saudi-Arabien', '2002-01-17', '2002-01-31', 6, { fmt: G(0, 0, { league: true }), field: GULF_MID }),
  C('GC', 2003, ['KUW'], 'in Kuwait', '2003-12-26', '2004-01-11', 7, { fmt: G(0, 0, { league: true }), field: [...GULF_MID, 'YEM'] }),
  C('GC', 2004, ['QAT'], 'in Katar', '2004-12-10', '2004-12-24', 8, { field: GULF_NEW }),
  C('GC', 2007, ['UAE'], 'in den Vereinigten Arabischen Emiraten', '2007-01-17', '2007-01-30', 8, { field: GULF_NEW }),
  C('GC', 2009, ['OMA'], 'in Oman', '2009-01-04', '2009-01-17', 8, { field: GULF_NEW }),
  C('GC', 2010, ['YEM'], 'im Jemen', '2010-11-22', '2010-12-05', 8, { field: GULF_NEW }),
  C('GC', 2013, ['BHR'], 'in Bahrain', '2013-01-05', '2013-01-18', 8, { field: GULF_NEW }),
  C('GC', 2014, ['KSA'], 'in Saudi-Arabien', '2014-11-13', '2014-11-26', 8, { field: GULF_NEW }),
  C('GC', 2017, ['KUW'], 'in Kuwait', '2017-12-22', '2018-01-05', 8, { field: GULF_NEW }),
  C('GC', 2019, ['QAT'], 'in Katar', '2019-11-26', '2019-12-08', 8, { field: GULF_NEW }),
  C('GC', 2023, ['IRQ'], 'im Irak', '2023-01-06', '2023-01-19', 8, { field: GULF_NEW }),
  C('GC', 2024, ['KUW'], 'in Kuwait', '2024-12-21', '2025-01-04', 8, { field: GULF_NEW }),
  // ---- Südostasienmeisterschaft --------------------------------------------------
  C('SE', 1996, ['SIN'], 'in Singapur', '1996-09-01', '1996-09-15', 10, { fmt: G(2, 2), field: ASEAN }),
  C('SE', 1998, ['VIE'], 'in Vietnam', '1998-08-26', '1998-09-05', 8, { field: ASEAN }),
  C('SE', 2000, ['THA'], 'in Thailand', '2000-11-05', '2000-11-18', 9, { fmt: G(2, 2), field: ASEAN }),
  C('SE', 2002, ['IDN', 'SIN'], 'in Indonesien und Singapur', '2002-12-15', '2002-12-29', 9, { fmt: G(2, 2), field: ASEAN }),
  C('SE', 2004, ['VIE', 'MAS'], 'in Vietnam und Malaysia', '2004-12-07', '2005-01-16', 8, { field: ASEAN }),
  C('SE', 2007, ['SIN', 'THA'], 'in Singapur und Thailand', '2007-01-12', '2007-02-04', 8, { field: ASEAN }),
  C('SE', 2008, ['IDN', 'THA'], 'in Indonesien und Thailand', '2008-12-05', '2008-12-28', 8, { field: ASEAN }),
  C('SE', 2010, ['IDN', 'VIE'], 'in Indonesien und Vietnam', '2010-12-01', '2010-12-29', 8, { field: ASEAN }),
  C('SE', 2012, ['MAS', 'THA'], 'in Malaysia und Thailand', '2012-11-24', '2012-12-22', 8, { field: ASEAN }),
  C('SE', 2014, ['SIN', 'VIE'], 'in Singapur und Vietnam', '2014-11-22', '2014-12-20', 8, { field: ASEAN }),
  C('SE', 2016, ['MYA', 'PHI'], 'in Myanmar und auf den Philippinen', '2016-11-19', '2016-12-17', 8, { field: ASEAN }),
  C('SE', 2018, [], 'in Südostasien', '2018-11-08', '2018-12-15', 10, { fmt: G(2, 2), field: ASEAN }),
  C('SE', 2020, ['SIN'], 'in Singapur', '2021-12-05', '2022-01-01', 10, { fmt: G(2, 2), field: ASEAN }),
  C('SE', 2022, [], 'in Südostasien', '2022-12-20', '2023-01-16', 10, { fmt: G(2, 2), field: ASEAN }),
  C('SE', 2024, [], 'in Südostasien', '2024-12-08', '2025-01-05', 10, { fmt: G(2, 2), field: ASEAN }),
  // ---- Ostasienmeisterschaft -----------------------------------------------------
  C('EA', 2003, ['JPN'], 'in Japan', '2003-12-04', '2003-12-10', 4, { field: EAST('HKG'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2005, ['KOR'], 'in Südkorea', '2005-07-31', '2005-08-07', 4, { field: EAST('PRK'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2008, ['CHN'], 'in China', '2008-02-17', '2008-02-23', 4, { field: EAST('PRK'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2010, ['JPN'], 'in Japan', '2010-02-06', '2010-02-14', 4, { field: EAST('HKG'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2013, ['KOR'], 'in Südkorea', '2013-07-20', '2013-07-28', 4, { field: EAST('AUS'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2015, ['CHN'], 'in China', '2015-08-02', '2015-08-09', 4, { field: EAST('PRK'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2017, ['JPN'], 'in Japan', '2017-12-09', '2017-12-16', 4, { field: EAST('PRK'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2019, ['KOR'], 'in Südkorea', '2019-12-11', '2019-12-18', 4, { field: EAST('HKG'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2022, ['JPN'], 'in Japan', '2022-07-19', '2022-07-27', 4, { field: EAST('HKG'), fmt: G(0, 0, { league: true }) }),
  C('EA', 2025, ['KOR'], 'in Südkorea', '2025-07-07', '2025-07-15', 4, { field: EAST('HKG'), fmt: G(0, 0, { league: true }) }),
  // ---- Junioren-Weltmeisterschaft (U20) ---------------------------------------------
  u20(1977, ['TUN'], 'in Tunesien', '1977-06-27', '1977-07-10', 16), u20(1979, ['JPN'], 'in Japan', '1979-08-25', '1979-09-07', 16),
  u20(1981, ['AUS'], 'in Australien', '1981-10-03', '1981-10-18', 16), u20(1983, ['MEX'], 'in Mexiko', '1983-06-02', '1983-06-19', 16),
  u20(1985, ['URS'], 'in der Sowjetunion', '1985-08-24', '1985-09-07', 16), u20(1987, ['CHI'], 'in Chile', '1987-10-10', '1987-10-25', 16),
  u20(1989, ['KSA'], 'in Saudi-Arabien', '1989-02-16', '1989-03-03', 16), u20(1991, ['POR'], 'in Portugal', '1991-06-14', '1991-06-30', 16),
  u20(1993, ['AUS'], 'in Australien', '1993-03-05', '1993-03-20', 16), u20(1995, ['QAT'], 'in Katar', '1995-04-13', '1995-04-28', 16),
  u20(1997, ['MAS'], 'in Malaysia', '1997-06-16', '1997-07-05', 24), u20(1999, ['NGA'], 'in Nigeria', '1999-04-03', '1999-04-24', 24),
  u20(2001, ['ARG'], 'in Argentinien', '2001-06-17', '2001-07-08', 24), u20(2003, ['UAE'], 'in den Vereinigten Arabischen Emiraten', '2003-11-27', '2003-12-19', 24),
  u20(2005, ['NED'], 'in den Niederlanden', '2005-06-10', '2005-07-02', 24), u20(2007, ['CAN'], 'in Kanada', '2007-06-30', '2007-07-22', 24),
  u20(2009, ['EGY'], 'in Ägypten', '2009-09-24', '2009-10-16', 24), u20(2011, ['COL'], 'in Kolumbien', '2011-07-29', '2011-08-20', 24),
  u20(2013, ['TUR'], 'in der Türkei', '2013-06-21', '2013-07-13', 24), u20(2015, ['NZL'], 'in Neuseeland', '2015-05-30', '2015-06-20', 24),
  u20(2017, ['KOR'], 'in Südkorea', '2017-05-20', '2017-06-11', 24), u20(2019, ['POL'], 'in Polen', '2019-05-23', '2019-06-15', 24),
  u20(2023, ['ARG'], 'in Argentinien', '2023-05-20', '2023-06-11', 24), u20(2025, ['CHI'], 'in Chile', '2025-09-27', '2025-10-19', 24),
  u20(2027, ['AZE', 'UZB'], 'in Aserbaidschan und Usbekistan', '2027-09-15', '2027-10-07', 24),
  // ---- U17-Weltmeisterschaft -------------------------------------------------------
  u17(1985, ['CHN'], 'in China', '1985-07-31', '1985-08-11', 16), u17(1987, ['CAN'], 'in Kanada', '1987-07-12', '1987-07-25', 16),
  u17(1989, ['SCO'], 'in Schottland', '1989-06-10', '1989-06-24', 16), u17(1991, ['ITA'], 'in Italien', '1991-08-16', '1991-08-31', 16),
  u17(1993, ['JPN'], 'in Japan', '1993-08-21', '1993-09-04', 16), u17(1995, ['ECU'], 'in Ecuador', '1995-08-03', '1995-08-20', 16),
  u17(1997, ['EGY'], 'in Ägypten', '1997-09-04', '1997-09-21', 16), u17(1999, ['NZL'], 'in Neuseeland', '1999-11-10', '1999-11-27', 16),
  u17(2001, ['TRI'], 'in Trinidad und Tobago', '2001-09-13', '2001-09-30', 16), u17(2003, ['FIN'], 'in Finnland', '2003-08-13', '2003-08-30', 16),
  u17(2005, ['PER'], 'in Peru', '2005-09-16', '2005-10-02', 16), u17(2007, ['KOR'], 'in Südkorea', '2007-08-18', '2007-09-09', 24),
  u17(2009, ['NGA'], 'in Nigeria', '2009-10-24', '2009-11-15', 24), u17(2011, ['MEX'], 'in Mexiko', '2011-06-18', '2011-07-10', 24),
  u17(2013, ['UAE'], 'in den Vereinigten Arabischen Emiraten', '2013-10-17', '2013-11-08', 24), u17(2015, ['CHI'], 'in Chile', '2015-10-17', '2015-11-08', 24),
  u17(2017, ['IND'], 'in Indien', '2017-10-06', '2017-10-28', 24), u17(2019, ['BRA'], 'in Brasilien', '2019-10-26', '2019-11-17', 24),
  u17(2023, ['IDN'], 'in Indonesien', '2023-11-10', '2023-12-02', 24), u17(2025, ['QAT'], 'in Katar', '2025-11-03', '2025-11-27', 48),
  // ---- U21-Europameisterschaft -----------------------------------------------------
  ...[1978, 1980, 1982, 1984, 1986, 1988, 1990, 1992].map((y) => u21(y, [], 'in Europa', `${y}-03-01`, `${y}-05-31`, 8, { spread: true })),
  u21(1994, ['FRA'], 'in Frankreich', '1994-04-15', '1994-04-20', 4), u21(1996, ['ESP'], 'in Spanien', '1996-05-28', '1996-05-31', 4),
  u21(1998, ['ROU'], 'in Rumänien', '1998-05-25', '1998-05-31', 8),
  u21(2000, ['SVK'], 'in der Slowakei', '2000-05-27', '2000-06-04', 8), u21(2002, ['SUI'], 'in der Schweiz', '2002-05-16', '2002-05-28', 8),
  u21(2004, ['GER'], 'in Deutschland', '2004-05-27', '2004-06-08', 8), u21(2006, ['POR'], 'in Portugal', '2006-05-23', '2006-06-04', 8),
  u21(2007, ['NED'], 'in den Niederlanden', '2007-06-10', '2007-06-23', 8), u21(2009, ['SWE'], 'in Schweden', '2009-06-15', '2009-06-29', 8),
  u21(2011, ['DEN'], 'in Dänemark', '2011-06-11', '2011-06-25', 8), u21(2013, ['ISR'], 'in Israel', '2013-06-05', '2013-06-18', 8),
  u21(2015, ['CZE'], 'in Tschechien', '2015-06-17', '2015-06-30', 8),
  u21(2017, ['POL'], 'in Polen', '2017-06-16', '2017-06-30', 12, { fmt: G(3, 1, { best: 1 }) }),
  u21(2019, ['ITA', 'SMR'], 'in Italien und San Marino', '2019-06-16', '2019-06-30', 12, { fmt: G(3, 1, { best: 1 }) }),
  u21(2021, ['HUN', 'SVN'], 'in Ungarn und Slowenien', '2021-05-31', '2021-06-06', 16), u21(2023, ['ROU', 'GEO'], 'in Rumänien und Georgien', '2023-06-21', '2023-07-08', 16),
  u21(2025, ['SVK'], 'in der Slowakei', '2025-06-11', '2025-06-28', 16),
];

/** Fortschreibung nach der letzten bekannten Ausgabe (null = kein Turnier in diesem Jahr). */
export function projectedMore(kind: TournamentKind, year: number, last: number, h: () => string[]): TournamentDef | null {
  if (year <= last) return null;
  switch (kind) {
    case 'OL': return year % 4 === 0 ? ol(year, h(), '', `${year}-07-20`, `${year}-08-05`, 12, { fmt: G(3, 2, { best: 2 }) }) : null;
    case 'U20': return year % 2 === 1 ? u20(year, h(), '', `${year}-06-01`, `${year}-06-22`, 24) : null;
    // U17: 2025–2029 jährlich in Katar, danach wieder alle zwei Jahre.
    case 'U17': return year <= 2029 ? u17(year, ['QAT'], 'in Katar', `${year}-11-03`, `${year}-11-27`, 48) : year % 2 === 1 ? u17(year, h(), '', `${year}-10-15`, `${year}-11-08`, 48) : null;
    case 'U21': return year % 2 === 1 ? u21(year, h(), '', `${year}-06-11`, `${year}-06-28`, 16) : null;
    case 'GC': return year % 2 === 0 ? C('GC', year, [GULF_NEW[(year / 2) % GULF_NEW.length]], '', `${year}-12-20`, `${year + 1}-01-03`, 8, { field: GULF_NEW }) : null;
    case 'SE': return year % 2 === 0 ? C('SE', year, [ASEAN[(year / 2) % 7]], '', `${year}-12-05`, `${year + 1}-01-04`, 10, { fmt: G(2, 2), field: ASEAN }) : null;
    case 'EA': return (year - 2025) % 3 === 0 ? C('EA', year, [['JPN', 'KOR', 'CHN'][year % 3]], '', `${year}-07-10`, `${year}-07-18`, 4, { field: EAST('HKG'), fmt: G(0, 0, { league: true }) }) : null;
    default: return null; // Mundialito einmalig
  }
}

/** Sieger (und, wo sicher bekannt, Finalist) vor dem Spielstart. */
export const MORE_HISTORY: [TournamentKind, number, string, string?][] = [
  // Olympia (A-Nationalteams bis 1988)
  ['OL', 1952, 'HUN', 'YUG'], ['OL', 1956, 'URS', 'YUG'], ['OL', 1960, 'YUG', 'DEN'], ['OL', 1964, 'HUN', 'TCH'], ['OL', 1968, 'HUN', 'BUL'],
  ['OL', 1972, 'POL', 'HUN'], ['OL', 1976, 'GDR', 'POL'], ['OL', 1980, 'TCH', 'GDR'], ['OL', 1984, 'FRA', 'BRA'], ['OL', 1988, 'URS', 'BRA'],
  ['OL', 1992, 'ESP', 'POL'], ['OL', 1996, 'NGA', 'ARG'], ['OL', 2000, 'CMR', 'ESP'], ['OL', 2004, 'ARG', 'PAR'], ['OL', 2008, 'ARG', 'NGA'],
  ['OL', 2012, 'MEX', 'BRA'], ['OL', 2016, 'BRA', 'GER'], ['OL', 2020, 'BRA', 'ESP'], ['OL', 2024, 'ESP', 'FRA'],
  ['MU', 1980, 'URU', 'BRA'],
  // Golfpokal
  ['GC', 1970, 'KUW'], ['GC', 1972, 'KUW'], ['GC', 1974, 'KUW'], ['GC', 1976, 'KUW'], ['GC', 1979, 'IRQ'], ['GC', 1982, 'KUW'], ['GC', 1984, 'IRQ'],
  ['GC', 1986, 'KUW'], ['GC', 1988, 'IRQ'], ['GC', 1990, 'KUW'], ['GC', 1992, 'QAT'], ['GC', 1994, 'KSA'], ['GC', 1996, 'KUW'], ['GC', 1998, 'KUW'],
  ['GC', 2002, 'KSA'], ['GC', 2003, 'KSA'], ['GC', 2004, 'QAT'], ['GC', 2007, 'UAE'], ['GC', 2009, 'OMA'], ['GC', 2010, 'KUW'], ['GC', 2013, 'UAE'],
  ['GC', 2014, 'QAT'], ['GC', 2017, 'OMA'], ['GC', 2019, 'BHR'], ['GC', 2023, 'IRQ'], ['GC', 2024, 'BHR'],
  // Südostasien
  ['SE', 1996, 'THA', 'MAS'], ['SE', 1998, 'SIN', 'VIE'], ['SE', 2000, 'THA', 'IDN'], ['SE', 2002, 'THA', 'IDN'], ['SE', 2004, 'SIN', 'IDN'],
  ['SE', 2007, 'SIN', 'THA'], ['SE', 2008, 'VIE', 'THA'], ['SE', 2010, 'MAS', 'IDN'], ['SE', 2012, 'SIN', 'THA'], ['SE', 2014, 'THA', 'MAS'],
  ['SE', 2016, 'THA', 'IDN'], ['SE', 2018, 'VIE', 'MAS'], ['SE', 2020, 'THA', 'IDN'], ['SE', 2022, 'THA', 'VIE'], ['SE', 2024, 'VIE', 'THA'],
  // Ostasien
  ['EA', 2003, 'KOR'], ['EA', 2005, 'CHN'], ['EA', 2008, 'KOR'], ['EA', 2010, 'CHN'], ['EA', 2013, 'JPN'], ['EA', 2015, 'KOR'], ['EA', 2017, 'KOR'],
  ['EA', 2019, 'KOR'], ['EA', 2022, 'JPN'], ['EA', 2025, 'JPN'],
  // Junioren-WM (U20)
  ['U20', 1977, 'URS', 'MEX'], ['U20', 1979, 'ARG', 'URS'], ['U20', 1981, 'GER', 'QAT'], ['U20', 1983, 'BRA', 'ARG'], ['U20', 1985, 'BRA', 'ESP'],
  ['U20', 1987, 'YUG', 'GER'], ['U20', 1989, 'POR', 'NGA'], ['U20', 1991, 'POR', 'BRA'], ['U20', 1993, 'BRA', 'GHA'], ['U20', 1995, 'ARG', 'BRA'],
  ['U20', 1997, 'ARG', 'URU'], ['U20', 1999, 'ESP', 'JPN'], ['U20', 2001, 'ARG', 'GHA'], ['U20', 2003, 'BRA', 'ESP'], ['U20', 2005, 'ARG', 'NGA'],
  ['U20', 2007, 'ARG', 'CZE'], ['U20', 2009, 'GHA', 'BRA'], ['U20', 2011, 'BRA', 'POR'], ['U20', 2013, 'FRA', 'URU'], ['U20', 2015, 'SRB', 'BRA'],
  ['U20', 2017, 'ENG', 'VEN'], ['U20', 2019, 'UKR', 'KOR'], ['U20', 2023, 'URU', 'ITA'], ['U20', 2025, 'MAR', 'ARG'],
  // U17-WM
  ['U17', 1985, 'NGA', 'GER'], ['U17', 1987, 'URS', 'NGA'], ['U17', 1989, 'KSA', 'SCO'], ['U17', 1991, 'GHA', 'ESP'], ['U17', 1993, 'NGA', 'GHA'],
  ['U17', 1995, 'GHA', 'BRA'], ['U17', 1997, 'BRA', 'GHA'], ['U17', 1999, 'BRA', 'AUS'], ['U17', 2001, 'FRA', 'NGA'], ['U17', 2003, 'BRA', 'ESP'],
  ['U17', 2005, 'MEX', 'BRA'], ['U17', 2007, 'NGA', 'ESP'], ['U17', 2009, 'SUI', 'NGA'], ['U17', 2011, 'MEX', 'URU'], ['U17', 2013, 'NGA', 'MEX'],
  ['U17', 2015, 'NGA', 'MLI'], ['U17', 2017, 'ENG', 'ESP'], ['U17', 2019, 'BRA', 'MEX'], ['U17', 2023, 'GER', 'FRA'], ['U17', 2025, 'POR', 'AUT'],
  // U21-EM
  ['U21', 1978, 'YUG', 'GDR'], ['U21', 1980, 'URS', 'GDR'], ['U21', 1982, 'ENG', 'GER'], ['U21', 1984, 'ENG', 'ESP'], ['U21', 1986, 'ESP', 'ITA'],
  ['U21', 1988, 'FRA', 'GRE'], ['U21', 1990, 'URS', 'YUG'], ['U21', 1992, 'ITA', 'SWE'], ['U21', 1994, 'ITA', 'POR'], ['U21', 1996, 'ITA', 'ESP'],
  ['U21', 1998, 'ESP', 'GRE'], ['U21', 2000, 'ITA', 'CZE'], ['U21', 2002, 'CZE', 'FRA'], ['U21', 2004, 'ITA', 'SRB'], ['U21', 2006, 'NED', 'UKR'],
  ['U21', 2007, 'NED', 'SRB'], ['U21', 2009, 'GER', 'ENG'], ['U21', 2011, 'ESP', 'SUI'], ['U21', 2013, 'ESP', 'ITA'], ['U21', 2015, 'SWE', 'POR'],
  ['U21', 2017, 'GER', 'ESP'], ['U21', 2019, 'ESP', 'GER'], ['U21', 2021, 'GER', 'POR'], ['U21', 2023, 'ENG', 'ESP'], ['U21', 2025, 'ENG', 'GER'],
];
