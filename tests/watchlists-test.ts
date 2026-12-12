// Beobachtungslisten ohne UI (game/watchlist.ts, Wunsch Pascal: eigene Listen, Spieler verschieben):
// Standardliste immer da, anlegen/umbenennen/löschen mit Grenzen, Verschieben (höchstens eine Liste je
// Spieler, volle Liste), Entfernen, Weltspieler-IDs, Migration des alten `game.watchlist` (verlustfrei,
// idempotent), Lesen ohne Migration, Speichern → Laden.
//   node scripts/run-ts.mjs tests/watchlists-test.ts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import {
  createList, DEFAULT_LIST_ID, deleteList, isWatched, listOf, migrateWatchLists, moveToList, renameList, toggleWatch,
  unwatch, watchIds, watchLists, WATCH_LISTS_MAX, WATCH_MAX, type WatchList,
} from '../src/game/watchlist';
import { marketInfoFor } from '../src/game/marketInfoBox';
import { poolRows } from '../src/game/playerPool';
import { setDisplayYear } from '../src/ui/format';
import type { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

let fails = 0;
const ok = (c: unknown, msg: string) => { if (!c) { fails++; console.error('FEHLER:', msg); } };
const raw = readFileSync('public/saves/test-50-jahre.txt', 'utf8');
const parse = (): Game => JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;

const g0 = parse();
prepareLoadedGame(g0);
setDisplayYear(Number(g0.calendar.currentDate.slice(0, 4)));
const others = Object.values(g0.players).filter((p) => p.clubId && p.clubId !== g0.managedClubId && g0.clubs[p.clubId]).map((p) => p.id);
const world = poolRows(g0).rows.filter((r) => r.kind === 'world').map((r) => r.id);
ok(others.length > 80 && world.length > 10, 'zu wenige Spieler im Testspielstand');

// 1) Alter Spielstand: game.watchlist → Standardliste, Reihenfolge und Weltspieler bleiben.
{
  const g = parse();
  const old = [others[0], world[0], others[1]];
  delete personOf(g).watchLists; personOf(g).watchlist = [...old];
  ok(watchIds(g).join() === [...old].reverse().join(), 'altes Feld wird ohne Migration nicht gelesen');
  ok(!personOf(g).watchLists, 'Lesen hat den Spielstand verändert');
  prepareLoadedGame(g);
  ok(!personOf(g).watchlist, 'altes Feld nicht entfernt');
  ok(personOf(g).watchLists?.length === 1 && personOf(g).watchLists[0].id === DEFAULT_LIST_ID && personOf(g).watchLists[0].ids.join() === old.join(), 'Migration nicht verlustfrei');
  const before = JSON.stringify(personOf(g).watchLists);
  migrateWatchLists(g); prepareLoadedGame(g);
  ok(JSON.stringify(personOf(g).watchLists) === before, 'Migration nicht idempotent');
  ok(isWatched(g, world[0]) && watchIds(g).includes(world[0]), 'Weltspieler geht verloren');
}

// 2) Ohne Feld: nur die leere Standardliste, nichts angelegt.
const g = g0;
delete personOf(g).watchLists; delete personOf(g).watchlist;
ok(watchLists(g).length === 1 && watchLists(g)[0].ids.length === 0 && !personOf(g).watchLists, 'leere Standardliste fehlt');

// 3) Anlegen, Namen, Grenzen.
const a = createList(g, '  Rechte   Seite ') as WatchList;
ok(typeof a === 'object' && a.name === 'Rechte Seite' && a.id === 'w1', 'Liste anlegen');
ok(typeof createList(g, 'rechte seite') === 'string', 'doppelter Name erlaubt');
ok(typeof createList(g, '   ') === 'string', 'leerer Name erlaubt');
const b = createList(g, 'Für den Sommer') as WatchList;
ok(b.id === 'w2', 'laufende ID');
for (let i = watchLists(g).length; i < WATCH_LISTS_MAX; i++) createList(g, `Liste ${i}`);
ok(watchLists(g).length === WATCH_LISTS_MAX && typeof createList(g, 'Zu viel') === 'string', 'Höchstzahl der Listen');
ok(renameList(g, a.id, 'Außen rechts') === null && listOf(g, 'x') === undefined && watchLists(g)[1].name === 'Außen rechts', 'Umbenennen');
ok(renameList(g, a.id, 'Für den Sommer') !== null, 'Umbenennen auf vorhandenen Namen erlaubt');
ok(renameList(g, DEFAULT_LIST_ID, 'Merkliste') === null && renameList(g, DEFAULT_LIST_ID, 'Beobachtet') === null, 'Standardliste umbenennen');

// 4) Beobachten / Verschieben / Entfernen – ein Spieler in höchstens einer Liste.
ok(toggleWatch(g, others[0]) && listOf(g, others[0])?.id === DEFAULT_LIST_ID, 'Beobachten → Standardliste');
ok(moveToList(g, [world[0], others[1]]) === null, 'Gruppe in die Standardliste');
ok(moveToList(g, [others[0], world[0]], a.id) === null, 'Verschieben');
ok(listOf(g, others[0])?.id === a.id && listOf(g, world[0])?.id === a.id && watchIds(g).join() === others[1], 'nach dem Verschieben falsch einsortiert');
ok(watchLists(g).every((l) => new Set(l.ids).size === l.ids.length) && watchLists(g).flatMap((l) => l.ids).length === 3, 'Spieler doppelt');
ok(watchIds(g, a.id)[0] === world[0], 'neueste zuerst');
const m = marketInfoFor(g, world[0]);
ok(m?.watched && m.watchList === 'Außen rechts', 'Spielerinfo kennt die Liste nicht');
unwatch(g, [world[0]]);
ok(!isWatched(g, world[0]) && watchIds(g, a.id).join() === others[0], 'Entfernen');
ok(!toggleWatch(g, others[0]) && !isWatched(g, others[0]), 'Beobachtung beenden über den Knopf');
ok(moveToList(g, ['x'], 'gibtsnicht') !== null, 'unbekannte Liste');

// 5) Volle Liste: Verschieben wird abgelehnt, nichts geht verloren.
ok(moveToList(g, others.slice(10, 10 + WATCH_MAX), b.id) === null && watchIds(g, b.id).length === WATCH_MAX, 'Liste füllen');
const err = moveToList(g, [others[1]], b.id);
ok(typeof err === 'string' && listOf(g, others[1])?.id === DEFAULT_LIST_ID, 'volle Liste nimmt trotzdem auf');
ok(typeof moveToList(g, others.slice(100, 100 + WATCH_MAX + 1), a.id) === 'string' && watchIds(g, a.id).length === 0, 'Gruppe größer als die Liste');
ok(moveToList(g, [others[10]], b.id) === null, 'schon in der Zielliste = kein Fehler');

// 6) Löschen: Standardliste nicht, andere schon (Spieler nicht mehr beobachtet).
ok(deleteList(g, DEFAULT_LIST_ID) !== null, 'Standardliste löschbar');
ok(deleteList(g, b.id) === null && !listById(b.id) && !isWatched(g, others[10]), 'Löschen');
function listById(id: string) { return watchLists(g).find((l) => l.id === id); }
const c = createList(g, 'Neu') as WatchList;
ok(typeof c === 'object' && !watchLists(g).some((l) => l !== c && l.id === c.id), 'ID nach Löschen doppelt');

// 7) Eigene Spieler erscheinen nicht; Speichern → Laden behält alles; Speicher klein.
const mine = g.clubs[g.managedClubId].playerIds[0];
moveToList(g, [mine], c.id);
ok(!watchIds(g, c.id).includes(mine), 'eigener Spieler wird gezeigt');
const copy = JSON.parse(JSON.stringify(g)) as Game;
prepareLoadedGame(copy);
ok(JSON.stringify(personOf(copy).watchLists) === JSON.stringify(personOf(g).watchLists), 'Speichern → Laden verändert die Listen');
const size = JSON.stringify(personOf(g).watchLists).length;
console.log(`   Listen: ${watchLists(g).length}, gespeichert ${size} Zeichen`);

if (fails) { console.error(`${fails} Fehler`); process.exit(1); }
console.log('Beobachtungslisten: alles in Ordnung.');
