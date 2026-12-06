// =============================================================================
// Wirkung der Zurufe von der Seitenlinie (Wunsch Pascal 6.12.2026: klein, nicht OP, Nachteile spürbar).
//   node scripts/shoutbench.mjs [spiele]   (YEAR=1995, SET=neu|alt)
// Verein aus dem Mittelfeld gegen sein neutrales Spiegelbild, je Variante dieselben Zufallsfolgen.
// SET=neu misst den Entwurf (12 Zurufe, 3 je Halbzeit, neuer ersetzt laufenden) ohne die Engine zu ändern.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { calculateTeamStrength } from '../src/engine/match';
import { mirrorOf } from '../src/engine/match/tacticLab';
import { SHOUT_FX, captainLead, leadFactor } from '../src/engine/match/shouts';
import type { Side } from '../src/engine/match/types';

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

// Entwurf: Wirkung bei voller Stärke (Faktor 1 + c), Nachteile bewusst spürbar.
const FX: Record<string, [string, number][]> = {
  druck: [['att', 0.12], ['rate', 0.18], ['def', -0.04], ['exposed', 0.15], ['drain', 1.0]],
  ruhe: [['ctrl', 0.1], ['errors', -0.3], ['rate', -0.15], ['att', -0.03]],
  kompakt: [['def', 0.09], ['exposed', -0.2], ['att', -0.08], ['rate', -0.08]],
  fluegel: [['cross', 0.6], ['att', 0.03], ['ctrl', -0.04]],
  konzentration: [['errors', -0.45], ['cards', -0.4], ['def', 0.03], ['rate', -0.05]],
  zweikampf: [['duel', 0.12], ['def', 0.04], ['foul', 0.5], ['cards', 0.35], ['injury', 0.2], ['drain', 0.3]],
  pressen: [['ctrl', 0.07], ['def', 0.03], ['exposed', 0.2], ['foul', 0.15], ['drain', 0.8]],
  tempo: [['rate', 0.15], ['att', 0.04], ['errors', 0.25], ['drain', 0.4]],
  zeit: [['rate', -0.3], ['ctrl', 0.08], ['att', -0.1], ['cards', 0.3]],
  ruhig: [['foul', -0.35], ['cards', -0.5], ['duel', -0.06]],
  kopfhoch: [['att', 0.05], ['def', 0.05], ['ctrl', 0.05], ['errors', -0.15]],
  allesvorn: [['att', 0.2], ['rate', 0.3], ['def', -0.12], ['exposed', 0.4], ['drain', 0.6]],
};
const IDS = Object.keys(FX);
for (const id of IDS) (SHOUT_FX as any)[id] = FX[id].map(([k, c]) => [k, c * (k === 'drain' ? KD : K)]);
const allowed = (id: string, d: number, m: number) => (id === 'zeit' ? d > 0 : id === 'kopfhoch' ? d < 0 : id === 'allesvorn' ? d < 0 && m >= 75 : true);

/** Zuruf nach Entwurf: 3 je Halbzeit, neuer ersetzt laufenden, Wiederholung unter den letzten 3 kostet 35 %. */
function give(sim: MatchSim, side: Side, id: string, used: number[]): boolean {
  const half = sim.period >= 2 ? 1 : 0;
  if (used[half] >= 3) return false;
  const t = sim.team(side);
  const reps = t.shoutHistory.slice(-3).filter((s) => s === id).length;
  t.shoutPower = Math.max(0.2, 1 - reps * 0.35) * leadFactor(captainLead(t)) * (0.85 + sim.rng() * 0.3);
  t.shout = id as any; t.shoutUntil = sim.minute + 15; t.shoutReadyAt = 0; t.shoutHistory.push(id as any); t.dirty = true;
  used[half]++;
  return true;
}
type Policy = (sim: MatchSim, d: number, m: number, used: number[]) => string | null;
interface R { n: number; pts: number; gf: number; ga: number; e90: number; eN: number; cards: number; inj: number; red: number }
function run(policy: Policy | null): R {
  const r: R = { n: 0, pts: 0, gf: 0, ga: 0, e90: 0, eN: 0, cards: 0, inj: 0, red: 0 };
  for (let i = 0; i < N; i++) for (const home of [true, false]) {
    const sim = new MatchSim(home ? club : opp, home ? opp : club, players, { year: YEAR, seed: 11 + i * 7919 + (home ? 0 : 3571), humanClubIds: [] });
    const side: Side = home ? 'home' : 'away';
    const used = [0, 0];
    let guard = 0;
    while (sim.phase !== 'done' && guard++ < 700) {
      if (policy && sim.phase === 'play' && sim.period <= 2) {
        const me = sim.team(side), op = sim.team(side === 'home' ? 'away' : 'home');
        const d = me.goals - op.goals, m = sim.minute;
        const id = policy(sim, d, m, used);
        if (id && allowed(id, d, m)) give(sim, side, id, used);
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
console.log(`Zurufe-Entwurf ×${K}, Müdigkeit ×${KD} – ${club.shortName} (${YEAR}) gegen Spiegelbild, ${N * 2} Spiele je Variante`);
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
