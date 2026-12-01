// NINES=1 node scripts/sim.mjs <n>: 99er je Stärke-Band (Konzept Spielerwerte 4.5, engine/attrCaps.ts).
// Ziel nach 20 Saisons: 85+ mind. eine 99 ≤ 15 %, mind. zwei ≤ 3 %, alle Spieler mind. eine 99 < 1 %.
import type { Game, Player } from '../src/types';

const SKIP = new Set(['fitness', 'experience']);

export function ninesLine(g: Game, players: Player[]): string {
  const n99 = (p: Player) => Object.entries(p.attributes).filter(([k, v]) => !SKIP.has(k) && (v as number) >= 99).length;
  const parts: string[] = [];
  for (const [lo, hi] of [[85, 99], [78, 84], [70, 77], [0, 69]]) {
    const b = players.filter((p) => p.overall >= lo && p.overall <= hi);
    if (!b.length) continue;
    const c = b.map(n99);
    const pct = (f: (x: number) => boolean) => Math.round((100 * c.filter(f).length) / b.length);
    parts.push(`${lo}–${hi} n=${b.length}: ≥1×99 ${pct((x) => x >= 1)} % ≥2×99 ${pct((x) => x >= 2)} %`);
  }
  const all = players.length ? Math.round((1000 * players.filter((p) => n99(p) >= 1).length) / players.length) / 10 : 0;
  const top = [...players].sort((a, b) => b.overall - a.overall);
  return `   99ER ${g.season}: ${parts.join(' | ')} | alle ≥1×99 ${all} % | Spitze ${top[0]?.overall ?? '-'} / Nr. 10 ${top[9]?.overall ?? '-'}`;
}
