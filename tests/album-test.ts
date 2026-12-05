// Funktionstest Sammelalbum (game/legacy/album.ts): Nachbau aus den Stationen beim Laden
// (Test-Vorlage 10 Jahre), Kader montags notieren, Lücken ohne Einsatz, Glanzbilder, Seite schließen.
//   node scripts/run-ts.mjs tests/album-test.ts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { albumOf, albumSeasonEnd, albumStats, albumWeekly, glossSlots, migrateAlbum } from '../src/game/legacy/album';
import type { Game } from '../src/game/state';

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };

const txt = readFileSync('public/saves/test-10-jahre.txt', 'utf8');
const g = (JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4))! : txt) as { game: Game }).game;
delete (g as { simAutoManage?: boolean }).simAutoManage;
prepareLoadedGame(g);
const al = albumOf(g);
const seasons = Object.keys(al?.pages ?? {}).filter((s) => s < g.season).sort();
ok(seasons.length >= 8, `Nachbau: ${seasons.length} Seiten (${seasons[0]} … ${seasons[seasons.length - 1]})`);
const st = albumStats(g);
ok(st.got > 100 && st.players > 30, `Sammlung: ${st.got} Bilder, ${st.players} Spieler, ${st.gloss} Glanzbilder`);
for (const s of seasons.slice(0, 3)) {
  const pg = al!.pages[s];
  console.log(`  ${s}: ${pg.cn} · ${pg.lg ?? '?'} · Platz ${pg.rk ?? '?'} · ${pg.cards.length} Bilder · Glanz: ${pg.gloss.map((x) => x.t).join(', ') || '–'}`);
}
ok(seasons.every((s) => al!.pages[s].done && al!.pages[s].rk), 'Alle Seiten abgeschlossen, mit Platz');
const snap = JSON.stringify(al);
migrateAlbum(g);
ok(JSON.stringify(albumOf(g)) === snap, 'Nachbau ist idempotent');

// Laufende Saison: montags Kader, ein Spieler ohne Einsatz bleibt Lücke.
const me = g.clubs[g.managedClubId];
const benchId = me.playerIds.find((id) => g.players[id]);
const bench = g.players[benchId!];
const appsBefore = bench.seasonStats.appearances;
bench.seasonStats.appearances = 0;
const pg0 = albumOf(g)!.pages[g.season];
pg0.cards = pg0.cards.filter((c) => c.i !== bench.id);
albumWeekly(g);
const pg = albumOf(g)!.pages[g.season];
ok(pg && pg.cards.length >= me.playerIds.length - 2, `Laufende Seite ${g.season}: ${pg?.cards.length} Plätze`);
ok(pg.cards.find((c) => c.i === bench.id)?.a === 0, 'Spieler ohne Einsatz = Lücke');
bench.seasonStats.appearances = appsBefore + 3;
albumWeekly(g);
ok((pg.cards.find((c) => c.i === bench.id)?.a ?? 0) > 0, 'Nach Einsatz eingeklebt');
const tier = pg.tier;
albumSeasonEnd(g, g.season, 1);
ok(pg.done === 1, 'Seite am Saisonwechsel geschlossen');
ok(glossSlots(pg).length >= 3, `Glanzbild-Plätze: ${glossSlots(pg).map((x) => `${x.t}${x.got ? ' (erreicht)' : ''}`).join(', ')}`);
void tier;
ok(!!(g as { humans?: Record<string, unknown> }).humans?.h1, 'Album liegt im Bündel des Menschen (game.humans.h1)');

console.log(fails ? `\n${fails} FEHLER` : '\nAlles OK');
process.exit(fails ? 1 : 0);
