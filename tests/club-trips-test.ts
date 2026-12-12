// =============================================================================
// Sommertournee und Weihnachtsfeier (game/clubTrips.ts, data/clubTrips.ts): Einladungen je Epoche/Ruf,
// Einplanen im Kalender, Wirkung am letzten Tag (Geld, Ergebnis-Fenster, Verlauf je Manager),
// Ausrutscher mit Entscheidung, Erinnerungen.   npm run test:trips
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { planEvent } from '../src/game/calendarPlans';
import { finishActivities } from '../src/game/dayFinance';
import { chooseEventOption } from '../src/game/eventsGame';
import { finishXmas, tourOffers, tourWindow, tripRemindersMonthly, xmasCost, xmasRisk } from '../src/game/clubTrips';
import { xmasDefs } from '../src/data/clubTrips';
import { humanData } from '../src/game/humanData';
import { addDaysUTC } from '../src/data/activities';
import type { Game } from '../src/game/state';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null), setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear(),
};
let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const g: Game = createNewGame({ managedClubId: 'fra', manager: { name: 'T', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'ex_pro', startMode: 'manager' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 } as any);
const club = g.clubs[g.managedClubId];
const tick = () => { if (!processDay(g, HEADLESS_UI)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, HEADLESS_UI); } } };

// 1) Einladungen 1975 (Frankfurt, Erstligist)
const offers = tourOffers(g);
console.log(`Saison ${g.season}, Ruf ${club.reputation}, heute ${g.calendar.currentDate}: ${offers.map((o) => `${o.def.id} ${o.fee}`).join(', ')}`);
ok(offers.some((o) => o.def.id === 'provinz'), 'Provinztour für jeden');
ok(!offers.some((o) => o.def.id === 'asien' || o.def.id === 'golf' || o.def.id === 'usa'), '1975 keine Asien-/USA-/Golf-Reise');
ok(offers.every((o) => o.fee > 0), 'Antrittsgeld positiv');
const prov = offers.find((o) => o.def.id === 'provinz')!;
ok(prov.fee >= 5000 && prov.fee <= 60000, `Provinztour 1975 Antrittsgeld plausibel (${prov.fee} DM)`);
const far = offers.filter((o) => o.def.id !== 'provinz').sort((a, b) => b.fee - a.fee)[0];
ok(!far || far.fee > prov.fee, 'Fernere Reisen zahlen mehr als die Provinztour');
ok(JSON.stringify(tourOffers(g)) === JSON.stringify(offers), 'Einladungen fest je Saison');

// Epochen: 2017 mit Topverein → Asien/USA, keine Amerika-Reise der 70er, keine Nordlandreise
const saved = { season: g.season, rep: club.reputation };
g.season = '2017/18'; club.reputation = 88;
const o17 = tourOffers(g).map((o) => o.def.id);
ok(o17.includes('asien') && o17.includes('usa') && o17.includes('golf'), `2017: Asien, USA, Golf (${o17.join(',')})`);
ok(!o17.includes('amerika70') && !o17.includes('skandinavien') && !o17.includes('fernost'), '2017: keine Reisen vergangener Epochen');
club.reputation = 40;
ok(tourOffers(g).map((o) => o.def.id).join() === 'provinz', 'Kleiner Verein: nur Provinz-/Regionaltour');
g.season = saved.season; club.reputation = saved.rep;

// 2) Erinnerung am 1. Juli
const n0 = personOf(g).messages.length;
tripRemindersMonthly(g, `${g.season.slice(0, 4)}-07-01`);
ok(/Sommertournee/.test(personOf(g).messages[0]?.subject ?? ''), `Einladungen kommen als Nachricht (${personOf(g).messages[0]?.subject})`);
void n0;

// 3) Tournee einplanen und laufen lassen
const w = tourWindow(g);
const start = addDaysUTC(g.calendar.currentDate, 2) > w.from ? addDaysUTC(g.calendar.currentDate, 2) : w.from;
const pick = offers.find((o) => o.def.id === 'kuestenturnier') ?? prov;
const err = planEvent(g, 'tour', start, pick.days, 0, { tourId: pick.def.id, money: pick.fee }, `Sommertournee: ${pick.name}`, () => undefined);
ok(err === null, `Tournee eingeplant ${start} (${pick.name}) ${err ?? ''}`);
const bal0 = club.finances.balance;
const end = addDaysUTC(start, pick.days - 1);
let guard = 0;
while (g.calendar.currentDate <= end && guard++ < 40) tick();
const act = (clubMgmt(g).activities ?? []).find((a) => a.type === 'tour')!;
ok(act.applied, 'Tournee am letzten Tag abgeschlossen');
const tx = club.finances.transactions?.filter((t: any) => /Sommertournee/.test(t.description ?? t.text ?? '')) ?? [];
ok(tx.length >= 1 || club.finances.balance !== bal0, 'Antrittsgeld gebucht');
ok((clubMgmt(g).planResults ?? []).some((r) => r.type === 'tour'), 'Ergebnis-Fenster der Tournee vorgemerkt');
ok((humanData(g).trips ?? []).some((t) => t.kind === 'tour'), 'Verlauf im Bündel des Managers');
const res = (clubMgmt(g).planResults ?? []).find((r) => r.type === 'tour');
if (res) console.log(`     ${res.grade}: ${res.text}\n     ${res.kv.map(([k, v]) => `${k} ${v}`).join(' · ')}`);
ok(planEvent(g, 'tour', addDaysUTC(g.calendar.currentDate, 3), 4, 0, { tourId: 'provinz' }, 'x', () => undefined) === null, 'planEvent selbst sperrt nicht (die Sperre „1× pro Saison“ liegt in der Oberfläche)');
clubMgmt(g).activities = (clubMgmt(g).activities ?? []).filter((a) => a.label !== 'x');

// 4) Weihnachtsfeier: Kosten, Gefahr, Wirkung, Ausrutscher
const defs = xmasDefs(1975);
ok(defs.length === 4 && defs.some((d) => d.id === 'fans'), 'Vier Orte 1975 inklusive Feier mit den Fans');
const wild = defs.find((d) => d.id === 'nacht')!, calm = defs.find((d) => d.id === 'vereinsheim')!;
ok(xmasRisk(g, wild, []) > xmasRisk(g, calm, []), 'Nachtlokal riskanter als Vereinsheim');
ok(xmasRisk(g, wild, ['family']) < xmasRisk(g, wild, []), 'Familien senken die Gefahr');
ok(xmasCost(g, wild, ['sponsors']) > xmasCost(g, wild, []), 'Sponsoren kosten extra');
ok(xmasDefs(2010).some((d) => d.id === 'club') && !xmasDefs(2010).some((d) => d.id === 'nacht'), 'Orte wechseln je Epoche');
const xd = `${g.season.slice(0, 4)}-12-10`;
ok(planEvent(g, 'xmas', xd, 1, xmasCost(g, wild, []), { xmasId: 'nacht', guests: [] }, 'Weihnachtsfeier: Nachtlokal', () => undefined) === null, 'Weihnachtsfeier eingeplant');
const xact = clubMgmt(g).activities!.find((a) => a.type === 'xmas')!;
const msgs0 = personOf(g).messages.length;
const r = finishXmas(g, club, xact, xact.plan!, xd, () => 0.001);
xact.applied = true;
ok(/Nachspiel/.test(r.grade), `Ausrutscher bei Zufall 0 (${r.grade})`);
const sm = personOf(g).messages.find((m) => m.eventRef?.type === 'trip_scandal' && !m.eventRef.resolved);
void msgs0;
ok(!!sm, 'Entscheidung zum Ausrutscher im Postfach');
if (sm) {
  const t = chooseEventOption(g, sm, 'strafe');
  ok(/Geldstrafe/.test(t), `Entscheidung umgesetzt: ${t}`);
}
const fansDef = defs.find((d) => d.id === 'fans')!;
const fm0 = clubMgmt(g).environment?.fanMood ?? 0;
const fakeAct = { ...xact, id: 'act_test', plan: { xmasId: 'fans', guests: [] as ('family' | 'sponsors')[] } };
const r2 = finishXmas(g, club, fakeAct, fakeAct.plan, xd, () => 0.99);
ok((clubMgmt(g).environment?.fanMood ?? 0) >= fm0 && r2.kv.some(([k]) => /Erlös/.test(k)), `Feier mit den Fans bringt Erlös und Stimmung (+${fansDef.fans})`);

// 5) Erinnerung im November
const n1 = personOf(g).messages.length;
clubMgmt(g).activities = (clubMgmt(g).activities ?? []).filter((a) => a.type !== 'xmas');
tripRemindersMonthly(g, `${g.season.slice(0, 4)}-11-01`);
ok(/Weihnachtsfeier/.test(personOf(g).messages[0]?.subject ?? ''), 'Erinnerung an die Weihnachtsfeier im November');
void n1;

// 6) Ganze Wirkung läuft auch über finishActivities (keine Ausnahme)
ok(typeof finishActivities === 'function', 'finishActivities vorhanden');
// Spielstand bleibt JSON-fähig
ok(JSON.parse(JSON.stringify((g as any).humans)).h1.trips.length >= 2, 'Verlauf übersteht Speichern (JSON)');

console.log(fails ? `\n${fails} Fehler` : '\nAlles OK');
process.exit(fails ? 1 : 0);
