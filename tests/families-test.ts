// Funktionstest Spielerfamilien (game/families.ts): Legende am Karriereende → Sohn
// kommt Jahre später mit 7 in die eigene Jugend, erbt Name/Position/Fuß, Profil-Verweis.
//   node scripts/run-ts.mjs tests/families-test.ts
import { createNewGame } from '../src/game/newGame';
import { archiveRetired } from '../src/game/archive';
import { familiesOf, familiesYearly, appsFor } from '../src/game/families';
import { personOf } from '../src/game/person';

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };

const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const me = g.clubs[g.managedClubId];
const squad = me.playerIds.map((id) => g.players[id]).filter(Boolean);
ok(squad.length > 15, `Kader geladen (${squad.length})`);

// Kurzzeitspieler: keine Legende.
const short = squad[0];
short.history = { ...(short.history ?? {}), stations: [{ season: '1974/75', clubId: me.id, clubName: me.name, appearances: 20, goals: 0, assists: 0, averageRating: 6 }] };
archiveRetired(g, short, '1976-06-30');
ok(!familiesOf(g).kids.some((k) => k.f === short.id), 'Spieler mit 20 Spielen ist keine Legende');

// Zwanzig Legenden: etwa 40 % bekommen einen Sohn.
const legends = squad.slice(1, 21);
for (const p of legends) {
  p.history = { ...(p.history ?? {}), stations: [{ season: '1970/71', clubId: me.id, clubName: me.name, appearances: 180, goals: 12, assists: 0, averageRating: 6.5 }] };
  archiveRetired(g, p, '1977-06-30');
}
ok(appsFor(legends[0], me.id) >= 180, 'Pflichtspiele aus den Stationen gezählt');
const kids = familiesOf(g).kids;
ok(kids.length >= 3 && kids.length <= 16, `Söhne bei ${kids.length} von 20 Legenden`);
ok(personOf(g).messages.some((m) => m.subject.startsWith('Abschied einer Legende')), 'Abschiedsnachricht im Posteingang');
const again = kids.length;
archiveRetired(g, legends[0], '1977-06-30');
ok(familiesOf(g).kids.length === again, 'Kein doppelter Sohn bei erneutem Aufruf');

// Jahre laufen lassen: jeder Sohn kommt mit 7 (spätestens 15) in die Jugend.
for (let y = 1977; y <= 2000; y++) familiesYearly(g, `${y}-07-01`);
const joined = kids.filter((k) => k.id);
ok(joined.length === kids.length, `Alle Söhne in der Jugend angekommen (${joined.length}/${kids.length})`);
for (const k of joined.slice(0, 5)) {
  const p = g.youthPlayers[k.id!] ?? g.players[k.id!];
  if (!p) { ok(false, `Sohn ${k.id} fehlt`); continue; }
  const joinedAge = Number((p.youthJoined ?? '').slice(0, 4)) - k.b;
  ok(p.lastName === k.last && p.father?.id === k.f, `${p.fullName}: Name + Vater ${k.fn}`);
  ok(joinedAge >= 7 && joinedAge <= 15, `${p.fullName}: Eintritt mit ${joinedAge}`);
  ok(p.naturalPosition === k.pos && p.preferredFoot === k.foot, `${p.fullName}: Position ${p.naturalPosition}, Fuß ${p.preferredFoot}`);
  ok(me.youthPlayerIds.includes(p.id), `${p.fullName}: in der eigenen Jugend`);
}
ok(personOf(g).messages.some((m) => m.subject.startsWith('Ein bekannter Name in der Jugend')), 'Nachricht beim Eintritt');

console.log(fails ? `\n${fails} FEHLER` : '\nAlles OK');
process.exit(fails ? 1 : 0);
