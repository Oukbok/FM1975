// Fingerabdruck der Match-Engine (vorher/nachher): node scripts/run-ts.mjs tests/instr-fp.ts [spiele]
// HUMAN=1: beide Vereine mit gespeicherter Aufstellung und Grundrollen (keine Rollen-Vorgaben, kein KI-Fokus).
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
const N = Number(process.argv[2] ?? 600);
const HUMAN = process.env.HUMAN === '1';
let seed = 7;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'S', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
const clubs = leagueClubs(g);
for (const year of [1975, 1995, 2015]) {
  setEraYear(year);
  let h = 2166136261, goals = 0, shots = 0, xg = 0, fouls = 0, cards = 0, long = 0, big = 0;
  const mix = (v: number) => { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619); };
  for (let i = 0; i < N; i++) {
    const a = clubs[i % 18], b = clubs[(i * 7 + 3) % 18 === i % 18 ? (i + 1) % 18 : (i * 7 + 3) % 18];
    const sim = new MatchSim(a, b, g.players, { year, seed: i * 31 + year, humanClubIds: HUMAN ? [a.id, b.id] : [] });
    sim.runToEnd();
    for (const t of [sim.home, sim.away]) {
      goals += t.goals; shots += t.stats.shots; xg += t.stats.xg; fouls += t.stats.fouls; cards += t.stats.yellow + t.stats.red; big += t.stats.bigChances;
      mix(t.goals); mix(t.stats.shots); mix(t.stats.xg); mix(t.stats.passesOk); mix(t.stats.duelsWon); mix(t.stats.fouls);
      for (const m of t.players) { mix(m.energy); mix(m.impact); }
    }
    for (const ev of sim.events) if (ev.kind === 'chance' && ev.chance?.type === 'long') long++;
  }
  const k = 1 / (2 * N);
  console.log(`${year} ${HUMAN ? 'H' : 'KI'} fp=${(h >>> 0).toString(16)} Tore ${(goals * k).toFixed(3)} Schüsse ${(shots * k).toFixed(2)} xG ${(xg * k).toFixed(3)} Distanz ${(long * k).toFixed(2)} Groß ${(big * k).toFixed(2)} Fouls ${(fouls * k).toFixed(2)} Karten ${(cards * k).toFixed(2)}`);
}
