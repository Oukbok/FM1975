// =============================================================================
// Presse: Erscheinungstage, Nummern, Zeitungskopf je Epoche.
// Die Zeitung erscheint einmal pro Woche, sonntagabends nach allen Spielen des
// Wochenendes (Wunsch Pascal). Die Sonntagsausgabe liegt vor, sobald der Sonntag
// gespielt ist – also ab Montag; Montagsspiele stehen in der Ausgabe danach.
// Blattnamen sind frei erfunden.
// =============================================================================
import { CalendarEngine } from '../../engine/calendar';
import type { PressMasthead } from './types';

const dow = (iso: string) => new Date(iso + 'T00:00:00Z').getUTCDay();
/** Erscheinungstag (Sonntag)? */
export const isIssueDay = (iso: string) => dow(iso) === 0;

/** Letzter regulärer Erscheinungstag strikt vor `iso`. */
export function prevIssueDay(iso: string): string {
  let d = CalendarEngine.addDays(iso, -1);
  for (let i = 0; i < 7 && !isIssueDay(d); i++) d = CalendarEngine.addDays(d, -1);
  return d;
}

/**
 * Ausgaben bis heute (neueste zuerst): die Sonntage strikt vor `today` (der heutige
 * Sonntag ist noch nicht gespielt), höchstens bis `since` und `max` Stück. Die
 * neueste Ausgabe ist immer dabei, auch wenn sie vor `since` liegt.
 */
export function issueDates(today: string, since: string, max = 12): string[] {
  const out: string[] = [];
  let d = today;
  while (out.length < max) {
    d = prevIssueDay(d);
    if (d < since && out.length) break;
    out.push(d);
  }
  return out;
}

/** Laufende Nummer im Kalenderjahr (jeder Sonntag zählt). */
export function issueNumber(iso: string): number {
  const jan1 = `${iso.slice(0, 4)}-01-01`;
  let n = 0;
  for (let d = jan1; d <= iso; d = CalendarEngine.addDays(d, 1)) if (isIssueDay(d)) n++;
  return Math.max(1, n);
}

/** Zeitungskopf je Epoche (fiktive Blätter). */
const MASTHEADS: { from: number; m: PressMasthead }[] = [
  { from: 0, m: { article: 'Der', name: 'Eckball', claim: 'Das Fußball-Fachblatt', founded: 1949 } },
  { from: 1986, m: { article: 'Der', name: 'Steilpass', claim: 'Die Fußball-Zeitung', founded: 1986 } },
  { from: 1998, m: { article: 'Die', name: 'Torlinie', claim: 'Fußball. Jeden Sonntagabend.', founded: 1998 } },
  { from: 2012, m: { article: 'Der', name: 'Abpfiff', claim: 'Fußball · Print & Digital', founded: 2012 } },
];

export function mastheadFor(year: number): PressMasthead {
  let m = MASTHEADS[0].m;
  for (const x of MASTHEADS) if (year >= x.from) m = x.m;
  return m;
}

export const WEEKDAY_FULL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const weekdayOf = (iso: string) => WEEKDAY_FULL[dow(iso)];
