// Gehalts-Messung an einem Spielstand (siehe tests/simWages.ts):
//   node scripts/run-ts.mjs tests/wage-probe.ts public/saves/test-50-jahre.txt [weitere …]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import type { Game } from '../src/game/state';
import { wageSnapshot } from './simWages';
import { leagueClubs } from '../src/game/seasonMatchday';
import { economyScale, DM_PER_EUR } from '../src/engine/economy';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, get length() { return store.size; }, clear: () => store.clear() };
for (const f of process.argv.slice(2)) {
  const raw = readFileSync(f, 'utf8');
  const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const g = data.game as Game;
  prepareLoadedGame(g);
  console.log(f, g.season, g.calendar.currentDate);
  wageSnapshot(g);
  const y = Number(g.calendar.currentDate.slice(0, 4));
  const k = economyScale(y) / (y > 2001 ? DM_PER_EUR : 1);
  const ps = leagueClubs(g).flatMap((c) => c.playerIds.map((id) => g.players[id]).filter(Boolean));
  ps.sort((a, b) => b.overall - a.overall);
  console.log('  Stärkste 15 der Liga: ' + ps.slice(0, 15).map((p) => `${p.overall}/${(p.contract.weeklyWage * 52 * k / 1e6).toFixed(1)}(${g.clubs[p.clubId]?.shortName})`).join(' '));
  const byOv: Record<number, number[]> = {};
  for (const p of ps) (byOv[Math.floor(p.overall / 5) * 5] ??= []).push(p.contract.weeklyWage * 52 * k / 1e6);
  console.log('  Ø Gehalt je Stärke: ' + Object.entries(byOv).sort((a, b) => +a[0] - +b[0]).map(([o, v]) => `${o}+: ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)} (${v.length})`).join(' | '));
  const cl = leagueClubs(g).map((c) => ({ c, h: c.finances.seasonHistory?.slice(-1)[0] })).sort((a, b) => (b.h?.revenue ?? 0) - (a.h?.revenue ?? 0));
  console.log('  Vereine (Umsatz Mio. | Gehaltsquote | Kader-Gehalt Mio. | ≥85 | Konto Mio.): ' + cl.map(({ c, h }) => `${c.shortName} ${((h?.revenue ?? 0) / (y > 2001 ? DM_PER_EUR : 1) / 1e6).toFixed(0)}|${((h?.wageRatio ?? 0) * 100).toFixed(0)}%|${(c.playerIds.reduce((a, id) => a + (g.players[id]?.contract.weeklyWage ?? 0), 0) * 52 * k / 1e6).toFixed(0)}|${c.playerIds.filter((id) => (g.players[id]?.overall ?? 0) >= 85).length}|${(c.finances.balance / (y > 2001 ? DM_PER_EUR : 1) / 1e6).toFixed(0)}`).join('  '));
}
