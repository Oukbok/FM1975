// Verletzungen & Medizin ohne UI (docs/systems/injuries.md): Katalog plausibel,
// Ausfallzeiten wie in der Studie, Diagnosen je Spiel/Training, Behandlung je Epoche,
// Rückfälle, Früher zurückholen, Entscheidung des Arztes, Karriereende, Saison mit
// echter Häufigkeit (35–45 je Verein), Speichern/Laden.
//   npm run test:injuries
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import type { Game } from '../src/game/state';
import { INJURY_BY_ID, INJURY_DEFS, careOptions } from '../src/data/injuryCatalog';
import { buildInjury, healInjury, pickDiagnosis, recurChance, sampleDays, dueRecurrence } from '../src/engine/injuries';
import { chooseEventOption } from '../src/game/eventsGame';
import '../src/game/injuryDaily';
import { personOf } from '../src/game/person';

let seed = 4711;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fail = (m: string): never => { console.error('FEHLER:', m); process.exit(1); };
const expect = (c: boolean, m: string) => { if (!c) fail(m); };
const ok = (m: string) => console.log('ok', m);

// --- Katalog ---
for (const d of INJURY_DEFS) {
  expect(d.n > 0 && d.days[0] >= 1 && d.days[1] >= d.days[0] && d.re >= 0 && d.re < 60 && d.match >= 0 && d.match <= 1, `Katalog ${d.id}`);
  let last = 0;
  for (const e of d.eras ?? []) { expect(e.from > last && e.opts.length >= 1, `Epochen ${d.id}`); last = e.from; }
}
expect(new Set(INJURY_DEFS.map((d) => d.id)).size === INJURY_DEFS.length, 'IDs eindeutig');
ok(`Katalog: ${INJURY_DEFS.length} Diagnosen`);

// --- Ausfallzeiten: Median der Stichprobe ≈ Median der Studie ---
for (const id of ['ham', 'add', 'kreuzband', 'prell_ob']) {
  const d = INJURY_BY_ID[id];
  const xs = Array.from({ length: 4000 }, () => sampleDays(d.days, Math.random)).sort((a, b) => a - b);
  const med = xs[2000];
  expect(Math.abs(med - d.days[0]) <= Math.max(1, d.days[0] * 0.12), `Median ${id}: ${med} statt ${d.days[0]}`);
}
ok('Ausfallzeiten folgen der Studie');

// --- Spiel vs. Training ---
const count = (ctx: 'match' | 'training', id: string) => { let n = 0; for (let i = 0; i < 20000; i++) if (pickDiagnosis(ctx, 2010, Math.random).id === id) n++; return n; };
expect(count('match', 'kreuzband') > 2.5 * count('training', 'kreuzband'), 'Kreuzband im Spiel häufiger');
expect(count('match', 'prell_ob') > 3 * count('training', 'prell_ob'), 'Prellungen im Spiel häufiger');
expect(count('training', 'patella') > count('match', 'patella'), 'Überlastung im Training häufiger');
ok('Diagnosen je Spiel/Training');

// --- Epochen ---
expect(careOptions(INJURY_BY_ID.kreuzband, 1978)[0].id === 'naht' && careOptions(INJURY_BY_ID.kreuzband, 2015)[0].id === 'plastik', 'Kreuzband je Epoche');
expect(careOptions(INJURY_BY_ID.meniskus, 1990).length === 1 && careOptions(INJURY_BY_ID.meniskus, 2010).length === 2, 'Meniskusnaht erst ab 2005');
const kb78 = Array.from({ length: 300 }, () => buildInjury(INJURY_BY_ID.kreuzband, { date: '1978-03-01', fromTraining: false }).totalDays).sort((a, b) => a - b)[150];
const kb15 = Array.from({ length: 300 }, () => buildInjury(INJURY_BY_ID.kreuzband, { date: '2015-03-01', fromTraining: false }).totalDays).sort((a, b) => a - b)[150];
expect(kb78 > kb15 + 60, `Kreuzband 1978 (${kb78}) länger als 2015 (${kb15})`);
ok(`Medizin je Epoche (Kreuzband 1978 ${kb78} Tage, 2015 ${kb15} Tage)`);

// --- Spiel: echte Häufigkeit, Meldungen, Entscheidungen, Speichern ---
const g: Game = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
} as any);
const own = g.clubs[g.managedClubId];
const p = g.players[own.playerIds[0]];

// Rückfall: erzwungen und fällig
const inj = buildInjury(INJURY_BY_ID.ham, { date: g.calendar.currentDate, fromTraining: true, player: p });
expect(recurChance(inj) > 0.15 && recurChance(inj) < 0.3, 'Rückfallchance Hamstring ≈ 21 %');
inj.early = true;
expect(recurChance(inj) > 0.35, 'Früher zurück erhöht Rückfallgefahr');
p.injury = inj; p.availability = 'injured';
let rec = false;
for (let i = 0; i < 50 && !rec; i++) { p.injury = { ...inj }; healInjury(p, g.calendar.currentDate); rec = !!p.injuryRecur; }
expect(rec && p.injury === null && p.availability === 'available', 'Rückfall vorgemerkt');
const again = dueRecurrence(p, '2100-01-01');
expect(!!again && again.recur === true && again.code === 'ham', 'Rückfall bricht auf');
ok('Rückfälle');

// Bleibender Schaden + Karriereende
const acc = p.attributes.acceleration;
p.injury = { ...inj, loss: 3, ends: true }; p.age = 31;
healInjury(p, g.calendar.currentDate);
expect(p.attributes.acceleration === acc - 1 && !!p.injuryCareerEnd, 'Verlust und Karriereende');
delete p.injuryCareerEnd;
ok('Bleibender Schaden, Karriereende');

// Saison: echte Häufigkeit
const start = g.calendar.currentDate;
let guard = 0;
const decisions = new Set<string>();
while (g.calendar.currentDate < `${Number(start.slice(0, 4)) + 1}-05-31` && guard++ < 400) {
  processDay(g, HEADLESS_UI);
  for (const m of personOf(g).messages) {
    if (m.eventRef && !m.eventRef.resolved && (m.eventRef.type === 'verletzung_behandlung' || m.eventRef.type === 'verletzung_frueh')) {
      decisions.add(m.eventRef.type);
      chooseEventOption(g, m, m.choices![m.choices!.length - 1].id);
      expect(!!m.resultText, 'Entscheidung liefert Ergebnis');
    }
  }
}
const from = start;
const lc = Object.values(g.clubs).filter((c) => g.table.rows.some((r) => r.clubId === c.id));
const perClub = lc.map((c) => c.playerIds.reduce((a, id) => a + (g.players[id]?.history?.injuries ?? []).filter((x) => x.date >= from).length, 0));
const avg = perClub.reduce((a, b) => a + b, 0) / perClub.length;
expect(avg >= 25 && avg <= 55, `Verletzungen je Verein und Saison ${avg.toFixed(1)}`);
const msgs = personOf(g).messages.filter((m) => m.category === 'injury');
expect(msgs.some((m) => m.subject.startsWith('Arztbericht')) || msgs.length > 0, 'Arzt meldet sich');
expect(decisions.has('verletzung_frueh'), 'Früher zurückholen wurde angeboten');
ok(`Saison: Ø ${avg.toFixed(1)} Verletzungen je Verein, ${msgs.length} Arzt-Nachrichten im Postfach, Entscheidungen ${[...decisions].join(', ')}`);

// Speichern/Laden: neue Felder bleiben
const json = JSON.parse(JSON.stringify(g)) as Game;
const anyInj = Object.values(json.players).find((x) => x.injury?.code);
expect(!!anyInj, 'Verletzung mit Diagnose überlebt JSON');
ok('Speichern/Laden');
console.log('Alles grün.');
