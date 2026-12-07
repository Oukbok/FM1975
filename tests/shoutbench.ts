// =============================================================================
// Wirkung der Zurufe von der Seitenlinie (Wunsch Pascal 6.12.2026: klein, nicht OP, Nachteile spürbar).
//   node scripts/shoutbench.mjs [spiele]   (YEAR=1995, ONLY=single|multi, K/KD)
// Verein aus dem Mittelfeld gegen sein neutrales Spiegelbild, je Variante dieselben Zufallsfolgen.
// Misst die Zurufe der Engine (12 Zurufe, 3 je Halbzeit, neuer ersetzt laufenden); K/KD skalieren zum Ausprobieren.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { calculateTeamStrength } from '../src/engine/match';
import { mirrorOf } from '../src/engine/match/tacticLab';
import { SHOUT_FX, SHOUT_LIST } from '../src/engine/match/shouts';
import type { ShoutId, Side } from '../src/engine/match/types';

const N = Number(process.argv[2] ?? 300);
const YEAR = Number(process.env.YEAR ?? 1995);
const K = Number(process.env.K ?? 1), KD = Number(process.env.KD ?? 1);
let seed = 7;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
setEraYear(YEAR);
const clubs = leagueClubs(g);
const players = g.players;
const ranked = clubs.map((c) => ({ c, s: calculateTeamStrength(c, players).overall })).sort((x, y) => y.s - x.s);
const club = { ...ranked[Math.floor(ranked.length / 2)].c, cohesion: undefined };
const opp = { ...mirrorOf(club), cohesion: undefined };

// Wirkung aus der Engine (engine/match/shouts.ts SHOUT_FX); K/KD skalieren sie zum Ausprobieren.
const IDS = SHOUT_LIST.map(([id]) => id);
if (K !== 1 || KD !== 1) for (const id of IDS) (SHOUT_FX as any)[id] = SHOUT_FX[id].map(([k, c]) => [k, c * (k === 'drain' ? KD : K)]);

/** Zuruf über die Engine (3 je Halbzeit, neuer ersetzt laufenden, Wiederholung, Lage-Sperren). */
const give = (sim: MatchSim, side: Side, id: string): boolean => sim.shout(side, id as ShoutId);
type Policy = (sim: MatchSim, d: number, m: number) => string | null;
interface R { n: number; pts: number; gf: number; ga: number; e90: number; eN: number; cards: number; inj: number; red: number }
function run(policy: Policy | null): R {
  const r: R = { n: 0, pts: 0, gf: 0, ga: 0, e90: 0, eN: 0, cards: 0, inj: 0, red: 0 };
  for (let i = 0; i < N; i++) for (const home of [true, false]) {
    const sim = new MatchSim(home ? club : opp, home ? opp : club, players, { year: YEAR, seed: 11 + i * 7919 + (home ? 0 : 3571), humanClubIds: [] });
    const side: Side = home ? 'home' : 'away';
    let guard = 0;
    while (sim.phase !== 'done' && guard++ < 700) {
      if (policy && sim.phase === 'play' && sim.period <= 2) {
        const me = sim.team(side), op = sim.team(side === 'home' ? 'away' : 'home');
        const d = me.goals - op.goals, m = sim.minute;
        const id = policy(sim, d, m);
        if (id) give(sim, side, id);
      }
      sim.step();
    }
    const me = sim.team(side), op = sim.team(side === 'home' ? 'away' : 'home');
    r.n++; r.gf += me.goals; r.ga += op.goals; r.pts += me.goals > op.goals ? 3 : me.goals === op.goals ? 1 : 0;
    for (const m of me.players) if (m.onPitch && m.group !== 'GK') { r.e90 += m.energy; r.eN++; }
    r.cards += me.stats.yellow + me.stats.red; r.red += me.stats.red;
    r.inj += sim.events.filter((e) => e.kind === 'injury' && e.side === side).length;
  }
  return r;
}
const line = (label: string, r: R, b?: R) => {
  const ppg = r.pts / r.n, td = (r.gf - r.ga) / r.n;
  const d = b ? ` (${ppg - b.pts / b.n >= 0 ? '+' : ''}${(ppg - b.pts / b.n).toFixed(3)})` : '';
  console.log(`${label.padEnd(34)} Pkt/Sp ${ppg.toFixed(3)}${d.padEnd(10)} TD ${td >= 0 ? '+' : ''}${td.toFixed(3)}  Tore ${(r.gf / r.n).toFixed(2)}:${(r.ga / r.n).toFixed(2)}  Energie 90. ${(r.e90 / r.eN).toFixed(1)}  Karten ${(r.cards / r.n).toFixed(2)} (Rot ${(r.red / r.n).toFixed(3)})  Verl. ${(r.inj / r.n).toFixed(3)}`);
};
console.log(`Zurufe ×${K}, Müdigkeit ×${KD} – ${club.shortName} (${YEAR}) gegen Spiegelbild, ${N * 2} Spiele je Variante`);
const base = run(null);
line('ohne Zuruf', base);
const ONLY = process.env.ONLY;
if (!ONLY || ONLY.includes('single')) for (const id of IDS) {
  const at = id === 'allesvorn' ? 80 : 60;
  line(`${id} einmal (${at}., wenn erlaubt)`, run((s, d, m) => (m === at ? id : null)), base);
}
const slots = new Set([1, 16, 31, 46, 61, 76]);
line('Dauer: druck 6× (1/16/31/46/61/76)', run((s, d, m) => (slots.has(m) ? 'druck' : null)), base);
line('Dauer: pressen 6×', run((s, d, m) => (slots.has(m) ? 'pressen' : null)), base);
line('Dauer: kompakt 6×', run((s, d, m) => (slots.has(m) ? 'kompakt' : null)), base);
line('Zufall 6× (zufällige Rufe)', run((s, d, m) => (slots.has(m) ? IDS[Math.floor(s.rng() * IDS.length)] : null)), base);
const smart: Policy = (s, d, m) => {
  if (m === 30 && d === 0) return 'fluegel';
  if (m === 40 && d < 0) return 'kopfhoch';
  if (m === 55) return d < 0 ? 'druck' : d > 0 ? 'ruhe' : 'konzentration';
  if (m === 70) return d < 0 ? 'tempo' : d > 0 ? 'kompakt' : 'druck';
  if (m === 82) return d < 0 ? 'allesvorn' : d > 0 ? 'zeit' : 'ruhe';
  return null;
};
line('Klug nach Lage (bis 5×)', run(smart), base);
line('Falsch: druck bei Führung, ruhe bei Rückstand', run((s, d, m) => (m === 55 || m === 70 || m === 82 ? (d > 0 ? 'druck' : d < 0 ? 'ruhe' : 'kompakt') : null)), base);
