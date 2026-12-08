// Entwicklungsmodell 12/2026 ohne UI: Training wirkt wöchentlich direkt auf die Werte
// (engine/attrTraining.ts), die Auf-/Abwertungsrunden (Winter 02.01., Saison nach allen
// regulären Vereinsspielen) zeigen nur Ereignisse (engine/ratingEvents.ts).
//   npm run test:ratings
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import type { RatingResult } from '../src/engine/development';
import { migrateDevModel, regularCompsOpen } from '../src/game/ratingRounds';
import { ATTRIBUTE_LABELS_DE, type Player } from '../src/types';

let seed = 1978;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function fail(msg: string): never { console.error('FEHLER:', msg); process.exit(1); }
const expect = (cond: unknown, msg: string) => { if (!cond) fail(msg); };

const g = createNewGame({
  managedClubId: 'fra',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
} as any);
if (g.briefing) g.briefing.pending = undefined;
expect(g.devModel === 2, 'Neues Spiel ohne Kennung devModel 2');
const club = g.clubs[g.managedClubId];
const own = () => club.playerIds.map((id) => g.players[id]).filter(Boolean) as Player[];

// Kalender: keine Herbst-Runde, Winter 02.01., Saison-Runde nach dem letzten Ligaspiel.
const rounds = g.calendar.events.filter((e) => e.type === 'rating_update');
expect(rounds.length === 2, `${rounds.length} Bewertungsrunden im Kalender (erwartet 2)`);
expect(!rounds.some((e) => /Herbst/.test(e.description)), 'Herbst-Runde noch im Kalender');
expect(rounds.some((e) => e.date.endsWith('-01-02')), 'Winter-Runde nicht am 02.01.');

const ceremonies: { results: RatingResult[]; anlass: string; date: string; open: boolean }[] = [];
const ui = { ...HEADLESS_UI, onRatingCeremony: (c: { results: RatingResult[]; anlass: string }) => ceremonies.push({ ...c, date: g.calendar.currentDate, open: regularCompsOpen(g, g.calendar.currentDate) }) };

// Wöchentliches Training: Werte und Stärke ändern sich zwischen den Runden.
const startOv = new Map(own().map((p) => [p.id, p.overall]));
let guard = 0;
while (!ceremonies.length && guard++ < 300) processDay(g, ui as any);
expect(ceremonies.length === 1 && ceremonies[0].anlass === 'Winter-Bewertung', `Winter-Runde fehlt (${g.calendar.currentDate})`);
const logged = own().filter((p) => (p.development.tLog ?? []).length > 0).length;
const ovMoved = own().filter((p) => p.overall !== startOv.get(p.id)).length;
console.log(`Bis zur Winter-Runde: ${logged} Spieler mit Wochenprotokoll, ${ovMoved} mit veränderter Stärke`);
expect(logged >= own().length * 0.6, 'Zu wenige Spieler mit wöchentlichen Wertänderungen');
expect(ovMoved >= own().length * 0.3, 'Stärke ändert sich kaum durch das Training');
for (const p of own()) for (const c of p.development.tLog ?? []) {
  expect(Math.abs(c.v) === 1 && ATTRIBUTE_LABELS_DE[c.k], `${p.fullName}: kaputter Protokolleintrag ${JSON.stringify(c)}`);
}
// Fremde Vereine protokollieren nicht.
expect(!Object.values(g.players).some((p) => p.clubId !== g.managedClubId && p.development.tLog?.length), 'Fremde Spieler mit Wochenprotokoll');

// Saison-Runde: erst nach allen regulären Vereinsspielen.
guard = 0;
while (ceremonies.length < 2 && guard++ < 260) processDay(g, ui as any);
expect(ceremonies.length === 2, `Saison-Runde fehlt (${g.calendar.currentDate})`);
expect(ceremonies[1].anlass === 'Saison-Bewertung', `Zweite Runde heißt „${ceremonies[1].anlass}“`);
expect(!ceremonies[1].open, `Saison-Runde am ${ceremonies[1].date}, obwohl noch Vereinsspiele offen sind`);
console.log(`Saison-Runde am ${ceremonies[1].date}`);

// Runden zeigen nur Ereignisse: höchstens zwei je Spieler, ohne Ereignis keine Änderung.
let withEv = 0;
for (const { results } of ceremonies) for (const r of results) {
  const ev = r.events ?? [];
  expect(ev.length <= 2, `${r.playerName}: ${ev.length} Ereignisse`);
  if (!ev.length) expect(r.change === 0, `${r.playerName}: ${r.change} ohne Ereignis`);
  else withEv++;
  for (const e of ev) {
    expect(e.name && e.why && !/undefined|NaN/.test(e.name + e.why), `${r.playerName}: kaputter Ereignistext`);
    expect(e.chance > 0 && e.chance <= 100, `${r.playerName}: Chance ${e.chance}`);
    for (const [k, o, d] of e.fx) expect(ATTRIBUTE_LABELS_DE[k] && d !== 0 && o > 0, `${r.playerName}: kaputte Wirkung ${k} ${o} ${d}`);
  }
}
console.log(`Ereignisse: ${withEv} Spieler in zwei Runden`);
for (const r of ceremonies[1].results.filter((x) => x.events?.length).slice(0, 6)) {
  console.log(`  ${r.playerName} ${r.oldOverall}→${r.newOverall}: ${r.events!.map((e) => `${e.good ? '+' : '−'} ${e.name} (${e.chance} %)`).join(' | ')}`);
}
expect(withEv >= 3, 'Kaum Ereignisse im eigenen Kader');
expect((g.ratingRounds ?? []).length === 2, 'Bilanz der Runden fehlt');

// Alter Spielstand: offene Herbst-Runde verschwindet, alte Entwicklungspunkte verfallen.
g.devModel = undefined;
g.calendar.events.push({ id: 'herbst-x', date: '2099-11-03', type: 'rating_update', title: 'Leistungsbewertung', description: 'Herbst-Bewertung', processed: false, requiresAction: true });
own()[0].development.devPoints = 3.2;
migrateDevModel(g);
expect(!g.calendar.events.some((e) => e.id === 'herbst-x'), 'Herbst-Runde nach der Umstellung noch da');
expect(own()[0].development.devPoints === 0, 'Alte Entwicklungspunkte nicht verfallen');
expect(g.devModel === 2, 'Umstellung nicht markiert');
console.log('Bewertungsrunden: alles in Ordnung.');
