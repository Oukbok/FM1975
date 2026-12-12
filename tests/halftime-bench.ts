// =============================================================================
// Halbzeit-Ansprache: Vorteil des Menschen gegenüber KI-Trainern messen.
//   node scripts/run-ts.mjs tests/halftime-bench.ts [spiele]
// Gleiche Paarungen und Startwerte in drei Varianten: beide KI; Heim = Mensch mit passender
// Ansprache (Kabine + bis zu drei Einzelgespräche, Wechsel über den Co-Trainer); Heim = Mensch
// ohne Ansprache. Seit die KI selbst spricht (engine/match/aiTalk.ts), soll „Mensch spricht“
// etwa bei „beide KI“ liegen.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { playerTalk } from '../src/engine/match/sideline';
import { grade } from '../src/engine/match/rating';
import { onPitch } from '../src/engine/match/state';
import type { TeamTalk } from '../src/engine/match/types';

const N = Number(process.argv[2] ?? 4000);
let seed = 11;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g: any = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
setEraYear(1976);
const clubs = leagueClubs(g);

function humanTalk(sim: MatchSim): void {
  const t = sim.home;
  const d = Math.round(sim.effDiff('home'));
  const talk: TeamTalk = d < 0 ? 'predigt' : d > 0 ? 'loben' : 'analyse';
  const ps = onPitch(t).filter((m) => m.group !== 'GK').map((m) => ({ m, g: grade(sim, m) })).sort((a, b) => a.g - b.g);
  let n = 0;
  for (const x of ps) { if (n >= 3 || x.g > 4.2) break; if (playerTalk(sim, 'home', x.m.id, 'fordern', x.g)) n++; }
  for (const x of ps.reverse()) { if (n >= 3 || x.g < 6.6) break; if (playerTalk(sim, 'home', x.m.id, 'loben', x.g)) n++; }
  sim.teamTalk('home', talk);
}

function run(mode: 'ai' | 'talk' | 'silent'): { pts: number; gd: number } {
  let pts = 0, gd = 0;
  for (let i = 0; i < N; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year: 1976, seed: 1000 + i, humanSides: mode === 'ai' ? [] : ['home'], humanClubIds: [] });
    if (mode !== 'ai') sim.home.coach = { autoSubs: true } as any;
    sim.runToBreak();
    if (mode === 'talk') humanTalk(sim);
    sim.runToEnd();
    const [x, y] = sim.score();
    pts += x > y ? 3 : x === y ? 1 : 0; gd += x - y;
  }
  return { pts: pts / N, gd: gd / N };
}
const t0 = Date.now();
const r = { ai: run('ai'), talk: run('talk'), silent: run('silent') };
for (const [k, v] of Object.entries(r)) console.log(`${k.padEnd(7)} Heimpunkte ${v.pts.toFixed(3)}  Tordiff ${v.gd.toFixed(3)}`);
console.log(`Vorteil Mensch mit Ansprache gegen beide KI: ${(r.talk.pts - r.ai.pts).toFixed(3)} Punkte/Spiel (${N} Spiele, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
