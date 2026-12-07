// =============================================================================
// Konferenz im Textmodus (Wunsch Pascal 4.12.2026): die anderen Spiele desselben
// Spieltags mit Live-Stand. Liga: Die Spiele werden beim Anpfiff mit der vollen
// Engine durchgerechnet, aber erst beim Abschluss des eigenen Spiels verbucht und
// als vorbereitete Ergebnisse hinterlegt – der Spieltag übernimmt genau diese
// Ergebnisse. Bricht das Spiel ab (Neuladen), verfällt alles ohne Spur.
// Ligaphase/Gruppe im Europapokal: Endstand über `lightScore` (dieselbe Zufallsfolge
// wie das spätere Hintergrundspiel), Torminuten nur zur Anzeige aus dem Spiel-Schlüssel.
// =============================================================================
import { createMatchSim, registerPreparedMatch, type MatchSim } from '../engine/match';
import { finishMatch } from '../engine/match/finish';
import { lightScore, withWorldRosters } from '../engine/euroLight';
import type { CupState } from '../types';
import { isV2 } from './euroSetup';
import type { OwnMatchInfo } from './ownMatch';
import type { Game } from './state';

/** Ein Tor im Konferenz-Spiel: Halbzeit (1/2), Minute und Stand danach. */
export interface ConfGoal { period: number; minute: number; h: number; a: number }
export interface ConfGame { id: string; home: string; away: string; goals: ConfGoal[]; group?: string }

/** Laufende Liga-Simulationen je eigenem Spiel (bis zum Abschluss). */
const pending = new Map<string, { sims: MatchSim[]; date: string; list: ConfGame[] }>();

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function goalsOf(sim: MatchSim): ConfGoal[] {
  const out: ConfGoal[] = [];
  let h = 0, a = 0;
  for (const ev of sim.events) {
    const [eh, ea] = ev.score ?? [h, a];
    if (eh !== h || ea !== a) { h = eh; a = ea; out.push({ period: Math.min(2, ev.period), minute: ev.minute, h, a }); }
  }
  return out;
}

/** Torminuten für ein Hintergrundspiel (nur Anzeige, fest je Spiel). */
function spreadGoals(key: string, hg: number, ag: number): ConfGoal[] {
  let x = hash(key) || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 0x100000000; };
  const mins = [...Array(hg).fill('h'), ...Array(ag).fill('a')].map((s) => ({ s, m: 1 + Math.floor(rnd() * 90) })).sort((p, q) => p.m - q.m);
  let h = 0, a = 0;
  return mins.map(({ s, m }) => { if (s === 'h') h++; else a++; return { period: m > 45 ? 2 : 1, minute: m, h, a }; });
}

function findGroupRound(g: Game, info: OwnMatchInfo): { cup: CupState; matches: { id: string; home: string; away: string; date: string; hg?: number | null; group?: string }[] } | null {
  const cups: CupState[] = [];
  if (info.kind === 'euro' && info.euroComp && isV2(g.euroCups?.[info.euroComp])) cups.push(g.euroCups![info.euroComp]!);
  for (const cup of cups) {
    for (const r of cup.rounds) {
      const own = (r.groups ?? []).flatMap((gr) => gr.matches).find((m) => m.id === info.matchId);
      if (!own) continue;
      const matches = (r.groups ?? []).flatMap((gr) => gr.matches.filter((m) => m.md === own.md).map((m) => ({ ...m, group: r.kind === 'league' ? undefined : gr.name })));
      return { cup, matches };
    }
  }
  return null;
}

/**
 * Konferenz für das eigene Spiel aufbauen (einmal beim Anpfiff im Textmodus). Die eigene Begegnung
 * steht nicht in der Liste. Leere Liste: keine anderen Spiele zur selben Zeit (z. B. K.-o.-Runde).
 */
export function buildConference(g: Game, info: OwnMatchInfo): ConfGame[] {
  if (info.kind === 'liga') {
    const known = pending.get(info.matchId);
    if (known) return known.list; // zweiter Aufruf (React-Strict-Mode, neues Rendern): dieselben Spiele
    const others = g.fixtures.filter((m) => m.date === info.date && m.status === 'scheduled' && m.id !== info.matchId
      && m.homeClubId !== info.homeId && m.awayClubId !== info.awayId && g.clubs[m.homeClubId] && g.clubs[m.awayClubId]);
    const sims = others.map((m) => {
      // Gleiche Einstellungen wie der reguläre Spieltag (engine/match.ts MatchEngine.run).
      const sim = createMatchSim(g.clubs[m.homeClubId], g.clubs[m.awayClubId], g.players, {
        date: m.date, knockout: false, logClubIds: [g.managedClubId], competition: 'Liga',
      });
      sim.runToEnd();
      return sim;
    });
    const list = others.map((m, i) => ({ id: m.id, home: m.homeClubId, away: m.awayClubId, goals: goalsOf(sims[i]) }));
    pending.set(info.matchId, { sims, date: info.date, list });
    return list;
  }
  const f = findGroupRound(g, info);
  if (!f) return [];
  return withWorldRosters(g, () => f.matches.filter((m) => m.id !== info.matchId && m.hg == null).map((m) => {
    const r = lightScore(g, f.cup, m.home, m.away, m.date, m.id);
    return { id: m.id, home: m.home, away: m.away, group: m.group, goals: spreadGoals(m.id, r.hg, r.ag) };
  }));
}

/** Beim Abschluss des eigenen Spiels: Liga-Spiele der Konferenz verbuchen und für den Spieltag hinterlegen. */
export function settleConference(g: Game, info: OwnMatchInfo): void {
  const p = pending.get(info.matchId);
  pending.delete(info.matchId);
  if (!p) return;
  for (const sim of p.sims) {
    const o = finishMatch(sim, { date: p.date, competition: 'Liga', logClubIds: [g.managedClubId], applyInjuries: g.injuriesEnabled });
    registerPreparedMatch(sim.home.club.id, sim.away.club.id, p.date, o);
  }
}

/** Stand eines Konferenz-Spiels zur aktuellen Zeit des eigenen Spiels (`ended`: Endstand). */
export function confScore(c: ConfGame, period: number, minute: number, ended: boolean): { h: number; a: number; last?: ConfGoal } {
  let last: ConfGoal | undefined;
  for (const gl of c.goals) {
    if (!ended && (gl.period > period || (gl.period === period && gl.minute > minute))) break;
    last = gl;
  }
  return { h: last?.h ?? 0, a: last?.a ?? 0, last };
}

const PERIOD_START = [0, 0, 45, 90, 105, 120];
const PERIOD_END = [0, 45, 90, 105, 120, 120];
/**
 * Uhr eines Konferenz-Spiels (Wunsch Pascal 6.12.2026: überall Minuten, bei gleicher Anstoßzeit
 * nah beieinander): eigene Spielminute ± 1, fest je Spiel. `label` für die Anzeige
 * („63'“, „45+2'“, „HZ“, „Ende“), `period`/`minute` für den Stand.
 */
export function confClock(c: ConfGame, sim: MatchSim): { period: number; minute: number; ended: boolean; label: string } {
  if (sim.finished || sim.period >= 3 || sim.phase === 'et_break') return { period: 2, minute: 90, ended: true, label: 'Ende' };
  if (sim.phase === 'pre') return { period: 1, minute: 0, ended: false, label: "0'" };
  if (sim.phase === 'halftime') return { period: 1, minute: 45, ended: false, label: 'HZ' };
  const off = (hash(c.id) % 3) - 1;
  const p = sim.period, lo = PERIOD_START[p], hi = PERIOD_END[p];
  if (sim.stoppage > 0) return { period: p, minute: hi, ended: false, label: `${hi}+${Math.max(1, sim.stoppage + off)}'` };
  const v = Math.max(lo + 1, Math.min(hi, sim.minute + off));
  return { period: p, minute: v, ended: false, label: `${v}'` };
}

/** Stand eines Konferenz-Spiels zu seiner eigenen Uhr (`confClock`). */
export function confNow(c: ConfGame, sim: MatchSim): { h: number; a: number; last?: ConfGoal } {
  const k = confClock(c, sim);
  return confScore(c, k.period, k.minute, k.ended);
}
