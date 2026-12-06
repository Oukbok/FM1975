// =============================================================================
// MATCH TIMES – lookup (Wunsch Pascal 6.12.2026: „Anstoßzeiten aller Wettbewerbe im
// Editor eintragen“ + „Tage, an denen gespielt wird, editieren“)
// -----------------------------------------------------------------------------
// One source for match days and kick-off times of every competition and season:
// built-in tables (leagues.ts, competitions.ts) overridden per period by the dataset
// (field `competitions`, keys `kickoffs` / `midweek` / `final` / `central`, see
// data/competitions/overrides.ts). Used by
//  - engine/fixtureRules.ts `spreadWeekend` (league round over Fri/Sat/Sun/Mon),
//  - engine/cup.ts + game/cupReplay.ts (days of the cup rounds and the final),
//  - game/euroSetup.ts (match days of the European cups),
//  - game/fixtureWatch.ts (midweek days for rescheduled games),
//  - game/prematch.ts (kick-off time shown before the match).
// =============================================================================
import { compPeriod } from '../competitions/overrides';
import { WORLD_COUNTRIES } from '../world/countries';
import { CUP_FINAL_DEFAULT, CUP_TIMES, EURO_TIMES, HALLE_TIMES, IC_TIMES, NAT_DEFAULT, NAT_TIMES, SUPER_DEFAULT, SUPER_TIMES, UEFA_SUPER_TIMES, YOUTH_TIMES } from './competitions';
import { CET_OFFSET, leagueTimesBase, setEuropeanCcs } from './leagues';
import { dayCode, dayNum, eraAt, type Kickoff, type MatchTimes } from './types';

export * from './types';
export { CET_OFFSET } from './leagues';

setEuropeanCcs(WORLD_COUNTRIES.map((c) => c.cc));
const CC_OF_KEY: Record<string, string> = Object.fromEntries(WORLD_COUNTRIES.map((c) => [c.key, c.cc]));
const KEY_OF_CC: Record<string, string> = Object.fromEntries(WORLD_COUNTRIES.map((c) => [c.cc, c.key]));
/** Country key (data/nationalCups: `cup:<key>`) → country code; unknown keys stay as they are (regional fallback). */
const ccOfKey = (key: string) => CC_OF_KEY[key] ?? key.toLowerCase();
/** Id of the national cup of a country (`cup:<key>`); `cup` alone = home country. */
export const cupCompId = (cc?: string): string => `cup:${KEY_OF_CC[cc ?? homeCc] ?? 'Deutschland'}`;

let homeCc = 'ger';
/** Home country of the running game (cup without country = its national cup). */
export function setMatchTimesHome(cc: string | null | undefined): void { homeCc = cc || 'ger'; }
export const matchTimesHome = (): string => homeCc;

const EMPTY: MatchTimes = { kickoffs: [] };

/** Built-in times of a competition (`compId` as in data/competitions/registry.ts) in a season. */
export function matchTimesBase(compId: string, y: number, cc?: string): MatchTimes {
  if (compId === 'ec' || compId === 'cwc' || compId === 'uefa') return eraAt(EURO_TIMES[compId], y) ?? EURO_TIMES[compId][0].t;
  if (compId === 'uefasuper') return eraAt(UEFA_SUPER_TIMES, y) ?? UEFA_SUPER_TIMES[0].t;
  if (compId === 'cup' || compId.startsWith('cup:')) {
    const c = compId === 'cup' ? cc ?? homeCc : ccOfKey(compId.slice(4));
    const own = CUP_TIMES[c] ? eraAt(CUP_TIMES[c], y) : null;
    if (own) return own;
    // Without own table: midweek evening of the country's league, final on Saturday.
    return { kickoffs: leagueTimesBase(c, 1, y).midweek ?? [{ day: 'wed', time: '19:30' }], final: CUP_FINAL_DEFAULT };
  }
  if (compId.startsWith('lcup:')) {
    // Pokal der Liga: Runden unter der Woche wie die Liga des Landes, Endspiel sonntags.
    return { kickoffs: leagueTimesBase(ccOfKey(compId.slice(5)), 1, y).midweek ?? [{ day: 'wed', time: '19:30' }], final: { day: 'sun', time: '16:00' } };
  }
  if (compId.startsWith('super:')) { const l = SUPER_TIMES[compId.slice(6)]; return (l && eraAt(l, y)) ?? SUPER_DEFAULT; }
  if (compId.startsWith('league:')) { const [, c, t] = compId.split(':'); return leagueTimesBase(c, Number(t) || 1, y); }
  if (compId === 'halle') return eraAt(HALLE_TIMES, y) ?? HALLE_TIMES[0].t;
  if (compId.startsWith('youth:')) { const l = YOUTH_TIMES[compId.slice(6)]; return (l && eraAt(l, y)) ?? EMPTY; }
  if (compId.startsWith('nat:')) { const l = NAT_TIMES[compId.slice(4)]; return (l && eraAt(l, y)) ?? NAT_DEFAULT; }
  const ic = IC_TIMES[compId];
  if (ic) return eraAt(ic, y) ?? ic[0].t;
  return EMPTY;
}

/** Times of a competition in a season with the changes of the active dataset. */
export function matchTimesAt(compId: string, y: number, cc?: string): MatchTimes {
  const id = compId === 'cup' ? cupCompId(cc) : compId; // Landespokal je Land im Datensatz (`cup:<Land>`)
  const base = matchTimesBase(id, y);
  const p = compPeriod(id, y);
  if (!p || (!p.kickoffs && !p.midweek && !p.final && p.central === undefined)) return base;
  const out: MatchTimes = { ...base };
  if (p.kickoffs) { out.kickoffs = p.kickoffs; delete out.hostTime; }
  if (p.midweek) out.midweek = p.midweek;
  if (p.final) out.final = p.final;
  if (p.central !== undefined) out.central = p.central;
  return out;
}

/** League times of a country and tier (tier 1/2 editable, deeper tiers built-in). */
export function leagueTimes(cc: string, tier: number, y: number): MatchTimes {
  return tier <= 2 ? matchTimesAt(`league:${cc || 'ger'}:${tier}`, y) : leagueTimesBase(cc || 'ger', tier, y);
}

const weightOf = (k: Kickoff) => k.weight ?? 1;

/** Weekdays (0 = Sunday … 6 = Saturday) of a slot list, most used first; 'any' is left out. */
export function daysOf(list: Kickoff[] | undefined): number[] {
  const sum = new Map<number, number>();
  for (const k of list ?? []) { const d = dayNum(k.day); if (d >= 0) sum.set(d, (sum.get(d) ?? 0) + weightOf(k)); }
  return [...sum.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([d]) => d);
}

/** Share of a league round on Fri/Sat/Sun/Mon (other days count as Saturday). */
export function weekendShares(t: MatchTimes): [fr: number, sa: number, so: number, mo: number] {
  let fr = 0, sa = 0, so = 0, mo = 0, all = 0;
  for (const k of t.kickoffs) {
    const w = weightOf(k);
    all += w;
    if (k.day === 'fri') fr += w; else if (k.day === 'sun') so += w; else if (k.day === 'mon') mo += w; else sa += w;
  }
  if (!all) return [0, 1, 0, 0];
  return [fr / all, sa / all, so / all, mo / all];
}

/** Small stable hash 0…1 (same match → same time). */
function unit(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
function pick(list: Kickoff[], key: string): Kickoff | null {
  if (!list.length) return null;
  const total = list.reduce((s, k) => s + weightOf(k), 0);
  let r = unit(key) * total;
  for (const k of list) { r -= weightOf(k); if (r < 0) return k; }
  return list[list.length - 1];
}
const shift = (time: string, h: number) => {
  if (!h) return time;
  const [hh, mm] = time.split(':').map(Number);
  return `${String((((hh + h) % 24) + 24) % 24).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

export interface KickoffQuery {
  /** Match date (ISO, UTC day). */
  date: string;
  /** Stable key of the match (match id), chooses among several slots of the day. */
  key: string;
  /** Final of a cup / European cup. */
  final?: boolean;
  /** Country code of the venue (local time, `hostTime`/`central`). */
  hostCc?: string;
}

/**
 * Kick-off time ("HH:MM", local time of the venue) of a match: slot of the weekday
 * (weighted, stable per match), otherwise the midweek slot (Mon–Fri), otherwise the main slot.
 */
export function kickoffTime(t: MatchTimes, q: KickoffQuery, seasonYear: number): string {
  const wd = new Date(`${q.date.slice(0, 10)}T00:00:00Z`).getUTCDay();
  const code = dayCode(wd);
  const host = q.hostCc ?? homeCc;
  if (t.hostTime && !(q.final && t.final)) {
    // Before central kick-offs: the host's usual evening time (midweek slot of its league).
    const mid = leagueTimesBase(host, 1, seasonYear).midweek ?? [];
    const k = pick(mid.filter((x) => x.day === code), q.key) ?? pick(mid, q.key);
    if (k) return k.time;
  }
  let k: Kickoff | null = null;
  if (q.final && t.final) k = t.final;
  if (!k) k = pick(t.kickoffs.filter((x) => x.day === code), q.key);
  if (!k && wd >= 1 && wd <= 5 && t.midweek?.length) k = pick(t.midweek.filter((x) => x.day === code), q.key) ?? pick(t.midweek, q.key);
  if (!k) k = pick(t.kickoffs.filter((x) => x.day === 'any'), q.key) ?? pick(t.kickoffs, q.key);
  if (!k) return wd >= 1 && wd <= 5 ? '20:00' : '15:30';
  return t.central ? shift(k.time, CET_OFFSET[host] ?? 0) : k.time;
}
