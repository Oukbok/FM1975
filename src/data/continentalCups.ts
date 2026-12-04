// =============================================================================
// KONTINENTALTURNIERE DER NATIONALTEAMS (Wunsch Pascal 12/2026: „Integriere alle
// Wettbewerbe für Nationalmannschaften der Welt“) – neutral benannt (rules.md):
//   SA Südamerikameisterschaft · AF Afrikameisterschaft · AS Asienmeisterschaft ·
//   NA Nord- und Mittelamerikameisterschaft · OC Ozeanienmeisterschaft ·
//   KM Turnier der Kontinentalmeister (1992–2017) · FI Duell der Kontinentalmeister
//   (Europa- gegen Südamerikameister: 1985, 1993, 2022) · NL/NN Endrunde der Nationenliga
//   (Europa ab 2018/19, Nord-/Mittelamerika ab 2019; Ligaphase: game/national/qualification.ts).
// Gastgeber, Termine, Teilnehmerzahl und Format je Ausgabe wie historisch (Quelle:
// Turnierlisten der Verbände, allgemein bekannt). Vereinfacht: Hin- und Rückspiele
// der frühen Südamerika-/Nord-/Mittelamerika-/Ozeanien-Ausgaben als Spiele über den
// Zeitraum verteilt (`spread`), Gäste aus anderen Verbänden nur bei der
// Südamerikameisterschaft (`invite`), Platzierungsspiele entfallen.
// Ausgaben nach der letzten bekannten werden fortgeschrieben (`cupsStartingIn`).
// Teilnehmer: Gastgeber + Qualifikation (game/national/tournament.ts `qualify`).
// =============================================================================
import type { Conf, CupFormat, TournamentDef, TournamentKind } from './nationalTeams';
import { MORE_CUPS, projectedMore } from './moreCups';

/** Verband, dessen Mitglieder ein Turnier spielen (KM/FI: Auswahl der Kontinentalmeister). */
export const KIND_CONF: Partial<Record<TournamentKind, Conf>> = { EM: 'UEFA', SA: 'CONMEBOL', AF: 'CAF', AS: 'AFC', NA: 'CONCACAF', OC: 'OFC', NL: 'UEFA', NN: 'CONCACAF', U21: 'UEFA', GC: 'AFC', SE: 'AFC', EA: 'AFC' };

/** Angezeigter Name (Gattungsbegriffe, neutral). */
export const KIND_NAME: Record<TournamentKind, string> = {
  WM: 'Weltmeisterschaft', EM: 'Europameisterschaft', SA: 'Südamerikameisterschaft', AF: 'Afrikameisterschaft',
  AS: 'Asienmeisterschaft', NA: 'Nord- und Mittelamerikameisterschaft', OC: 'Ozeanienmeisterschaft',
  KM: 'Turnier der Kontinentalmeister', FI: 'Duell der Kontinentalmeister',
  NL: 'Nationenliga', NN: 'Nationenliga Nord- und Mittelamerika',
  OL: 'Olympisches Fußballturnier', MU: 'Goldpokal der Weltmeister', GC: 'Golfpokal', SE: 'Südostasienmeisterschaft', EA: 'Ostasienmeisterschaft',
  U20: 'Junioren-Weltmeisterschaft', U17: 'U17-Weltmeisterschaft', U21: 'U21-Europameisterschaft',
};
/** Kurzform für Listen/Kalender. */
export const KIND_SHORT: Record<TournamentKind, string> = {
  WM: 'WM', EM: 'EM', SA: 'Südamerika', AF: 'Afrika', AS: 'Asien', NA: 'Nord-/Mittelamerika', OC: 'Ozeanien', KM: 'Kontinentalmeister', FI: 'Kontinentalduell',
  NL: 'Nationenliga', NN: 'Nationenliga N/M',
  OL: 'Olympia', MU: 'Goldpokal', GC: 'Golfpokal', SE: 'Südostasien', EA: 'Ostasien', U20: 'U20-WM', U17: 'U17-WM', U21: 'U21-EM',
};
/** Titel des Siegers (Ergebnis-Text, game/national/tournament.ts). */
export const CHAMP_LABEL: Record<TournamentKind, string> = {
  WM: 'Weltmeister', EM: 'Europameister', SA: 'Südamerikameister', AF: 'Afrikameister', AS: 'Asienmeister',
  NA: 'Nord- und Mittelamerikameister', OC: 'Ozeanienmeister', KM: 'Sieger', FI: 'Sieger',
  NL: 'Nationenliga-Sieger', NN: 'Nationenliga-Sieger',
  OL: 'Olympiasieger', MU: 'Sieger', GC: 'Golfpokalsieger', SE: 'Südostasienmeister', EA: 'Ostasienmeister',
  U20: 'Junioren-Weltmeister', U17: 'U17-Weltmeister', U21: 'U21-Europameister',
};
export const isChampionResult = (res: string | undefined) => !!res && Object.values(CHAMP_LABEL).includes(res);

const C = (kind: TournamentKind, year: number, hosts: string[], place: string, start: string, end: string, teams: number, more: { fmt?: CupFormat; invite?: string[] | number; spread?: boolean } = {}): TournamentDef =>
  ({ kind, year, hosts, place, start, end, teams, ...more });
const G = (groups: number, adv: number, more: Partial<CupFormat> = {}): CupFormat => ({ groups, adv, ...more });

const BASE_CUPS: TournamentDef[] = [
  // ---- Südamerikameisterschaft ------------------------------------------------
  C('SA', 1975, [], 'in Südamerika', '1975-07-17', '1975-10-28', 10, { fmt: G(3, 1, { bye: ['URU'] }), spread: true }),
  C('SA', 1979, [], 'in Südamerika', '1979-07-10', '1979-12-12', 10, { fmt: G(3, 1, { bye: ['PER'] }), spread: true }),
  C('SA', 1983, [], 'in Südamerika', '1983-08-10', '1983-11-04', 10, { fmt: G(3, 1, { bye: ['PAR'] }), spread: true }),
  C('SA', 1987, ['ARG'], 'in Argentinien', '1987-06-27', '1987-07-12', 10, { fmt: G(3, 1, { bye: ['URU'] }) }),
  C('SA', 1989, ['BRA'], 'in Brasilien', '1989-07-01', '1989-07-16', 10, { fmt: G(2, 2, { final: 'group' }) }),
  C('SA', 1991, ['CHI'], 'in Chile', '1991-07-06', '1991-07-21', 10, { fmt: G(2, 2, { final: 'group' }) }),
  C('SA', 1993, ['ECU'], 'in Ecuador', '1993-06-15', '1993-07-04', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'USA'] }),
  C('SA', 1995, ['URU'], 'in Uruguay', '1995-07-05', '1995-07-23', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'USA'] }),
  C('SA', 1997, ['BOL'], 'in Bolivien', '1997-06-11', '1997-06-29', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'CRC'] }),
  C('SA', 1999, ['PAR'], 'in Paraguay', '1999-06-29', '1999-07-18', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'JPN'] }),
  C('SA', 2001, ['COL'], 'in Kolumbien', '2001-07-11', '2001-07-29', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'CRC'] }),
  C('SA', 2004, ['PER'], 'in Peru', '2004-07-06', '2004-07-25', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'CRC'] }),
  C('SA', 2007, ['VEN'], 'in Venezuela', '2007-06-26', '2007-07-15', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'USA'] }),
  C('SA', 2011, ['ARG'], 'in Argentinien', '2011-07-01', '2011-07-24', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'CRC'] }),
  C('SA', 2015, ['CHI'], 'in Chile', '2015-06-11', '2015-07-04', 12, { fmt: G(3, 2, { best: 2 }), invite: ['MEX', 'JAM'] }),
  C('SA', 2016, ['USA'], 'in den USA', '2016-06-03', '2016-06-26', 16, { invite: ['USA', 'MEX', 'CRC', 'JAM', 'HAI', 'PAN'] }),
  C('SA', 2019, ['BRA'], 'in Brasilien', '2019-06-14', '2019-07-07', 12, { fmt: G(3, 2, { best: 2 }), invite: ['JPN', 'QAT'] }),
  C('SA', 2021, ['BRA'], 'in Brasilien', '2021-06-13', '2021-07-10', 10, { fmt: G(2, 4) }),
  C('SA', 2024, ['USA'], 'in den USA', '2024-06-20', '2024-07-14', 16, { invite: ['USA', 'MEX', 'CAN', 'JAM', 'PAN', 'CRC'] }),
  // ---- Afrikameisterschaft ----------------------------------------------------
  C('AF', 1976, ['ETH'], 'in Äthiopien', '1976-02-29', '1976-03-14', 8, { fmt: G(2, 2, { final: 'group' }) }),
  C('AF', 1978, ['GHA'], 'in Ghana', '1978-03-05', '1978-03-16', 8),
  C('AF', 1980, ['NGA'], 'in Nigeria', '1980-03-08', '1980-03-22', 8),
  C('AF', 1982, ['LBY'], 'in Libyen', '1982-03-05', '1982-03-19', 8),
  C('AF', 1984, ['CIV'], 'in der Elfenbeinküste', '1984-03-04', '1984-03-18', 8),
  C('AF', 1986, ['EGY'], 'in Ägypten', '1986-03-07', '1986-03-21', 8),
  C('AF', 1988, ['MAR'], 'in Marokko', '1988-03-13', '1988-03-27', 8),
  C('AF', 1990, ['ALG'], 'in Algerien', '1990-03-02', '1990-03-16', 8),
  C('AF', 1992, ['SEN'], 'im Senegal', '1992-01-12', '1992-01-26', 12, { fmt: G(4, 2) }),
  C('AF', 1994, ['TUN'], 'in Tunesien', '1994-03-26', '1994-04-10', 12, { fmt: G(4, 2) }),
  C('AF', 1996, ['RSA'], 'in Südafrika', '1996-01-13', '1996-02-03', 16),
  C('AF', 1998, ['BFA'], 'in Burkina Faso', '1998-02-07', '1998-02-28', 16),
  C('AF', 2000, ['GHA', 'NGA'], 'in Ghana und Nigeria', '2000-01-22', '2000-02-13', 16),
  C('AF', 2002, ['MLI'], 'in Mali', '2002-01-19', '2002-02-10', 16),
  C('AF', 2004, ['TUN'], 'in Tunesien', '2004-01-24', '2004-02-14', 16),
  C('AF', 2006, ['EGY'], 'in Ägypten', '2006-01-20', '2006-02-10', 16),
  C('AF', 2008, ['GHA'], 'in Ghana', '2008-01-20', '2008-02-10', 16),
  C('AF', 2010, ['ANG'], 'in Angola', '2010-01-10', '2010-01-31', 16),
  C('AF', 2012, ['GAB', 'EQG'], 'in Gabun und Äquatorialguinea', '2012-01-21', '2012-02-12', 16),
  C('AF', 2013, ['RSA'], 'in Südafrika', '2013-01-19', '2013-02-10', 16),
  C('AF', 2015, ['EQG'], 'in Äquatorialguinea', '2015-01-17', '2015-02-08', 16),
  C('AF', 2017, ['GAB'], 'in Gabun', '2017-01-14', '2017-02-05', 16),
  C('AF', 2019, ['EGY'], 'in Ägypten', '2019-06-21', '2019-07-19', 24),
  C('AF', 2021, ['CMR'], 'in Kamerun', '2022-01-09', '2022-02-06', 24),
  C('AF', 2023, ['CIV'], 'in der Elfenbeinküste', '2024-01-13', '2024-02-11', 24),
  C('AF', 2025, ['MAR'], 'in Marokko', '2025-12-21', '2026-01-18', 24),
  C('AF', 2027, ['KEN', 'UGA', 'TAN'], 'in Kenia, Uganda und Tansania', '2027-06-19', '2027-07-17', 24),
  // ---- Asienmeisterschaft -----------------------------------------------------
  C('AS', 1976, ['IRN'], 'im Iran', '1976-06-03', '1976-06-13', 6, { fmt: G(2, 2) }),
  C('AS', 1980, ['KUW'], 'in Kuwait', '1980-09-15', '1980-09-30', 10, { fmt: G(2, 2) }),
  C('AS', 1984, ['SIN'], 'in Singapur', '1984-12-01', '1984-12-16', 10, { fmt: G(2, 2) }),
  C('AS', 1988, ['QAT'], 'in Katar', '1988-12-02', '1988-12-18', 10, { fmt: G(2, 2) }),
  C('AS', 1992, ['JPN'], 'in Japan', '1992-10-29', '1992-11-08', 8),
  C('AS', 1996, ['UAE'], 'in den Vereinigten Arabischen Emiraten', '1996-12-04', '1996-12-21', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('AS', 2000, ['LIB'], 'im Libanon', '2000-10-12', '2000-10-29', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('AS', 2004, ['CHN'], 'in China', '2004-07-17', '2004-08-07', 16),
  C('AS', 2007, ['IDN', 'MAS', 'THA', 'VIE'], 'in Südostasien', '2007-07-07', '2007-07-29', 16),
  C('AS', 2011, ['QAT'], 'in Katar', '2011-01-07', '2011-01-29', 16),
  C('AS', 2015, ['AUS'], 'in Australien', '2015-01-09', '2015-01-31', 16),
  C('AS', 2019, ['UAE'], 'in den Vereinigten Arabischen Emiraten', '2019-01-05', '2019-02-01', 24),
  C('AS', 2023, ['QAT'], 'in Katar', '2024-01-12', '2024-02-10', 24),
  C('AS', 2027, ['KSA'], 'in Saudi-Arabien', '2027-01-07', '2027-02-05', 24),
  // ---- Nord- und Mittelamerikameisterschaft -----------------------------------
  C('NA', 1977, ['MEX'], 'in Mexiko', '1977-10-08', '1977-10-23', 6, { fmt: G(0, 0, { league: true }) }),
  C('NA', 1981, ['HON'], 'in Honduras', '1981-11-01', '1981-11-22', 6, { fmt: G(0, 0, { league: true }) }),
  C('NA', 1985, [], 'in Nord- und Mittelamerika', '1985-07-21', '1985-09-15', 9, { fmt: G(3, 1, { final: 'group' }), spread: true }),
  C('NA', 1989, [], 'in Nord- und Mittelamerika', '1989-03-19', '1989-11-19', 5, { fmt: G(0, 0, { league: true, double: true }), spread: true }),
  C('NA', 1991, ['USA'], 'in den USA', '1991-06-28', '1991-07-07', 8),
  C('NA', 1993, ['USA', 'MEX'], 'in den USA und Mexiko', '1993-07-10', '1993-07-25', 8),
  C('NA', 1996, ['USA'], 'in den USA', '1996-01-10', '1996-01-21', 9, { fmt: G(3, 1, { best: 1 }) }),
  C('NA', 1998, ['USA'], 'in den USA', '1998-02-01', '1998-02-15', 10, { fmt: G(3, 1, { best: 1 }) }),
  C('NA', 2000, ['USA'], 'in den USA', '2000-02-12', '2000-02-27', 12, { fmt: G(4, 2) }),
  C('NA', 2002, ['USA'], 'in den USA', '2002-01-18', '2002-02-02', 12, { fmt: G(4, 2) }),
  C('NA', 2003, ['USA', 'MEX'], 'in den USA und Mexiko', '2003-07-12', '2003-07-27', 12, { fmt: G(4, 2) }),
  C('NA', 2005, ['USA'], 'in den USA', '2005-07-07', '2005-07-24', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('NA', 2007, ['USA'], 'in den USA', '2007-06-06', '2007-06-24', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('NA', 2009, ['USA'], 'in den USA', '2009-07-03', '2009-07-26', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('NA', 2011, ['USA'], 'in den USA', '2011-06-05', '2011-06-25', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('NA', 2013, ['USA'], 'in den USA', '2013-07-07', '2013-07-28', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('NA', 2015, ['USA', 'CAN'], 'in den USA und Kanada', '2015-07-07', '2015-07-26', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('NA', 2017, ['USA'], 'in den USA', '2017-07-07', '2017-07-26', 12, { fmt: G(3, 2, { best: 2 }) }),
  C('NA', 2019, ['USA', 'CRC', 'JAM'], 'in den USA, Costa Rica und Jamaika', '2019-06-15', '2019-07-07', 16),
  C('NA', 2021, ['USA'], 'in den USA', '2021-07-10', '2021-08-01', 16),
  C('NA', 2023, ['USA', 'CAN'], 'in den USA und Kanada', '2023-06-24', '2023-07-16', 16),
  C('NA', 2025, ['USA', 'CAN'], 'in den USA und Kanada', '2025-06-14', '2025-07-06', 16),
  // ---- Ozeanienmeisterschaft --------------------------------------------------
  C('OC', 1980, ['NCL'], 'in Neukaledonien', '1980-02-24', '1980-03-08', 8, { fmt: G(2, 1) }),
  C('OC', 1996, [], 'in Ozeanien', '1996-10-05', '1996-11-11', 4, { spread: true }),
  C('OC', 1998, ['AUS'], 'in Australien', '1998-09-25', '1998-10-04', 6, { fmt: G(2, 2) }),
  C('OC', 2000, ['TAH'], 'auf Tahiti', '2000-06-19', '2000-06-28', 6, { fmt: G(2, 2) }),
  C('OC', 2002, ['NZL'], 'in Neuseeland', '2002-07-05', '2002-07-14', 8),
  C('OC', 2004, ['AUS'], 'in Australien', '2004-05-29', '2004-06-06', 6, { fmt: G(0, 0, { league: true }) }),
  C('OC', 2008, [], 'in Ozeanien', '2007-09-08', '2008-11-19', 4, { fmt: G(0, 0, { league: true, double: true }), spread: true }),
  C('OC', 2012, ['SOL'], 'auf den Salomonen', '2012-06-01', '2012-06-10', 8),
  C('OC', 2016, ['PNG'], 'in Papua-Neuguinea', '2016-05-28', '2016-06-11', 8),
  C('OC', 2024, ['VAN'], 'in Vanuatu', '2024-06-15', '2024-06-30', 8),
  // ---- Turnier der Kontinentalmeister -----------------------------------------
  C('KM', 1992, ['KSA'], 'in Saudi-Arabien', '1992-10-15', '1992-10-20', 4),
  C('KM', 1995, ['KSA'], 'in Saudi-Arabien', '1995-01-06', '1995-01-13', 6, { fmt: G(2, 1) }),
  C('KM', 1997, ['KSA'], 'in Saudi-Arabien', '1997-12-12', '1997-12-21', 8),
  C('KM', 1999, ['MEX'], 'in Mexiko', '1999-07-24', '1999-08-04', 8),
  C('KM', 2001, ['KOR', 'JPN'], 'in Südkorea und Japan', '2001-05-30', '2001-06-10', 8),
  C('KM', 2003, ['FRA'], 'in Frankreich', '2003-06-18', '2003-06-29', 8),
  C('KM', 2005, ['GER'], 'in Deutschland', '2005-06-15', '2005-06-29', 8),
  C('KM', 2009, ['RSA'], 'in Südafrika', '2009-06-14', '2009-06-28', 8),
  C('KM', 2013, ['BRA'], 'in Brasilien', '2013-06-15', '2013-06-30', 8),
  C('KM', 2017, ['RUS'], 'in Russland', '2017-06-17', '2017-07-02', 8),
  // ---- Duell der Kontinentalmeister (ein Spiel) ---------------------------------
  C('FI', 1985, ['FRA'], 'in Paris', '1985-08-21', '1985-08-21', 2),
  C('FI', 1993, ['ARG'], 'in Mar del Plata', '1993-02-24', '1993-02-24', 2),
  C('FI', 2022, [], 'in London', '2022-06-01', '2022-06-01', 2),
  // ---- Endrunden der Nationenliga (Jahr = Beginn der Ligaphase) ---------------
  C('NL', 2018, ['POR'], 'in Portugal', '2019-06-05', '2019-06-09', 4),
  C('NL', 2020, ['ITA'], 'in Italien', '2021-10-06', '2021-10-10', 4),
  C('NL', 2022, ['NED'], 'in den Niederlanden', '2023-06-14', '2023-06-18', 4),
  C('NL', 2024, ['GER'], 'in Deutschland', '2025-06-04', '2025-06-08', 4),
  C('NN', 2019, ['USA'], 'in den USA', '2021-06-03', '2021-06-06', 4),
  C('NN', 2022, ['USA'], 'in den USA', '2023-06-15', '2023-06-18', 4),
  C('NN', 2023, ['USA'], 'in den USA', '2024-03-21', '2024-03-24', 4),
  C('NN', 2024, ['USA'], 'in den USA', '2025-03-20', '2025-03-23', 4),
];

export const CUPS: TournamentDef[] = [...BASE_CUPS, ...MORE_CUPS];

/** Ligaphase der Nationenliga eines Jahrgangs (Herbst des Startjahres), sonst null. */
export function nationsLeagueYear(kind: 'NL' | 'NN', year: number): boolean {
  if (kind === 'NL') return year >= 2018 && year % 2 === 0;
  return year === 2019 || year === 2022 || year === 2023 || (year >= 2024 && year % 2 === 0);
}

/** Letzte hinterlegte Ausgabe je Art (danach fortgeschrieben). */
const LAST: Partial<Record<TournamentKind, number>> = {};
for (const c of CUPS) LAST[c.kind] = Math.max(LAST[c.kind] ?? 0, c.year);

/** Fortschreibung: Art → (Jahr → Ausgabe oder null). Gastgeber per `hostPick`. */
function projected(kind: TournamentKind, year: number, hostPick: (kind: TournamentKind, year: number) => string): TournamentDef | null {
  const last = LAST[kind] ?? 0;
  if (year <= last) return null;
  const h = () => [hostPick(kind, year)];
  switch (kind) {
    case 'SA': return (year - 2024) % 4 === 0 ? C('SA', year, h(), '', `${year}-06-12`, `${year}-07-09`, 16, { invite: 6 }) : null;
    case 'AF': return year % 2 === 1 ? C('AF', year, h(), '', `${year}-01-15`, `${year}-02-12`, 24) : null;
    case 'AS': return (year - 2027) % 4 === 0 ? C('AS', year, h(), '', `${year}-01-08`, `${year}-02-06`, 24) : null;
    case 'NA': return year % 2 === 1 ? C('NA', year, ['USA'], 'in den USA', `${year}-06-14`, `${year}-07-06`, 16) : null;
    case 'OC': return (year - 2024) % 4 === 0 ? C('OC', year, h(), '', `${year}-06-13`, `${year}-06-28`, 8) : null;
    // Nationenliga: Endrunde im Folgejahr (Europa Juni, Nord-/Mittelamerika März), Jahr = Ligaphase.
    case 'NL': return nationsLeagueYear('NL', year) ? C('NL', year, h(), '', `${year + 1}-06-09`, `${year + 1}-06-13`, 4) : null;
    case 'NN': return nationsLeagueYear('NN', year) ? C('NN', year, ['USA'], 'in den USA', `${year + 1}-03-18`, `${year + 1}-03-21`, 4) : null;
    case 'KM': case 'FI': case 'WM': case 'EM': return null; // KM endete 2017, FI ohne festen Rhythmus
    default: return projectedMore(kind, year, last, h);
  }
}

/** Kontinentalturniere, deren Anpfiff im Kalenderjahr liegt (bekannte + fortgeschriebene). */
export function cupsStartingIn(year: number, hostPick: (kind: TournamentKind, year: number) => string): TournamentDef[] {
  const out = CUPS.filter((c) => parseInt(c.start.slice(0, 4), 10) === year);
  for (const kind of ['SA', 'AF', 'AS', 'NA', 'OC', 'OL', 'GC', 'SE', 'EA', 'U20', 'U17', 'U21'] as TournamentKind[]) {
    const p = projected(kind, year, hostPick);
    if (p) out.push(p);
  }
  // Nationenliga: Endrunde beginnt im Jahr nach der Ligaphase.
  for (const kind of ['NL', 'NN'] as TournamentKind[]) {
    const p = projected(kind, year - 1, hostPick);
    if (p) out.push(p);
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

/** Ausgabe einer Art zu ihrem Jahr (Name „Afrikameisterschaft 2023“ – Anpfiff ggf. im Folgejahr). */
export function cupOf(kind: TournamentKind, year: number, hostPick: (kind: TournamentKind, year: number) => string): TournamentDef | null {
  return CUPS.find((c) => c.kind === kind && c.year === year) ?? projected(kind, year, hostPick);
}
