// =============================================================================
// Vorteil des Menschen im Spiel messen (Wunsch Pascal 12.12.2026: kleiner Vorteil
// für gutes Management, aber kein Dauersieg mit schlechtem).
//   node scripts/run-ts.mjs tests/advantage-bench.ts [spiele]   (YEAR=1995)
// Verein aus dem Mittelfeld gegen sein Spiegelbild, je Variante dieselben Startwerte,
// Heim und auswärts. Hebel des Menschen: Halbzeitansprache, Zurufe, Gegnerbericht
// (SimOptions.prep), Mannschaftsversammlung (dressingRoom.focus), Teamstimmung (dressingRoom.mood).
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { calculateTeamStrength } from '../src/engine/match';
import { mirrorOf } from '../src/engine/match/tacticLab';
import { SHOUT_LIST } from '../src/engine/match/shouts';
import { playerTalk } from '../src/engine/match/sideline';
import { grade } from '../src/engine/match/rating';
import { onPitch } from '../src/engine/match/state';
import { fittingTalk } from '../src/engine/match/aiTalk';
import { aiReportTier, prepCap } from '../src/engine/match/aiPrep';
import type { ShoutId, Side, TeamTalk } from '../src/engine/match/types';

const N = Number(process.argv[2] ?? 400);
const YEAR = Number(process.env.YEAR ?? 1995);
const DATE = `${YEAR}-10-14`;
let seed = 5;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
setEraYear(YEAR);
const clubs = leagueClubs(g);
const players = g.players;
const ranked = clubs.map((c) => ({ c, s: calculateTeamStrength(c, players).overall })).sort((x, y) => y.s - x.s);
const base = ranked[Math.floor(ranked.length / 2)].c;
/** Gegnerbericht gelesen, alle Tipps umgesetzt, Fachwissen 12 (wie game/oppReport.ts). */
const PREP = prepCap(aiReportTier(YEAR), 12);
const AI_MOOD = Number(process.env.AI_MOOD ?? 62);

interface Lever {
  human: boolean;
  talk?: 'gut' | 'falsch';
  shouts?: 'klug' | 'zufall';
  prep?: number;
  focus?: number;
  mood?: number;
}

const IDS = SHOUT_LIST.map(([id]) => id);
const smart = (d: number, m: number): ShoutId | null => {
  if (m === 30 && d === 0) return 'fluegel';
  if (m === 40 && d < 0) return 'kopfhoch';
  if (m === 55) return d < 0 ? 'druck' : d > 0 ? 'ruhe' : 'konzentration';
  if (m === 70) return d < 0 ? 'tempo' : d > 0 ? 'kompakt' : 'druck';
  if (m === 82) return d < 0 ? 'allesvorn' : d > 0 ? 'zeit' : 'ruhe';
  return null;
};
const slots = new Set([1, 16, 31, 46, 61, 76]);

function talk(sim: MatchSim, side: Side, how: 'gut' | 'falsch'): void {
  const d = Math.round(sim.effDiff(side));
  let t: TeamTalk = fittingTalk(sim, sim.team(side), sim.rng());
  if (how === 'falsch') t = d < 0 ? 'loben' : d > 0 ? 'predigt' : 'predigt';
  sim.teamTalk(side, t);
  if (how !== 'gut') return;
  const ps = onPitch(sim.team(side)).filter((m) => m.group !== 'GK').map((m) => ({ m, g: grade(sim, m) })).sort((a, b) => a.g - b.g);
  let n = 0;
  for (const x of ps) { if (n >= 2 || x.g > 4.2) break; if (playerTalk(sim, side, x.m.id, 'fordern', x.g)) n++; }
  for (const x of ps.reverse()) { if (n >= 3 || x.g < 6.6) break; if (playerTalk(sim, side, x.m.id, 'loben', x.g)) n++; }
}

function run(L: Lever): { ppg: number; gd: number } {
  let pts = 0, gd = 0, n = 0;
  const me = { ...base, cohesion: undefined, dressingRoom: { v: 1, mood: L.mood ?? AI_MOOD, ...(L.focus ? { focus: { date: DATE, f: L.focus, label: 'x' } } : {}) } } as any;
  const op = { ...mirrorOf(base), cohesion: undefined, dressingRoom: { v: 1, mood: AI_MOOD } } as any;
  for (let i = 0; i < N; i++) for (const home of [true, false]) {
    const side: Side = home ? 'home' : 'away';
    const oside: Side = home ? 'away' : 'home';
    const sim = new MatchSim(home ? me : op, home ? op : me, players, {
      year: YEAR, date: DATE, seed: 31 + i * 7919 + (home ? 0 : 3571), humanClubIds: [],
      humanSides: L.human ? [side] : [],
      prep: L.human ? { [side]: L.prep ?? 0 } : {},
    });
    if (L.human) sim.team(side).coach = { autoSubs: true } as any;
    let guard = 0, talked = false;
    while (sim.phase !== 'done' && guard++ < 800) {
      if (L.human && L.talk && !talked && sim.period === 2 && sim.minute >= 45) { talk(sim, side, L.talk); talked = true; }
      if (L.shouts && sim.phase === 'play' && sim.period <= 2) {
        const d = sim.team(side).goals - sim.team(oside).goals, m = sim.minute;
        const id = L.shouts === 'klug' ? smart(d, m) : slots.has(m) ? (IDS[Math.floor(sim.rng() * IDS.length)] as ShoutId) : null;
        if (id) sim.shout(side, id);
      }
      sim.step();
    }
    const a = sim.team(side).goals, b = sim.team(oside).goals;
    pts += a > b ? 3 : a === b ? 1 : 0; gd += a - b; n++;
  }
  return { ppg: pts / n, gd: gd / n };
}

const t0 = Date.now();
const V: [string, Lever][] = [
  ['KI gegen KI (Bezug)', { human: false }],
  ['Mensch passiv (Co-Trainer, sonst nichts)', { human: true }],
  ['nur Ansprache gut', { human: true, talk: 'gut' }],
  ['nur Zurufe klug', { human: true, shouts: 'klug' }],
  ['nur Gegnerbericht (alle Tipps)', { human: true, prep: PREP }],
  ['nur Versammlung (Fokus 1,018)', { human: true, focus: 1.018 }],
  ['nur Stimmung 90', { human: true, mood: 90 }],
  ['gut: Ansprache, Zurufe, Bericht, Versammlung', { human: true, talk: 'gut', shouts: 'klug', prep: PREP, focus: 1.018 }],
  ['maximal: gut + Stimmung 95', { human: true, talk: 'gut', shouts: 'klug', prep: PREP, focus: 1.018, mood: 95 }],
  ['schlecht: falsche Ansprache, Zufallsrufe', { human: true, talk: 'falsch', shouts: 'zufall' }],
  ['schlecht, aber Bericht gelesen', { human: true, talk: 'falsch', shouts: 'zufall', prep: PREP }],
];
let ref = 0;
console.log(`${base.shortName} (${YEAR}) gegen Spiegelbild, ${N * 2} Spiele je Variante, KI-Stimmung ${AI_MOOD}`);
for (const [label, L] of V) {
  const r = run(L);
  if (!ref) ref = r.ppg;
  const d = r.ppg - ref;
  console.log(`${label.padEnd(46)} Pkt/Sp ${r.ppg.toFixed(3)} (${d >= 0 ? '+' : ''}${d.toFixed(3)}, Saison ${d >= 0 ? '+' : ''}${(d * 34).toFixed(1)})  TD ${r.gd >= 0 ? '+' : ''}${r.gd.toFixed(3)}`);
}
console.log(`Dauer ${((Date.now() - t0) / 1000).toFixed(0)} s`);
