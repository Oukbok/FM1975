// Funktionstest Erinnerungsstücke (game/legacy/museum.ts): Nachtrag beim Laden (Test-Vorlage 25 Jahre),
// Idempotenz, Zuschlag aufs Museum, Legenden-Trikot, Titel am Saisonwechsel.
//   node scripts/run-ts.mjs tests/museum-test.ts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { addLegendShirt, collectionPoints, memorabiliaOf, migrateMemorabilia, museumPullOf } from '../src/game/legacy/museum';
import { monthlyItems } from '../src/engine/grounds';
import type { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };

const txt = readFileSync('public/saves/test-25-jahre.txt', 'utf8');
const g = (JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4))! : txt) as { game: Game }).game;
delete (g as { simAutoManage?: boolean }).simAutoManage;
prepareLoadedGame(g);
const club = g.clubs[g.managedClubId];
const items = memorabiliaOf(club);
ok(items.length >= 5, `Nachtrag: ${items.length} Stücke, ${collectionPoints(club)} Wertpunkte`);
for (const x of items.slice(0, 8)) console.log(`  ${x.s} ${x.t} (Wert ${x.v})`);
ok(items.some((x) => x.k === 'trikot'), `Trikots von Legenden: ${items.filter((x) => x.k === 'trikot').length}`);
ok(new Set(items.map((x) => x.id)).size === items.length, 'Keine doppelten Stücke');
const snap = JSON.stringify(club.memorabilia);
migrateMemorabilia(g);
ok(JSON.stringify(club.memorabilia) === snap, 'Nachtrag ist idempotent');
const n = items.length;
addLegendShirt(g, club.id, { id: 'x_test', fullName: 'Test Legende', shirtNumber: 7 }, 320, 86, g.calendar.currentDate, g.season);
addLegendShirt(g, club.id, { id: 'x_test', fullName: 'Test Legende', shirtNumber: 7 }, 320, 86, g.calendar.currentDate, g.season);
ok(memorabiliaOf(club).length === n + 1 && memorabiliaOf(club).at(-1)!.v === 4, 'Legenden-Trikot einmal, Wert 4 bei Weltklasse');
ok(personOf(g).messages.some((m) => m.subject.startsWith('Fürs Museum')), 'Nachricht „Fürs Museum“');

// Zuschlag: Museum mit Sammlung bringt mehr als ohne.
const year = Number(g.calendar.currentDate.slice(0, 4));
const gr = club.grounds ?? { modules: {} } as any;
const had = gr.modules.museum;
gr.modules.museum = { level: 1, condition: 100, builtYear: year, months: 12 };
club.grounds = gr;
const sumMuseum = (c: typeof club) => monthlyItems(c, c.grounds!, Math.max(year, 2004)).filter((i) => i.label.includes('museum') || i.label.includes('Museum')).reduce((s, i) => s + i.amount, 0);
const withC = sumMuseum(club);
const saved = club.memorabilia; club.memorabilia = undefined;
const without = sumMuseum(club);
club.memorabilia = saved;
ok(museumPullOf(club) > 0 && withC > without, `Museum je Monat: ohne Sammlung ${without}, mit ${withC} (+${Math.round(museumPullOf(club) * 100)} %)`);
gr.modules.museum = had;

console.log(fails ? `\n${fails} FEHLER` : '\nAlles OK');
process.exit(fails ? 1 : 0);
