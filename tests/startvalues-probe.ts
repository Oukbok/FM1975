// =============================================================================
// Startwerte nach Alter und Talent (Wunsch Pascal 12/2026): Messung beim Spielstart
// in mehreren Startjahren und Vergleich mit einem lange gelaufenen Spiel.
//   node scripts/run-ts.mjs tests/startvalues-probe.ts [jahre=1975,1990,2005,2026]
//   REF=public/saves/test-50-jahre.txt …   zusätzlich die Verteilung im laufenden Spiel
//   LEG=1 …                                Starspieler einzeln (Alter, Sterne, Stärke, Körper/Kopf)
// Je Startjahr: Liga des eigenen Vereins nach Altersgruppen (Anzahl, Ø Stärke, Stärke/Potenzial,
// Körper − Kopf), Torhüter getrennt, Weltspieler (Ø Stärke/Potenzial je Alter), Ligastärke
// (Ø, Top 10, Spieler ≥ 85), Weltspitze (Top 100 aller Spieler).
// =============================================================================
import { readFileSync } from 'node:fs';
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { legendIds, starKeyOf, defOfKey } from '../src/game/legendsGame';
import { truePotential } from '../src/engine/development';
import { WP_FIELD as W } from '../src/game/worldPool';
import { decompressFromUTF16 } from 'lz-string';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';

let seed = Number(process.env.SEED ?? 1975);
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const YEARS = (process.argv[2] ?? '1975,1990,2005,2026').split(',').map(Number);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : '  – ');
const BODY = ['speed', 'acceleration', 'stamina', 'jumping', 'agility'] as const;
const MIND = ['decisions', 'positioning', 'vision', 'composure', 'interceptions', 'concentration', 'offTheBall'] as const;
const GK_BODY = ['reflexes', 'agility', 'jumping', 'speed'] as const;
const GK_MIND = ['communication', 'decisions', 'positioning', 'composure', 'concentration'] as const;
const at = (p: Player, ks: readonly string[]) => avg(ks.map((k) => (p.attributes as unknown as Record<string, number>)[k] ?? 0));
const BUCKETS: [string, number, number][] = [['17–20', 0, 20], ['21–23', 21, 23], ['24–27', 24, 27], ['28–30', 28, 30], ['31–33', 31, 33], ['34+', 34, 99]];

function table(label: string, ps: Player[], potOf: (p: Player) => number) {
  console.log(`  ${label}`);
  console.log('    Alter   Anz.  Ø Stärke  Stärke/Pot.  Körper−Kopf');
  for (const [n, lo, hi] of BUCKETS) {
    const xs = ps.filter((p) => p.age >= lo && p.age <= hi);
    const gk = xs[0]?.naturalPosition === 'TW';
    console.log(`    ${n.padEnd(6)} ${String(xs.length).padStart(5)}  ${f1(avg(xs.map((p) => p.overall))).padStart(8)}  ${f1(avg(xs.map((p) => p.overall / Math.max(1, potOf(p)) * 100))).padStart(9)} %  ${f1(avg(xs.map((p) => gk ? at(p, GK_BODY) - at(p, GK_MIND) : at(p, BODY) - at(p, MIND)))).padStart(9)}`);
  }
}

function strength(label: string, g: Game) {
  const ps = leagueClubs(g).flatMap((c) => c.playerIds.map((id) => g.players[id]).filter(Boolean)) as Player[];
  const ov = ps.map((p) => p.overall).sort((a, b) => b - a);
  const world = [...Object.values(g.players).filter((p) => !p.isYouth).map((p) => p.overall), ...(g.worldPool?.p ?? []).filter((w) => !w[W.youth]).map((w) => w[W.ov])].sort((a, b) => b - a);
  console.log(`  ${label} Liga Ø ${f1(avg(ov))} | Top10 ${f1(avg(ov.slice(0, 10)))} | ≥85: ${ov.filter((o) => o >= 85).length} | Welt Top10 ${f1(avg(world.slice(0, 10)))} Top100 ${f1(avg(world.slice(0, 100)))} Top1000 ${f1(avg(world.slice(0, 1000)))}`);
  return ps;
}

function report(label: string, g: Game) {
  const ps = strength(label, g);
  table('Feldspieler (Liga)', ps.filter((p) => p.naturalPosition !== 'TW'), truePotential);
  table('Torhüter (Liga)', ps.filter((p) => p.naturalPosition === 'TW'), truePotential);
  const year = Number(g.season.slice(0, 4));
  const rows = (g.worldPool?.p ?? []).filter((w) => !w[W.youth]);
  console.log('  Weltspieler   Alter  Anz.  Ø Stärke  Stärke/Pot. (nur ≥ 70)');
  for (const [n, lo, hi] of BUCKETS) {
    const xs = rows.filter((w) => year - w[W.born] >= lo && year - w[W.born] <= hi && w[W.ov] >= 70);
    console.log(`                ${n.padEnd(6)} ${String(xs.length).padStart(5)}  ${f1(avg(xs.map((w) => w[W.ov]))).padStart(8)}  ${f1(avg(xs.map((w) => w[W.ov] / w[W.pot] * 100))).padStart(9)} %`);
  }
  if (process.env.LEG) {
    const list: string[] = [];
    for (const id of legendIds(g)) {
      const key = starKeyOf(g, id)!;
      const def = defOfKey(g, key);
      const p = g.players[id];
      const w = p ? undefined : g.worldPool?.p.find((x) => x[W.id] === id);
      if (!def || (!p && !w)) continue;
      const age = p ? p.age : year - w![W.born];
      if (age < 19) continue;
      const ov = p ? p.overall : w![W.ov];
      const pot = p ? truePotential(p) : w![W.pot];
      const extra = p ? (p.naturalPosition === 'TW' ? ` Körper ${f1(at(p, GK_BODY))} Kopf ${f1(at(p, GK_MIND))}` : ` Körper ${f1(at(p, BODY))} Kopf ${f1(at(p, MIND))}`) : '';
      list.push(`${String(age).padStart(3)} ${def.pos.padEnd(3)} ${String(def.stars ?? '').padEnd(3)}★ Pot ${pot} Stärke ${ov}${extra}  ${def.firstName} ${def.lastName}${p ? '' : ' (Welt)'}`);
    }
    list.sort();
    console.log(`  Starspieler ab 19 (${list.length}):`);
    for (const l of list) console.log('   ', l);
  }
}

for (const y of YEARS) {
  const g = createNewGame({
    managedClubId: 'fra', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 0, startYear: y, legends: true,
  } as any);
  console.log(`\n=== Spielstart ${y} ===`);
  report(`Start ${y}:`, g);
}

if (process.env.REF) {
  const raw = readFileSync(process.env.REF, 'utf8');
  const d = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const g = (d.game ?? d.state ?? d) as Game;
  console.log(`\n=== Laufendes Spiel ${process.env.REF} (${g.season}) ===`);
  report('laufend:', g);
}
