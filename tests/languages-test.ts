// Gesprochene Sprachen und Sprachkurs (game/languages.ts):
//   node scripts/run-ts.mjs tests/languages-test.ts
// Prüft: Ausländer lernt Deutsch mit der Zeit, Sprachkurs kostet einmalig und beschleunigt,
// beim Lernen kommt genau eine Nachricht, gelernte Sprache bleibt gespeichert.
import { createNewGame } from '../src/game/newGame';
import { bookLanguageCourse, canBookCourse, languageStatus, languagesWeekly, langYears } from '../src/game/languages';
import { bindHarmony } from '../src/game/harmonyGame';
import { personOf } from '../src/game/person';

let seed = 11;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
bindHarmony(g);
const fail = (m: string) => { console.error('FEHLER: ' + m); process.exit(1); };
const club = g.clubs[g.managedClubId];
const p = g.players[club.playerIds[0]];
// Frisch verpflichteter Niederländer ohne Vorgeschichte
p.nationality = 'NED'; p.history = { ...(p.history ?? {} as any), transfers: [{ date: g.calendar.currentDate } as any], stations: [] } as any;
delete p.languages; delete p.langCourse;
const s0 = languageStatus(g, p);
if (s0.mother !== 'Niederländisch' || s0.learning !== 'Deutsch') fail(`Status falsch: ${JSON.stringify(s0)}`);
if (!canBookCourse(g, p)) fail('Sprachkurs nicht buchbar');
const cash = club.finances.balance;
if (!bookLanguageCourse(g, p)) fail('Buchung fehlgeschlagen');
if (!(club.finances.balance < cash)) fail('Sprachkurs kostet nichts');
if (canBookCourse(g, p)) fail('zweiter Kurs buchbar');
const today = g.calendar.currentDate;
const later = (d: number) => new Date(Date.parse(today + 'T00:00:00Z') + d * 86400000).toISOString().slice(0, 10);
const y1 = langYears(g, p, later(365));
delete p.langCourse; const y0 = langYears(g, p, later(365)); p.langCourse = today;
if (!(y1 > y0 * 1.5)) fail(`Kurs beschleunigt nicht (${y0.toFixed(2)} → ${y1.toFixed(2)})`);
// Wochen vorspulen, bis er Deutsch spricht
const n0 = personOf(g).messages.length;
let week = 0;
for (; week < 52 * 4 && !p.languages?.includes('Deutsch'); week++) languagesWeekly(g, later(week * 7));
if (!p.languages?.includes('Deutsch')) fail('lernt nie Deutsch');
const msgs = personOf(g).messages.length - n0;
if (msgs !== 1) fail(`erwartet 1 Nachricht, bekommen ${msgs}`);
if (p.langCourse) fail('Kurs nach dem Lernen nicht beendet');
if (languageStatus(g, p).learning) fail('lernt nach dem Lernen weiter');
console.log(`Niederländer spricht nach ${week} Wochen (mit Kurs) Deutsch; Nachricht: ${personOf(g).messages[0].subject}`);
// Alte Stände: wer längst spricht, bekommt keine Nachricht
const q = g.players[club.playerIds[1]];
q.nationality = 'ENG'; q.history = { ...(q.history ?? {} as any), transfers: [{ date: '1965-07-01' } as any], stations: [] } as any; delete q.languages;
const m1 = personOf(g).messages.length;
languagesWeekly(g, today);
if (!q.languages?.includes('Deutsch')) fail('Altbestand nicht eingetragen');
if (personOf(g).messages.length !== m1) fail('Altbestand löst Nachricht aus');
console.log('Sprachen OK');
