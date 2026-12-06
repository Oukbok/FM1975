// =============================================================================
// GOALS=1 in tests/sim.ts: Tore je Spiel über die Jahrzehnte – 1. Liga (volle Match-Engine),
// Landespokal, Europapokal und die großen Auslandsligen (schlankes Poisson-Modell, engine/world.ts).
// Je Wettbewerb und Jahrzehnt: Tore/Spiel, Heimsieg/Remis/Auswärtssieg, 0:0, ≥ 5 Tore, Sieg mit ≥ 4 Toren.
// Vergleichswerte echter Ligen: docs/research/goals-per-game.md.
// =============================================================================
import type { Game } from '../src/game/state';
import { seasonStartYear } from '../src/data/timeline';

interface Acc { n: number; goals: number; hw: number; dr: number; nil: number; five: number; four: number }
const acc = new Map<string, Acc>();
const seenWorld = new Set<string>();
const WORLD = ['England', 'Italien', 'Spanien', 'Frankreich', 'Niederlande'];

function add(comp: string, year: number, h: number | null | undefined, a: number | null | undefined): void {
  if (h == null || a == null) return;
  const key = `${comp}|${Math.floor(year / 10) * 10}`;
  const z = acc.get(key) ?? { n: 0, goals: 0, hw: 0, dr: 0, nil: 0, five: 0, four: 0 };
  z.n++; z.goals += h + a;
  if (h > a) z.hw++; else if (h === a) z.dr++;
  if (h + a === 0) z.nil++;
  if (h + a >= 5) z.five++;
  if (Math.abs(h - a) >= 4) z.four++;
  acc.set(key, z);
}

function cupGoals(comp: string, y: number, cup: any): void {
  if (!cup) return;
  for (const rd of cup.rounds ?? []) {
    for (const gr of rd.groups ?? []) for (const m of gr.matches ?? []) add(comp, y, m.hg, m.ag);
    for (const t of rd.ties ?? []) {
      if (t.legs?.length) { for (const l of t.legs) if (l.played) add(comp, y, l.homeGoals, l.awayGoals); }
      else if (t.played) add(comp, y, t.homeGoals, t.awayGoals);
    }
  }
}

/** Vor `startNextSeason`: 1. Liga, Landespokal, Europapokal der abgelaufenen Saison. */
export function goalsTrack(g: Game): void {
  const y = seasonStartYear(g.season);
  for (const m of g.fixtures) if (m.status === 'finished' && m.result) add('1. Liga', y, m.result.homeGoals, m.result.awayGoals);
  cupGoals('Pokal', y, g.cup);
  const e = g.euroCups;
  if (e) { cupGoals('Europapokal', y, e.ec); cupGoals('Europapokal', y, e.cwc); cupGoals('Europapokal', y, e.uefa); }
  // Auslandsligen: fertige Saisons aus der Welt-Historie (je Saison nur einmal)
  for (const rec of g.world?.history ?? []) {
    if (!rec.divs || seenWorld.has(rec.season)) continue;
    seenWorld.add(rec.season);
    const ry = seasonStartYear(rec.season);
    for (const c of WORLD) {
      const d = rec.divs[c]?.[0];
      if (!d) continue;
      for (let i = 0; i + 1 < d.r.length; i += 2) add(c, ry, parseInt(d.r[i], 36), parseInt(d.r[i + 1], 36));
    }
  }
}

export function goalsSummary(): void {
  const pct = (x: number, n: number) => (x / n * 100).toFixed(1).padStart(5);
  console.log('GOALS Wettbewerb     Jahrzehnt  Spiele  Tore/Sp  Heim%  Remis%  Ausw%  0:0%  ≥5 Tore%  ≥4 Diff%');
  const keys = [...acc.keys()].sort();
  for (const k of keys) {
    const z = acc.get(k)!; const [c, d] = k.split('|');
    console.log(`GOALS ${c.padEnd(15)} ${d}s  ${String(z.n).padStart(6)}  ${(z.goals / z.n).toFixed(2).padStart(7)}  ${pct(z.hw, z.n)}  ${pct(z.dr, z.n)}  ${pct(z.n - z.hw - z.dr, z.n)}  ${pct(z.nil, z.n)}  ${pct(z.five, z.n)}     ${pct(z.four, z.n)}`);
  }
}
