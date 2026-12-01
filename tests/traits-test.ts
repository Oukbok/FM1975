// Merkmale (engine/playerTraits.ts): Verteilung in einer neuen Welt.
//   node scripts/run-ts.mjs tests/traits-test.ts
import { createNewGame } from '../src/game/newGame';
import { traitsOf, type TraitKey } from '../src/engine/playerTraits';

let seed = 7;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const all = Object.values(g.players);
const n = [0, 0, 0, 0];
const per: Partial<Record<TraitKey, number>> = {};
for (const p of all) { const t = traitsOf(p); n[t.length]++; for (const k of t) per[k] = (per[k] ?? 0) + 1; }
const pct = (x: number) => `${Math.round(x / all.length * 100)} %`;
console.log(`Spieler ${all.length}: keins ${pct(n[0])} · eins ${pct(n[1])} · zwei ${pct(n[2])} · drei ${pct(n[3])}`);
console.log(Object.entries(per).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / all.length * 100).toFixed(1)}`).join(' · '));
const none = n[0] / all.length;
if (none < 0.2 || none > 0.42) { console.error('FEHLER: Anteil ohne Merkmal nicht ≈ 30 %'); process.exit(1); }
if (Object.keys(per).length < 20) { console.error('FEHLER: zu wenige Merkmale kommen vor'); process.exit(1); }
console.log('Merkmale OK');
