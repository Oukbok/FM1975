// Form eines Vereins = letzte 5 Ergebnisse aus allen Wettbewerben, überall gleich
// (Zentrale „Nächstes Spiel“, Vereinsprofil, Vorschau „Nächstes Spiel“). Aufruf: node scripts/run-ts.mjs tests/form-test.ts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { setDisplayYear } from '../src/ui/format';
import type { Game } from '../src/game/state';
import { buildClubProfile, recentForm } from '../src/game/clubProfile';
import { ownGames } from '../src/views/office/dash/data';

let fails = 0, checks = 0;
const ok = (c: unknown, msg: string) => { checks++; if (!c) { fails++; console.error('FEHLER:', msg); } };

function load(f: string): Game {
  const raw = readFileSync(f, 'utf8');
  const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
  prepareLoadedGame(g);
  setDisplayYear(Number(g.calendar.currentDate.slice(0, 4)));
  return g;
}

const saves = process.env.SAVE ? [process.env.SAVE] : ['public/saves/test-10-jahre.txt', 'public/saves/test-25-jahre.txt', 'public/saves/test-50-jahre.txt'];
for (const f of saves) {
  const g = load(f);
  const today = g.calendar.currentDate;
  const games = ownGames(g);
  const next = games.find((x) => x.gf == null && x.date >= today);
  const played = games.filter((x) => x.gf != null);
  // Eigene Form = letzte fünf eigene Spiele aller Wettbewerbe (Zentrale kennt sie vollständig).
  const want = played.slice(-5).map((x) => (x.gf! > x.ga! ? 'W' : x.gf! < x.ga! ? 'L' : 'D'));
  ok(JSON.stringify(recentForm(g, g.managedClubId)) === JSON.stringify(want), `${f}: eigene Form ${recentForm(g, g.managedClubId)} ≠ ${want}`);
  // Gegner aller eigenen Spiele (auch Europapokal) und die Vereine der eigenen Liga: Profil = Zentrale.
  const ids = new Set<string>([...games.map((x) => x.opp), ...g.table.rows.map((r) => r.clubId)]);
  let empty = 0;
  for (const id of ids) {
    const a = recentForm(g, id), b = buildClubProfile(g, id).form ?? [];
    ok(JSON.stringify(a) === JSON.stringify(b), `${f}: ${id} Zentrale ${a} ≠ Profil ${b}`);
    if (!a.length) empty++;
  }
  const nf = next ? recentForm(g, next.opp) : [];
  console.log(`${f} (${today}): nächster Gegner ${next?.opp ?? '–'} (${next?.comp ?? '–'}) Form ${nf.join(' ') || '–'} · ${ids.size} Vereine, ohne Form ${empty}`);
  if (next) ok(nf.length > 0, `${f}: nächster Gegner ${next.opp} ohne Form`);
}
console.log(`\nform-test: ${checks - fails}/${checks} ok`);
if (fails) process.exit(1);
