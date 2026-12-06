// =============================================================================
// MATCH TIMES – shared types and the compact notation of the built-in tables
// (Wunsch Pascal 6.12.2026: Anstoßzeiten und Spieltage aller Wettbewerbe je Epoche,
// im Editor je Wettbewerb und Periode bearbeitbar, das Spiel baut den Kalender danach).
// Keys and values are English (dataset files are English, only the UI is German).
// =============================================================================

export type DayCode = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun' | 'any';
export const DAY_CODES: DayCode[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
/** UTC weekday (0 = Sunday … 6 = Saturday) → code. */
export const dayCode = (wd: number): DayCode => DAY_CODES[wd] ?? 'any';
/** Code → UTC weekday; 'any' = -1. */
export const dayNum = (d: DayCode): number => (d === 'any' ? -1 : DAY_CODES.indexOf(d));
export const DAY_DE: Record<DayCode, string> = {
  mon: 'Montag', tue: 'Dienstag', wed: 'Mittwoch', thu: 'Donnerstag', fri: 'Freitag', sat: 'Samstag', sun: 'Sonntag', any: 'jeder Tag',
};
export const DAY_SHORT_DE: Record<DayCode, string> = { mon: 'Mo', tue: 'Di', wed: 'Mi', thu: 'Do', fri: 'Fr', sat: 'Sa', sun: 'So', any: 'tägl.' };

/** One kick-off slot: weekday, local time "HH:MM", relative weight (share of the matches). */
export interface Kickoff {
  day: DayCode;
  time: string;
  /** Relative weight (default 1), e.g. 5 of 9 matches on Saturday 15:30. */
  weight?: number;
}

/** Match days and kick-off times of a competition in one season. */
export interface MatchTimes {
  /** Regular slots: weekend round of a league, rounds of a cup, match days of a European cup. */
  kickoffs: Kickoff[];
  /** Leagues: midweek rounds and rescheduled games (englische Wochen, Nachholspiele). */
  midweek?: Kickoff[];
  /** Cups/European cups: the final. */
  final?: Kickoff;
  /**
   * Times are Central European Time (UEFA central kick-offs) – shown in the host
   * country's local time. Without the flag a slot is local time of the venue.
   */
  central?: boolean;
  /**
   * European cups before central kick-offs: every host plays at its own usual
   * midweek evening time (the home league's `midweek` slot); `kickoffs` then only give the days.
   */
  hostTime?: boolean;
}

/** A period of the built-in tables (season start years, inclusive). */
export interface TimesEra { from: number; to: number; t: MatchTimes }

const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/;
/** "9:5" → null, "9:05" → "09:05". */
export function cleanTime(s: unknown): string | null {
  if (typeof s !== 'string') return null;
  const m = TIME.exec(s.trim());
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

/**
 * Compact notation of the built-in tables: "fri 20:30, sat 15:30 x5, sun 17:30 x2".
 * `xN` = weight N (default 1).
 */
export function K(spec: string): Kickoff[] {
  return spec.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
    const [day, time, w] = s.split(/\s+/);
    const k: Kickoff = { day: day as DayCode, time: cleanTime(time) ?? '15:00' };
    if (w) k.weight = Number(w.replace(/^x/, ''));
    return k;
  });
}
export const K1 = (spec: string): Kickoff => K(spec)[0];

/** Era list helper: [from, to, times] rows. */
export const eras = (...rows: [number, number, MatchTimes][]): TimesEra[] => rows.map(([from, to, t]) => ({ from, to, t }));
export const eraAt = (list: TimesEra[], y: number): MatchTimes | null => list.find((e) => y >= e.from && y <= e.to)?.t ?? null;

/** Validate a list from a dataset (foreign files must never break the game). */
export function cleanKickoffs(x: unknown): Kickoff[] | undefined {
  if (!Array.isArray(x)) return undefined;
  const out: Kickoff[] = [];
  for (const r of x as Kickoff[]) {
    if (!r || typeof r !== 'object') continue;
    const day = String(r.day ?? '').toLowerCase() as DayCode;
    const time = cleanTime(r.time);
    if (!time || !(day === 'any' || DAY_CODES.includes(day))) continue;
    const k: Kickoff = { day, time };
    if (typeof r.weight === 'number' && Number.isFinite(r.weight) && r.weight > 0 && r.weight !== 1) k.weight = Math.min(100, r.weight);
    out.push(k);
  }
  return out.length ? out : undefined;
}
