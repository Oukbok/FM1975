import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { setDisplayYear } from '../src/ui/format';
import type { Game } from '../src/game/state';
import { poolRows, knowCtx } from '../src/game/playerPool';
import { marketInfoRows } from '../src/game/marketView';
import { trueMoney } from '../src/game/knownMoney';
import { poolMarket, poolByValue, clearPoolMarket } from '../src/game/poolMarket';
import { sortRows } from '../src/views/transfers/MarketTable';
function load(f: string): Game {
  const raw = readFileSync(f, 'utf8');
  const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
  prepareLoadedGame(g); setDisplayYear(Number(g.calendar.currentDate.slice(0, 4))); return g;
}
for (const f of ['public/saves/liga1-2025.txt', 'public/saves/test-60-jahre.txt']) {
  const g = load(f);
  const { rows } = poolRows(g);
  const all = rows.filter((r) => r.clubId !== g.managedClubId);
  // gleiche Beträge mit/ohne Vereinsliste
  const ctx = knowCtx(g); ctx.clubs = poolRows(g).clubs;
  let diff = 0;
  for (const r of all.slice(0, 20000)) { const a = trueMoney(g, r), b = trueMoney(g, r, ctx); if (a.wage !== b.wage || a.value !== b.value) diff++; }
  let t = performance.now();
  const info = marketInfoRows(g, all); const tInfo = performance.now() - t;
  t = performance.now(); const s1 = sortRows(all, info, { k: 'value', dir: -1 }); const tSort = performance.now() - t;
  clearPoolMarket();
  t = performance.now(); poolMarket(g); const s2 = poolByValue(g); const tCache = performance.now() - t;
  t = performance.now(); poolMarket(g); poolByValue(g); const tHit = performance.now() - t;
  const same = s1.length === s2.length && s1.every((r, i) => r.id === s2[i].id);
  console.log(`${f}: Zeilen ${all.length}, Abweichung Gehalt ${diff}, marketInfoRows ${tInfo.toFixed(0)} ms, sortRows ${tSort.toFixed(0)} ms, Zwischenspeicher kalt ${tCache.toFixed(0)} ms, Treffer ${tHit.toFixed(1)} ms, Reihenfolge gleich ${same}`);
}
