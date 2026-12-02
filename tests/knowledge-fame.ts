// Messung Bekanntheit fremder Spieler je Epoche (Wunsch Pascal: international bekannte Spieler sehr
// bekannt, Spieler kleiner Auslandsvereine wenig): Verteilung der Kenntnis für die Top 50 der Welt,
// Spieler von Europapokal-Teilnehmern und den Rest (fremde Erwachsene außerhalb der eigenen Liga).
//   node scripts/run-ts.mjs tests/knowledge-fame.ts [vorlage …]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { createNewGame } from '../src/game/newGame';
import { knowCtx, knowledge, poolRows, type PoolRow } from '../src/game/playerPool';
import type { Game } from '../src/game/state';

function load(f: string): Game {
  const raw = readFileSync(f, 'utf8');
  const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
  prepareLoadedGame(g);
  return g;
}
const files = process.argv.slice(2).length ? process.argv.slice(2) : ['neu-1975', 'public/saves/test-10-jahre.txt', 'public/saves/test-10-jahre.txt', 'public/saves/test-25-jahre.txt', 'public/saves/test-25-jahre.txt', 'public/saves/test-50-jahre.txt'];
const stat = (ks: number[]) => {
  const s = [...ks].sort((a, b) => a - b);
  const q = (x: number) => s[Math.min(s.length - 1, Math.floor(x * s.length))] ?? 0;
  const mean = s.reduce((a, b) => a + b, 0) / Math.max(1, s.length);
  return `n ${String(s.length).padStart(5)} · Ø ${mean.toFixed(2)} · Median ${q(0.5).toFixed(2)} · 10 % ${q(0.1).toFixed(2)} · ≥ 0,9 ${(100 * s.filter((k) => k >= 0.9).length / Math.max(1, s.length)).toFixed(0).padStart(3)} %`;
};
for (const f of files) {
  const g = f === 'neu-1975'
    ? createNewGame({ managedClubId: 'fra', manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any } as any)
    : load(f);
  const ctx = knowCtx(g);
  const own = new Set((g.table?.rows ?? []).map((r) => r.clubId));
  const adults = poolRows(g).rows.filter((r) => !r.youth && r.clubId !== g.managedClubId);
  const top = new Set([...adults].sort((a, b) => b.ov - a.ov).slice(0, 50).map((r) => r.id));
  const euroIds = new Set(Object.values(g.euroCups ?? {}).flatMap((c) => (c ? c.participantIds : [])));
  const groups: Record<string, PoolRow[]> = { 'Top 50 der Welt': [], 'Europapokal-Teilnehmer': [], 'eigene Liga': [], 'Rest (Ausland/andere)': [] };
  for (const r of adults) {
    if (top.has(r.id)) groups['Top 50 der Welt'].push(r);
    else if (euroIds.has(r.clubId)) groups['Europapokal-Teilnehmer'].push(r);
    else if (own.has(r.clubId)) groups['eigene Liga'].push(r);
    else groups['Rest (Ausland/andere)'].push(r);
  }
  console.log(`\n== ${f} (${g.calendar.currentDate})`);
  for (const [name, rs] of Object.entries(groups)) console.log(`  ${name.padEnd(24)} ${stat(rs.map((r) => knowledge(ctx, r)))}`);
  const stars = [...adults].sort((a, b) => b.ov - a.ov).slice(0, 5);
  for (const r of stars) console.log(`    ${r.name.padEnd(26)} ${r.ov} ${r.country.padEnd(12)} k ${knowledge(ctx, r).toFixed(2)}`);
}
