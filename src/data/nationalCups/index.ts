// =============================================================================
// NATIONAL CUPS – lookup (Wunsch Pascal 12/2026: „Landespokale sind individuell pro Land
// unterschiedlich“). Every country has its own national cup by era: name, field, two-legged
// rounds, replays, seeded clubs, fixed final venue – data in europe.ts / world.ts, league cups in
// leagueCups.ts. Dataset overrides (editor, `cup:<key>`; legacy `cup` = home country) change
// name, replays and the European place. Used by the background cups (game/worldCups.ts), the home
// cup (engine/cup.ts, game/cupReplay.ts) and all displays.
// =============================================================================
import { compPeriod, setHomeCupNameBase } from '../competitions/overrides';
import { LEAGUE_BY_KEY } from '../world/leagues';
import { EUROPE_CUPS } from './europe';
import { LEAGUE_CUPS } from './leagueCups';
import { LANG_CUP_NAMES, WORLD_CUPS } from './world';
import type { CupEra, CupFormat } from './types';

export type { CupEra, CupFormat, LeagueCupEra } from './types';

/** At most this many clubs play a cup in the game (later rounds of very large cups). */
export const CUP_FIELD_CAP = 64;

/** Country of the own national cup (see setHomeCupCountry below). */
let homeKey = 'Deutschland';

const ALL: Record<string, CupEra[]> = { ...WORLD_CUPS, ...EUROPE_CUPS };
const LANG: Record<string, string> = Object.fromEntries(LANG_CUP_NAMES.flatMap(([n, keys]) => keys.map((k) => [k, n])));

/** Region of a country without data of its own. */
const regionOf = (key: string): string | undefined => LEAGUE_BY_KEY[key]?.conf;

const BASE: Omit<CupFormat, 'key' | 'from' | 'to' | 'researched'> = {
  held: true, name: 'Landespokal', teams: 32, tiers: 2, amateurs: true, seeds: null, two: null, replay: null,
  repeat: false, venue: null, lowerHome: false, groups: false,
};

function resolve(key: string, eras: CupEra[] | undefined, year: number, researched: boolean): CupFormat {
  let cur: CupFormat = { ...BASE, key, from: 0, to: 9999, researched, name: LANG[key] ?? BASE.name };
  if (!eras?.length) {
    // South America: national cups are young (most countries had none before 2010).
    if (regionOf(key) === 'sa') cur.held = false;
    return cur;
  }
  const list = [...eras].sort((a, b) => a.from - b.from);
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.from > year && i > 0) break;
    const next = list[i + 1]?.from;
    const { note, ...rest } = e;
    const clean = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)) as Partial<CupFormat>;
    // Notes are not inherited: they describe exactly this era.
    cur = { ...cur, ...clean, from: e.from, to: next ? next - 1 : 9999, note };
  }
  return cur;
}

const memo = new Map<string, CupFormat>();
/** National cup of a country (key of data/world/countries.ts or LEAGUE_DEFS) in a season (start year). */
export function nationalCupBase(key: string, year: number): CupFormat {
  const k = `${key}|${year}`;
  let f = memo.get(k);
  if (!f) {
    f = resolve(key, ALL[key], year, !!ALL[key]);
    if (memo.size > 4000) memo.clear();
    memo.set(k, f);
  }
  return f;
}

/** With the dataset's changes (editor): name, held, replays. `home` = also the old id `cup` (home country). */
export function nationalCup(key: string, year: number, home = key === homeKey): CupFormat {
  const b = nationalCupBase(key, year);
  const p = compPeriod(`cup:${key}`, year) ?? (home ? compPeriod('cup', year) : null);
  if (!p) return b;
  const out: CupFormat = { ...b };
  if (p.name) out.name = p.name;
  if (p.held !== undefined) out.held = p.held;
  if (p.replayRounds !== undefined || p.replayFinal !== undefined) {
    const rr = p.replayRounds ?? (b.replay != null && b.replay <= 1);
    const rf = p.replayFinal ?? b.replay === 0;
    out.replay = rf ? 0 : rr ? 1 : null;
    if (!rr && !rf) out.repeat = false;
  }
  return out;
}

/** League cup of a country in a season (null = none). */
export function leagueCupBase(key: string, year: number): CupFormat | null {
  const eras = LEAGUE_CUPS[key];
  if (!eras) return null;
  const f = resolve(key, eras, year, true);
  if (!f.held || year < eras[0].from) return null;
  const name = compPeriod(`lcup:${key}`, year)?.name;
  return name ? { ...f, name } : f;
}

/** Countries with data of their own (editor list). */
export const NATIONAL_CUP_KEYS: string[] = Object.keys(ALL);
export const LEAGUE_CUP_KEYS: string[] = Object.keys(LEAGUE_CUPS);

// -----------------------------------------------------------------------------
// Round plan and texts
// -----------------------------------------------------------------------------
/** Is round `ri` of `total` rounds two-legged? */
export const isTwoLegged = (f: Pick<CupFormat, 'two'>, ri: number, total: number): boolean =>
  !!f.two && total - 1 - ri <= f.two[0] && total - 1 - ri >= f.two[1];
/** Replay after a draw in round `ri` of `total`? (never in two-legged rounds) */
export const hasReplay = (f: Pick<CupFormat, 'replay' | 'two'>, ri: number, total: number): boolean =>
  f.replay != null && total - 1 - ri >= f.replay && !isTwoLegged(f, ri, total);

/** Number of rounds of the real competition for its field (for round names of the later rounds). */
export const realRounds = (teams: number): number => Math.max(1, Math.ceil(Math.log2(Math.max(2, teams))));

/** Short German description, e.g. „128 Vereine · Wiederholungsspiel · Finale in Berlin“. */
export function cupFormatText(f: CupFormat): string {
  if (!f.held) return 'In dieser Zeit nicht ausgetragen';
  const parts: string[] = [`${f.teams >= 1000 ? 'über 1.000' : f.teams} Vereine`];
  if (f.groups) parts.push('Vorrunde in Gruppen');
  if (f.two) parts.push(f.two[0] >= 9 && f.two[1] === 0 ? 'alle Runden Hin/Rück' : f.two[0] >= 9 ? 'Hin/Rück außer Finale'
    : f.two[0] === 0 ? 'Finale Hin/Rück' : f.two[1] === 1 && f.two[0] === 1 ? 'Halbfinale Hin/Rück' : `ab ${ROUND_DE[f.two[0]] ?? 'früh'} Hin/Rück`);
  else parts.push('ein Spiel je Runde');
  if (f.replay != null) parts.push(f.repeat ? 'Wiederholung bis zur Entscheidung' : f.replay === 0 ? 'Wiederholungsspiel auch im Finale' : 'Wiederholungsspiel');
  if (f.seeds) parts.push(`Top ${f.seeds[0]} ab ${ROUND_DE[f.seeds[1]] ?? 'später'}`);
  parts.push(f.venue ? `Finale in ${f.venue}` : 'Finale neutral');
  return parts.join(' · ');
}
const ROUND_DE: Record<number, string> = { 0: 'Finale', 1: 'Halbfinale', 2: 'Viertelfinale', 3: 'Achtelfinale', 4: 'Runde der letzten 32', 5: 'Runde der letzten 64' };

// -----------------------------------------------------------------------------
// Heimatland (Landespokal des eigenen Landes: Name, Wiederholungsspiele)
// -----------------------------------------------------------------------------
/** Land des eigenen Landespokals (game/ddrHome.ts `applyHomeModules`; DDR-Start = 'DDR'). */
export function setHomeCupCountry(key: string | null): void { homeKey = key || 'Deutschland'; }
export const homeCupCountry = (): string => homeKey;
/** Landespokal des Heimatlandes in der Saison (mit den Änderungen des Datensatzes). */
export const homeCup = (year: number): CupFormat => nationalCup(homeKey, year, true);
setHomeCupNameBase((y) => nationalCupBase(homeKey, y).name);
