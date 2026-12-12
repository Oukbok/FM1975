// =============================================================================
// Nur Nationaltrainer (Wunsch Pascal 30.11.2026): Spielstart ohne Verein, eine volle Saison
// über denselben Tagesablauf wie die Oberfläche im Modus „nur Nationaltrainer“ (DayUi ohne
// onOwnMatchDue – die Spiele des Platzhalter-Vereins laufen im Spieltag mit), Saisonwechsel,
// weitere Tage, Speichern/Laden. Dazu: zwei gleiche Spiele = gleicher Fingerabdruck.
//   node scripts/run-ts.mjs tests/national-only-check.ts [tage-nach-saisonwechsel=40]
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, type DayUi } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { activeJob, nationalJob } from '../src/game/national/nationalJob';
import { isNationalOnly, nationalOnlyKeeps } from '../src/game/national/nationalOnly';
import { buildDayEventsMap } from '../src/shell/CalendarStrip';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { loadGameSync as loadGame, saveGameSync as saveGame } from '../src/engine/save';
import { CalendarEngine } from '../src/engine/calendar';
import type { Game } from '../src/game/state';
import { createHash } from 'node:crypto';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null), setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear(),
};
let seed = 7;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let fails = 0;
const ok = (c: unknown, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
// Wie shell/usePopupQueue.ts im Modus „nur Nationaltrainer“: kein Halt vor eigenen Spielen, keine Shows.
const ui: DayUi = { onOwnMatch() {}, onRatingCeremony() {}, onSeasonEnd() {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };
const mgr = { name: 'Test Tester', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'ex_pro' } as any;
const build = (s: number): Game => { seed = s; return createNewGame({ managedClubId: 'muc', manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, nationalTeam: 'NED', nationalOnly: true } as any); };
const fp = (g: Game) => createHash('sha1').update(JSON.stringify([g.calendar.currentDate, g.table.rows, nationalJob(g)?.record, nationalJob(g)?.trust, personOf(g).messages.length])).digest('hex').slice(0, 12);

const t0 = Date.now();
const g = build(7);
ok(isNationalOnly(g) && (g as any).simAutoManage === true, 'Spielstart: nationalOnly + Platzhalter-Verein bei der KI');
ok(activeJob(g)?.nat === 'NED', `Amt: ${activeJob(g)?.nat}, Vertrag ${activeJob(g)?.untilKey}, Ziel „${activeJob(g)?.goal?.label}“`);
ok(!clubMgmt(g).budget?.pending, 'kein Saisonbudget-Fenster für den Platzhalter-Verein');
ok(personOf(g).messages[0]?.from === 'Verband' && !personOf(g).messages.some((m) => m.from === 'Vereinsvorstand'), `Begrüßung vom Verband: „${personOf(g).messages[0]?.subject}“`);
ok(personOf(g).messages.every((m) => nationalOnlyKeeps(g, m)), `Spielstart ohne Vereinsnachrichten (${personOf(g).messages.map((m) => m.from).join(', ')})`);

// Saison durchspielen: jeder Tag muss weiterlaufen (processDay darf nie dauerhaft anhalten).
let stuck = 0, days = 0, clubMsgDays = 0, clubMsgEx = '';
const clubMsgs = (x: Game) => personOf(x).messages.filter((m) => !nationalOnlyKeeps(x, m) || ['match', 'board', 'training', 'cup', 'contract'].includes(m.category) && m.from !== 'Verband');
while (!CalendarEngine.isSeasonOver(g.calendar) && days < 420) {
  const d = g.calendar.currentDate;
  processDay(g, ui);
  const cm = clubMsgs(g);
  if (cm.length) { clubMsgDays++; clubMsgEx ||= `${cm[0].date} ${cm[0].from}: ${cm[0].subject}`; }
  if (g.calendar.currentDate === d) { if (++stuck > 3) break; } else stuck = 0;
  days++;
}
ok(CalendarEngine.isSeasonOver(g.calendar), `Saison 1 läuft durch: ${days} Tage, ${stuck > 3 ? 'HÄNGT am ' + g.calendar.currentDate : 'kein Halt'}`);
const own = g.fixtures.filter((f) => f.involvesPlayerClub);
ok(own.length > 0 && own.every((f) => f.status === 'finished'), `Spiele des Platzhalter-Vereins im Hintergrund gespielt (${own.filter((f) => f.status === 'finished').length}/${own.length})`);
// Posteingang/Kalender ohne den Platzhalter-Verein (Wunsch Pascal 12/2026).
const left = [...new Set(personOf(g).messages.map((m) => m.from))];
ok(clubMsgDays === 0, `Posteingang ohne Vereinsnachrichten an allen Tagen (${clubMsgDays} Tage mit Vereinsnachricht${clubMsgEx ? ', z. B. ' + clubMsgEx : ''}); Absender: ${left.join(', ')}`);
ok(personOf(g).messages.some((m) => m.from === 'Verband'), 'Verbandsnachrichten bleiben');
const evs = [...buildDayEventsMap(g).values()].flat();
const clubEv = evs.filter((e) => e.kind !== 'Länderspiel' || (e.screen && !['nationalteam', 'nationalteams'].includes(e.screen)));
ok(clubEv.length === 0 && evs.length > 0, `Kalender nur Länderspiele: ${evs.length} Termine, davon Verein ${clubEv.length}${clubEv[0] ? ' (' + clubEv[0].line + ' → ' + clubEv[0].screen + ')' : ''}`);
const rec = nationalJob(g)?.record.total;
ok(rec && rec.p > 0, `Länderspiele verbucht: ${rec?.p} (${rec?.w}-${rec?.d}-${rec?.l}), Vertrauen ${nationalJob(g)?.trust}, Amt ${activeJob(g) ? 'läuft' : 'beendet: ' + nationalJob(g)?.ended?.reason}`);
const nom = personOf(g).messages.filter((m) => m.eventRef?.type === 'nt_nominate');
ok(nom.length > 0 && nom.every((m) => m.eventRef?.resolved), `Nominierungen: ${nom.length}, alle erledigt`);
ok(!g.over, 'kein Spielende');
// Offene Entscheidungen über den Verein würden die Zeit anhalten (shell: pendingDecisions) – es darf keine geben.
const open = personOf(g).messages.filter((m) => m.choices?.length && m.eventRef && !m.eventRef.resolved && !String(m.eventRef.type).startsWith('nt_'));
const allClub = personOf(g).messages.filter((m) => m.choices?.length && !String(m.eventRef?.type ?? '').startsWith('nt_'));
ok(open.length === 0, `keine offenen Vereins-Entscheidungen (${open.length}; Vereins-Entscheidungen insgesamt ${allClub.length}: ${[...new Set(allClub.map((m) => m.eventRef?.type))].join(', ')})`);
const offers = personOf(g).messages.filter((m) => m.eventRef?.type === 'nt_offer');
ok(activeJob(g) || offers.length > 0, `nach Amtsende neues Angebot/Amt: ${activeJob(g) ? 'Amt ' + activeJob(g)!.nat : '–'} (Angebote ${offers.length}: ${offers.map((m) => m.subject.replace('Angebot: Nationaltrainer von ', '')).join(', ')})`);

// Saisonwechsel + weitere Tage
startNextSeason(g);
ok(!g.over && g.season !== '1975/76', `Saisonwechsel → ${g.season}, Platzhalter-Verein ${g.managedClubId}`);
const more = Math.max(10, Number(process.argv[2]) || 40);
for (let i = 0; i < more; i++) processDay(g, ui);
ok(g.calendar.currentDate > `${g.season.slice(0, 4)}-07-${String(Math.min(28, more)).padStart(2, '0')}`, `${more} Tage in der neuen Saison bis ${g.calendar.currentDate}`);
ok(!clubMgmt(g).budget?.pending, `Saisonbudget nicht offen (${clubMgmt(g).budget?.pending ?? 'keins'})`);

// Speichern/Laden
saveGame('no-test', { name: 'n', managerName: 'T', clubName: '-', clubId: g.managedClubId, season: g.season, gameDate: g.calendar.currentDate } as any, g);
const l = loadGame<Game>('no-test')!.game;
prepareLoadedGame(l);
ok(isNationalOnly(l) && (l as any).simAutoManage === true && nationalJob(l)?.nat === nationalJob(g)?.nat, `Laden: Modus und Amt (${nationalJob(l)?.nat}) bleiben`);
for (let i = 0; i < 5; i++) processDay(l, ui);
ok(clubMsgs(l).length === 0, `nach dem Laden keine Vereinsnachrichten (${clubMsgs(l).length})`);
ok(l.calendar.currentDate > g.calendar.currentDate, `nach dem Laden läuft es weiter bis ${l.calendar.currentDate}`);

// Reproduzierbar: zwei gleiche Spiele, 60 Tage
// (nacheinander: Modul-Zustand gehört immer dem zuletzt angelegten Spiel, wie in test:newgame-repro)
const run60 = () => { const x = build(11); for (let i = 0; i < 60; i++) processDay(x, ui); return fp(x); };
const fa = run60(), fb = run60();
ok(fa === fb, `reproduzierbar: ${fa} = ${fb}`);

console.log(`\n${fails ? `${fails} FEHLER` : 'Alles OK'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fails ? 1 : 0);
