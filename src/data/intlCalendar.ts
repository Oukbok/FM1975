// =============================================================================
// LÄNDERSPIELKALENDER je Epoche – feste Abstellfenster einer Saison (Startjahr y0).
// -----------------------------------------------------------------------------
// Eine Quelle für alle: game/national/nationalGame.ts (Fenster, Abstellung),
// engine/winterBreak.ts (Liga pausiert an Fenster-Wochenenden), engine/cup.ts und
// game/euroSetup.ts (Pokal/Europapokal meiden die Fenster), qualification.ts (Termine zählen).
//
// Epochen (Recherche 12/2026; FIFA-Rahmenkalender, Spielpläne des Fußballbunds):
//  A  bis 1995/96  kein Rahmenkalender: einzelne Länderspiele mittwochs (Sep, Okt, Nov, Mär,
//                  Apr), die Liga spielt samstags weiter; Abstellung Di–Mi.
//  B  1996/97–2013/14  Doppelspieltage Sa + Mi (ab 2010 Fr + Di), die Liga pausiert: Sep, Okt,
//                  Mär (ohne Turnier im Sommer), Nov im Jahr vor einem Turnier (Entscheidungs-
//                  spiele), Juni ohne Turnier. Dazu einzelne Freundschafts-Mittwoche im August
//                  (ab 1998), Februar und – ohne Entscheidungsspiele – November (FIFA strich
//                  August/Februar 2012 mit Wirkung ab 2014).
//  C  2014/15–2025/26  „Woche des Fußballs“: Montag bis Dienstag der Folgewoche, zwei Spiele
//                  (Sep, Okt, Nov, Mär, Juni ohne Turnier). Sonderfälle: 2020/21 Dreifach-Fenster
//                  im Okt/Nov/Mär (Corona), Sep 2021 dreifach; WM 2022 im Winter: Juni 2022 mit vier
//                  Spielen, September spät (19.–27.9.), kein Oktober/November.
//  D  ab 2026/27  FIFA-Kalender 2025–2030: ein Sep/Okt-Fenster über 16 Tage mit vier Spielen
//                  (Montag 18.–24.9. bis Dienstag zwei Wochen später; 2027: 20.9.–5.10.), Nov und
//                  Mär je zwei Spiele, Juni zwei Spiele ohne Turnier. WM im Winter (2034) wie 2022.
// Fenster, die in eine WM/EM fallen (14 Tage Vorbereitung eingerechnet), entfallen.
// Alle Daten ISO, UTC.
// =============================================================================
import { tournamentsOfYear } from './nationalTeams';

export interface IntlWindowDef {
  /** Erster Tag der Abstellung. */
  from: string;
  /** Letzter Tag der Abstellung (= letztes Spiel). */
  to: string;
  /** Spieltermine. */
  dates: string[];
  /** Liga, Pokal und Europapokal pausieren im ganzen Fenster (ab 1996/97 bei Doppelspieltagen). */
  pause: boolean;
  /** Reiner Freundschafts-Termin (August/Februar/November): keine Qualifikationsspiele. */
  friendly: boolean;
}

const DAY = 86_400_000;
const ms = (d: string) => Date.parse(d + 'T00:00:00Z');
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const addD = (d: string, n: number) => iso(ms(d) + n * DAY);
const ymd = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
/** Erster Tag mit Wochentag `wd` (0 = So) ab y-m-d. */
const onOrAfter = (y: number, m: number, d: number, wd: number) => {
  const s = ymd(y, m, d);
  return addD(s, (wd - new Date(ms(s)).getUTCDay() + 7) % 7);
};

/** Welches Turnier (WM/EM) liegt im Sommer bzw. Winter eines Jahres? */
function bigTournaments(year: number) {
  return tournamentsOfYear(year, () => '').filter((t) => t.kind === 'WM' || t.kind === 'EM');
}
const summerTournament = (year: number) => bigTournaments(year).some((t) => Number(t.start.slice(5, 7)) <= 7);
const winterWm = (year: number) => bigTournaments(year).some((t) => t.kind === 'WM' && Number(t.start.slice(5, 7)) >= 10);

const single = (date: string, friendly: boolean): IntlWindowDef => ({ from: addD(date, -1), to: date, dates: [date], pause: false, friendly });
/** Doppelspieltag ab dem ersten Spieltag `d` (Sa/Fr), zweites Spiel vier Tage später; Abstellung zwei Tage vorher. */
const double = (d: string): IntlWindowDef => ({ from: addD(d, -2), to: addD(d, 4), dates: [d, addD(d, 4)], pause: true, friendly: false });
/** Fenster ab Montag `mon` mit Spielen an den Tagesversätzen `offs`. */
const week = (mon: string, offs: number[]): IntlWindowDef => ({ from: mon, to: addD(mon, offs[offs.length - 1]), dates: offs.map((o) => addD(mon, o)), pause: true, friendly: false });

function eraB(y0: number): IntlWindowDef[] {
  const y1 = y0 + 1;
  const fri = y0 >= 2010; // ab 2010/11 Freitag + Dienstag statt Samstag + Mittwoch
  const first = (m: number, y: number, d: number) => onOrAfter(y, m, d, fri ? 5 : 6);
  const out: IntlWindowDef[] = [];
  const tourneyNext = summerTournament(y1);
  if (y0 >= 1998) out.push(single(onOrAfter(y0, 8, 9, 3), true));
  out.push(double(first(9, y0, fri ? 2 : 1)));
  out.push(double(first(10, y0, fri ? 7 : 6)));
  if (tourneyNext) out.push(double(first(11, y0, fri ? 11 : 12)));
  else out.push(single(onOrAfter(y0, 11, 14, 3), true));
  out.push(single(onOrAfter(y1, 2, tourneyNext ? 26 : 5, 3), true));
  if (!tourneyNext) out.push(double(first(3, y1, 22)));
  if (!tourneyNext) out.push(double(first(6, y1, 1)));
  return out;
}

function eraC(y0: number): IntlWindowDef[] {
  const y1 = y0 + 1;
  const two = [4, 7], three = [2, 5, 8];
  const out: IntlWindowDef[] = [];
  if (y0 === 2022) {
    out.push(week(onOrAfter(y0, 9, 19, 1), [3, 6]));
  } else {
    out.push(week(onOrAfter(y0, 8, 28, 1), y0 === 2021 ? three : two));
    out.push(week(onOrAfter(y0, 10, 2, 1), y0 === 2020 ? three : two));
    out.push(week(onOrAfter(y0, 11, 6, 1), y0 === 2020 ? three : two));
  }
  out.push(week(onOrAfter(y1, 3, 18, 1), y0 === 2020 ? [3, 6, 9] : two));
  if (!summerTournament(y1)) out.push(week(onOrAfter(y1, 5, 30, 1), winterWm(y1) ? [2, 5, 8, 11] : two));
  return out;
}

function eraD(y0: number): IntlWindowDef[] {
  const y1 = y0 + 1;
  const out: IntlWindowDef[] = [week(onOrAfter(y0, 9, 18, 1), [3, 6, 10, 14])];
  if (!winterWm(y0)) out.push(week(onOrAfter(y0, 11, 8, 1), [4, 7]));
  out.push(week(onOrAfter(y1, 3, 18, 1), [4, 7]));
  if (!summerTournament(y1)) out.push(week(onOrAfter(y1, 6, 1, 1), winterWm(y1) ? [2, 5, 8, 11] : [4, 7]));
  return out;
}

function eraA(y0: number): IntlWindowDef[] {
  const y1 = y0 + 1;
  return [
    single(onOrAfter(y0, 9, 5, 3), false), single(onOrAfter(y0, 10, 8, 3), false), single(onOrAfter(y0, 11, 8, 3), false),
    single(onOrAfter(y1, 3, 20, 3), false), single(onOrAfter(y1, 4, 15, 3), false),
  ];
}

const cache = new Map<number, IntlWindowDef[]>();
/** Länderspielfenster der Saison y0/y0+1 (August bis Juni), chronologisch. */
export function intlWindows(y0: number): IntlWindowDef[] {
  const hit = cache.get(y0);
  if (hit) return hit;
  const raw = y0 < 1996 ? eraA(y0) : y0 < 2014 ? eraB(y0) : y0 < 2026 ? eraC(y0) : eraD(y0);
  const big = [...bigTournaments(y0), ...bigTournaments(y0 + 1)];
  const out = raw.filter((w) => !big.some((t) => w.to >= addD(t.start, -14) && w.from <= t.end));
  cache.set(y0, out);
  return out;
}

/** Saison-Startjahr eines Datums (Saison Juli bis Juni). */
const seasonOf = (d: string) => Number(d.slice(0, 4)) - (Number(d.slice(5, 7)) < 7 ? 1 : 0);

/**
 * Darf ein Verein an diesem Tag kein Pflichtspiel haben? Pausen-Fenster: jeder Tag von der
 * Abstellung bis zum letzten Länderspiel (einzelne Mittwochs-Termine: Di + Mi).
 */
export function isIntlBreakDay(d: string): boolean {
  for (const w of intlWindows(seasonOf(d))) {
    if (d >= w.from && d <= w.to) return true;
  }
  return false;
}

/** Ältere Form für Zähler (Qualifikation, Weltrangliste): Monat, Jahr, erster Spieltag, Spiele. */
export function intlWindowPlan(y0: number): { month: number; year: number; from: number; games: number; friendly: boolean }[] {
  return intlWindows(y0).map((w) => ({ month: Number(w.dates[0].slice(5, 7)), year: Number(w.dates[0].slice(0, 4)), from: Number(w.dates[0].slice(8, 10)), games: w.dates.length, friendly: w.friendly }));
}
