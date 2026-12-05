// =============================================================================
// PRESSEKONFERENZEN — Lage sammeln (Tabelle, Serien, Spieler, Stimmung)
// Fragen werden aus echten Zahlen gebaut, damit sie nicht beliebig klingen.
// =============================================================================
import { expectedPosition } from '../../engine/environment';
import { yearOf } from '../../engine/economy';
import type { Club, Match, Player } from '../../types';
import { ensureEnvironment } from '../environmentGame';
import type { OwnMatchInfo } from '../ownMatch';
import type { Game } from '../state';
import type { PcFacts, PressConfState } from './types';

const FORWARD = new Set(['MS', 'HS', 'RA', 'LA']);

export const mediaOf = (year: number): PcFacts['media'] => (year < 1990 ? 'print' : year < 2010 ? 'tv' : 'net');

function leagueMatches(g: Game, clubId: string): Match[] {
  return g.fixtures.filter((m) => m.status === 'finished' && m.result && (m.homeClubId === clubId || m.awayClubId === clubId))
    .sort((a, b) => a.date.localeCompare(b.date));
}
const pts = (m: Match, id: string) => {
  const my = m.homeClubId === id ? m.result!.homeGoals : m.result!.awayGoals;
  const ot = m.homeClubId === id ? m.result!.awayGoals : m.result!.homeGoals;
  return my > ot ? 3 : my === ot ? 1 : 0;
};

/** Serie aus Liga-Spielen: + Siege / − Niederlagen in Folge, Spiele ohne Sieg, ohne Niederlage. */
export function streaksOf(g: Game, clubId: string): { streak: number; winless: number; unbeaten: number; played: number } {
  const ms = leagueMatches(g, clubId);
  let streak = 0, winless = 0, unbeaten = 0;
  for (let i = ms.length - 1; i >= 0; i--) {
    const p = pts(ms[i], clubId);
    if (i === ms.length - 1) streak = p === 3 ? 1 : p === 0 ? -1 : 0;
    else if (streak > 0 && p === 3) streak++;
    else if (streak < 0 && p === 0) streak--;
    else break;
  }
  for (let i = ms.length - 1; i >= 0 && pts(ms[i], clubId) < 3; i--) winless++;
  for (let i = ms.length - 1; i >= 0 && pts(ms[i], clubId) > 0; i--) unbeaten++;
  return { streak, winless, unbeaten, played: ms.length };
}

function squad(g: Game, club: Club): Player[] {
  return club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
}

/** Spiele in Folge ohne Tor (mind. 30 Minuten gespielt). */
function droughtOf(p: Player): number {
  const ms = p.history?.matches ?? [];
  let n = 0;
  for (let i = ms.length - 1; i >= 0; i--) {
    if (ms[i].minutes < 30) continue;
    if (ms[i].goals > 0) break;
    n++;
  }
  return n;
}

/** Derby: eingetragene Rivalen oder dieselbe Stadt. */
export function isDerby(g: Game, a: Club | undefined, b: Club | undefined): boolean {
  return derbyLevel(g, a, b) > 0;
}
/** 2 = großes Derby (dieselbe Stadt oder Hauptrivale), 1 = Nachbarschaftsduell, 0 = keins. */
export function derbyLevel(g: Game, a: Club | undefined, b: Club | undefined): number {
  if (!a || !b) return 0;
  if (a.city && a.city === b.city) return 2;
  const env = g.environment;
  if (!env || a.id !== g.managedClubId) return 0;
  const i = env.rivals.indexOf(b.id);
  return i === 0 ? 2 : i > 0 ? 1 : 0;
}

export const isFinal = (label: string) => /(^|[^b])finale|endspiel/i.test(label) && !/(halb|viertel|achtel|sechzehntel)finale/i.test(label);
export const isLateRound = (label: string) => /finale|endspiel/i.test(label);

export function baseFacts(g: Game, date: string): PcFacts {
  const club = g.clubs[g.managedClubId];
  const year = yearOf(date);
  const env = ensureEnvironment(g);
  const sq = club ? squad(g, club) : [];
  const st = streaksOf(g, g.managedClubId);
  const rows = g.table?.rows ?? [];
  const row = rows.find((r) => r.clubId === g.managedClubId);
  const f: PcFacts = {
    year, media: mediaOf(year),
    club: club?.name ?? '', clubShort: club?.shortName ?? '', city: club?.city ?? '',
    coach: (g.manager?.name ?? '').trim().split(/\s+/).pop() || 'Trainer',
    streak: st.streak, winless: st.winless,
    board: club?.boardConfidence ?? 60, fanMood: env.fanMood, mediaPressure: env.mediaPressure,
    pos: row?.position, size: rows.length || undefined, points: row?.points,
    expected: club && rows.length ? expectedPosition(club.boardExpectation ?? '', rows.length) : undefined,
  };
  let dr: PcFacts['drought'];
  for (const p of sq) {
    if (!FORWARD.has(p.naturalPosition) || p.injury || (p.seasonStats?.appearances ?? 0) < 4) continue;
    const n = droughtOf(p);
    if (n >= 5 && (!dr || n > dr.n)) dr = { id: p.id, name: p.lastName, n };
  }
  f.drought = dr;
  const top = [...sq].sort((a, b) => (b.seasonStats?.goals ?? 0) - (a.seasonStats?.goals ?? 0))[0];
  if (top && (top.seasonStats?.goals ?? 0) >= 5) f.scorer = { id: top.id, name: top.lastName, goals: top.seasonStats.goals };
  const best = [...sq].sort((a, b) => b.overall - a.overall).slice(0, 11);
  const inj = best.filter((p) => p.injury && p.injury.daysRemaining >= 14).sort((a, b) => b.overall - a.overall)[0];
  if (inj) f.injured = { id: inj.id, name: inj.lastName, days: inj.injury!.daysRemaining };
  const young = sq.filter((p) => p.age <= 20 && (p.seasonStats?.starts ?? 0) >= 3).sort((a, b) => (b.seasonStats?.starts ?? 0) - (a.seasonStats?.starts ?? 0))[0];
  if (young) f.youngster = { id: young.id, name: young.lastName, age: young.age };
  return f;
}

/** Lage vor einem eigenen Spiel. */
export function matchFacts(g: Game, info: Pick<OwnMatchInfo, 'homeId' | 'awayId' | 'competition' | 'label' | 'knockout' | 'kind'>, date: string): PcFacts {
  const f = baseFacts(g, date);
  const home = info.homeId === g.managedClubId;
  const opp = g.clubs[home ? info.awayId : info.homeId];
  const me = g.clubs[g.managedClubId];
  f.opp = opp?.name; f.oppShort = opp?.shortName; f.oppCity = opp?.city;
  f.comp = info.competition; f.label = info.label; f.home = home; f.ko = info.knockout;
  f.derbyLevel = derbyLevel(g, me, opp);
  f.derby = f.derbyLevel > 0;
  f.final = info.knockout && isFinal(info.label);
  f.opener = info.kind === 'liga' && streaksOf(g, g.managedClubId).played === 0;
  const orow = g.table?.rows.find((r) => r.clubId === opp?.id);
  if (orow) { f.oppPos = orow.position; f.oppPoints = orow.points; f.oppUnbeaten = streaksOf(g, orow.clubId).unbeaten; }
  if (opp && me && info.competition === 'Pokal' && (opp.reputation ?? 0) < (me.reputation ?? 0) - 15) f.underdog = true;
  return f;
}

/** Schlüssel des menschlichen Managers (heute einer; Mehrspieler später: je Manager ein Eintrag). */
export const managerKey = (_g: Game): string => 'm1';

/** Zustand des Managers anlegen/lesen. */
export function pcState(g: Game): PressConfState {
  const all = (g.pressConf ??= {});
  return (all[managerKey(g)] ??= { v: 1, recentQ: [], recentT: [], seen: [] });
}
