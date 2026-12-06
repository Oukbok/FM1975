// Aufwärmen messbar? node scripts/run-ts.mjs tests/warmbench.ts [spiele]
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { warmUp } from '../src/engine/match/sideline';
const N = Number(process.argv[2] ?? 2000);
let seed = 11;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const g = createNewGame({ managedClubId: 'mgl', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
const clubs = leagueClubs(g);
const SUBS = (process.env.SUBS ?? '46,60,75').split(',').map(Number);
for (const year of [1975, 2025]) {
  setEraYear(year);
  const res = { warm: { pts: 0, gd: 0, gf: 0, ga: 0, e90: 0, ne: 0 }, cold: { pts: 0, gd: 0, gf: 0, ga: 0, e90: 0, ne: 0 } };
  let warmStartE = 0, nw = 0;
  for (let i = 0; i < N; i++) {
    const h = clubs[i % clubs.length]; let a = clubs[(i * 7 + 3) % clubs.length]; if (a === h) a = clubs[(i + 1) % clubs.length];
    for (const mode of ['warm', 'cold'] as const) {
      const sim = new MatchSim(h, a, g.players, { year, seed: i * 131 + year, knockout: false, humanClubIds: [h.id] });
      const t = sim.home; const inIds: string[] = []; const done = new Set<number>();
      while (!sim.finished) {
        sim.step();
        for (const at of SUBS) {
          if (mode === 'warm' && sim.minute === at - 5 && !done.has(-at)) { done.add(-at);
            const out = t.players.filter((m) => m.onPitch && m.group !== 'GK').sort((x, y) => x.energy - y.energy)[0];
            const rep = out && sim.bestReplacement(t, out); if (rep) warmUp(sim, 'home', rep.id, true);
          }
          if (sim.minute === at && sim.period <= 2 && !done.has(at)) { done.add(at);
            const out = t.players.filter((m) => m.onPitch && m.group !== 'GK').sort((x, y) => x.energy - y.energy)[0];
            const rep = out && (t.players.find((b) => !b.onPitch && b.warmSince != null && b.minuteOut == null) ?? sim.bestReplacement(t, out));
            if (out && rep) { const e0 = rep.energy; if (sim.substitute('home', out.id, rep.id)) { inIds.push(rep.id); if (mode === 'warm') { warmStartE += rep.energy - e0; nw++; } } }
          }
        }
      }
      const r = res[mode]; const hs = sim.home.goals; const as_ = sim.away.goals;
      r.gf += hs; r.ga += as_; r.gd += hs - as_; r.pts += hs > as_ ? 3 : hs === as_ ? 1 : 0;
      for (const id of inIds) { const m = t.players.find((x) => x.id === id)!; r.e90 += m.energy; r.ne++; }
    }
  }
  const f = (r: typeof res.warm) => `Punkte/Spiel ${(r.pts / N).toFixed(3)} · Tore ${(r.gf / N).toFixed(3)}:${(r.ga / N).toFixed(3)} · Energie Eingewechselte am Ende ${(r.e90 / Math.max(1, r.ne)).toFixed(1)}`;
  console.log(`\n${year}, ${N} Spiele, Wechsel ${SUBS.join('/')}`);
  console.log('aufgewärmt:     ' + f(res.warm));
  console.log('nicht aufgew.:  ' + f(res.cold));
  console.log(`Energiegewinn beim Einwechseln im Schnitt: +${(warmStartE / Math.max(1, nw)).toFixed(2)}`);
}
