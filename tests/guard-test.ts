// Wer foult den Angreifer? (Wunsch Pascal 12/2026: meist ein Verteidiger, am ehesten der direkte Gegenspieler)
// und Notbremse je Epoche (Doppelbestrafung 1990–2015). node scripts/run-ts.mjs tests/guard-test.ts
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear, sideOf } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { POSITION_GROUPS, type Position } from '../src/types';

let seed = 5;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const clubs = leagueClubs(g, Object.keys(g.leagues)[0]);
let fouls = 0, byDef = 0, direct = 0;
const pens: Record<string, { pens: number; red: number }> = {};
for (const year of [1985, 2000, 2020]) {
  setEraYear(year);
  const k = String(year); pens[k] = { pens: 0, red: 0 };
  for (let i = 0; i < 400; i++) {
    const h = clubs[i % clubs.length], a = clubs[(i * 7 + 3) % clubs.length];
    if (h === a) continue;
    const sim = new MatchSim(h, a, g.players, { year, seed: i * 17 + year, humanClubIds: [] });
    sim.runToEnd();
    const ev = sim.events;
    const posOf = (id?: string): Position | undefined => { for (const t of [sim.home, sim.away]) { const m = t.players.find((x) => x.id === id); if (m) return m.pos; } return undefined; };
    for (let j = 0; j < ev.length; j++) {
      const e = ev[j] as any;
      if (e.kind === 'foul' && e.zone === 'att') {
        const fp = posOf(e.player), vp = posOf(e.other);
        if (!fp || !vp) continue;
        fouls++;
        if (POSITION_GROUPS[fp] === 'DEF') byDef++;
        const sv = sideOf(vp), sf = sideOf(fp);
        if (POSITION_GROUPS[fp] === 'DEF' && (sv === 'C' ? sf === 'C' : sf !== sv && sf !== 'C')) direct++;
        const nx = ev.slice(j + 1, j + 5) as any[];
        if (nx.some((x) => x.kind === 'chance' && x.build === 'elfer')) {
          pens[k].pens++;
          if (nx.some((x) => x.kind === 'card' && x.card === 'red' && x.player === e.player)) pens[k].red++;
        }
      }
    }
  }
}
console.log(`Fouls in Angriffslage ${fouls}: von Verteidigern ${(byDef / fouls * 100).toFixed(0)} %, vom direkten Gegenspieler ${(direct / fouls * 100).toFixed(0)} %`);
for (const [y, v] of Object.entries(pens)) console.log(`${y}: Elfmeter nach Foul ${v.pens}, davon mit Rot ${v.red}`);
if (byDef / fouls < 0.8 || direct / fouls < 0.6) { console.error('FEHLER: Verteidiger/direkter Gegenspieler zu selten'); process.exit(1); }
console.log('Bewacher OK');
