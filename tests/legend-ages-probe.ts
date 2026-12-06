// =============================================================================
// Starspieler in verschiedenen Startjahren (Wunsch Pascal 12/2026): Stärke und Werte eines
// Eintrags, wenn das Spiel in einem bestimmten Jahr beginnt – über die echte Erzeugung
// (game/legendFactory.ts `makeLegendPro`), je Fall zwanzig Spielstarts (Zufall des Umfelds und
// der Werte), dazu die Stärke nach der alten Rechnung (Höhepunkt bis 29 + 1,5 × Langlebigkeit,
// danach −1,8 je Jahr) zum Vergleich.
//   node scripts/run-ts.mjs tests/legend-ages-probe.ts [json-datei]
// =============================================================================
import { writeFileSync } from 'node:fs';
import { BUILTIN_LEGENDS, type LegendDef } from '../src/data/legends';
import { ageOn, defPotential, legendStrengthAt, makeLegendPro } from '../src/game/legendFactory';
import { youngTop } from '../src/engine/talent';
import type { Player } from '../src/types';

const CASES: [string, number[]][] = [
  ['ronalvo', [2007, 2013, 2018, 2019]],
  ['messini', [2009, 2015, 2020, 2021]],
  ['modrinic', [2007, 2013, 2018, 2019]],
  ['buffari', [2000, 2006, 2011, 2012]],
  ['rummenhoff', [1977, 1983, 1988, 1989]],
  ['brueckenhauer', [1975, 1977, 1979]],
  ['bastelen', [1986, 1992, 1995, 1998]],
];
const FIELD: [string, string[]][] = [
  ['Tempo', ['speed', 'acceleration']], ['Ausdauer', ['stamina']], ['Kraft', ['strength']],
  ['Technik', ['technique', 'dribbling', 'firstTouch']], ['Abschluss', ['shooting']], ['Passen', ['passing']],
  ['Spielverständnis', ['decisions', 'vision', 'interceptions', 'positioning']], ['Ruhe', ['composure']],
];
const KEEPER: [string, string[]][] = [
  ['Reflexe', ['reflexes']], ['Beweglichkeit', ['agility']], ['Sprungkraft', ['jumping']], ['Tempo', ['speed', 'acceleration']],
  ['Hohe Bälle', ['aerialReach']], ['Stellungsspiel', ['positioning']], ['Entscheidungen', ['decisions']], ['Ruhe', ['composure']],
];
const oldStrength = (def: LegendDef, age: number, noise: number) => {
  const pot = defPotential(def);
  const R: Record<number, number> = { 16: 0.68, 17: 0.74, 18: 0.79, 19: 0.84, 20: 0.88, 21: 0.92, 22: 0.95, 23: 0.97, 24: 0.99 };
  const s = age <= 24 ? pot * Math.min(1, (R[Math.max(16, age)] ?? 0.68) + 0.08 * def.maturity) : age <= 29 + 1.5 * def.longevity ? pot - 1 : pot - 1 - (age - 29 - 1.5 * def.longevity) * 1.8;
  return Math.round(Math.max(40, Math.min(pot, Math.min(s, youngTop(age)) - noise * 2.5)));
};
const val = (p: Player, ks: string[]) => Math.round(ks.reduce((a, k) => a + ((p.attributes as unknown as Record<string, number>)[k] ?? 0), 0) / ks.length);

const out: unknown[] = [];
for (const [id, years] of CASES) {
  const def = BUILTIN_LEGENDS.find((d) => d.id === id)!;
  const born = Number(def.birth.slice(0, 4));
  console.log(`\n${def.firstName} ${def.lastName} (${def.pos}, ${def.stars} Sterne, Potenzial ${defPotential(def)}, geboren ${born}, Langlebigkeit ${def.longevity})`);
  for (const y of years) {
    const age = ageOn(def.birth, `${y}-07-01`);
    const ps: Player[] = [];
    for (let s = 0; s < 20; s++) {
      const noise = (s % 10) / 10 + 0.05;
      ps.push(makeLegendPro(def, { clubId: 'probe', date: `${y}-07-01`, salt: `s${s}` }, noise));
    }
    const groups = def.pos === 'TW' ? KEEPER : FIELD;
    const attrs = groups.map(([n, ks]) => [n, Math.round(ps.reduce((a, q) => a + val(q, ks), 0) / ps.length), Math.min(...ps.map((q) => val(q, ks))), Math.max(...ps.map((q) => val(q, ks)))] as const);
    const ovs = ps.map((q) => q.overall);
    const row = { id, name: `${def.firstName} ${def.lastName}`, pos: def.pos, stars: def.stars, pot: defPotential(def), start: y, age, ov: Math.round(ovs.reduce((a, b) => a + b, 0) / ovs.length), ovMin: Math.min(...ovs), ovMax: Math.max(...ovs), old: oldStrength(def, age, 0.5), curve: legendStrengthAt(def, age, 0), attrs };
    out.push(row);
    console.log(`  Start ${y} (${age} J.): Stärke Ø ${row.ov} (20 Starts ${row.ovMin}–${row.ovMax}; alte Rechnung ${row.old}) | ${attrs.map(([n, v, lo, hi]) => `${n} Ø ${v} (${lo}–${hi})`).join(', ')}`);
  }
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
