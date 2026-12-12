// =============================================================================
// Aufgaben an Mitarbeiter (game/delegation.ts, game/delegationWork.ts) ohne UI:
// eine Saison ab 1975 als Mensch (ohne simAutoManage), alle vier Aufgaben
// übertragen, dann eine Vergleichssaison „alles selbst“.
// Prüft: Testspiele nur an freien Tagen und vor Pflichtspielen, Verträge verlängert
// samt Bericht statt Erinnerung, A-Jugend-Bericht, Angebote anderer Vereine nicht
// liegen geblieben, nur kleine Pressekonferenzen übernommen, „selbst“ = nichts.
//   npm run test:delegation
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { CalendarEngine } from '../src/engine/calendar';
import { dueConference } from '../src/game/pressConf';
import { finishConference } from '../src/game/pressConf/apply';
import { DELEG_TASKS, delegMode, responsibleFor, setDelegMode, taskLevel } from '../src/game/delegation';
import { ensureStaff } from '../src/game/staffGame';
import { ensureStaffWorld } from '../src/game/staffWorld';
import { quickHire } from '../src/game/trainerTeam';
import { FOLLOW_OFFER } from '../src/game/youthFollowUp';
import type { InboxMessage } from '../src/types';
import { Game } from '../src/game/state';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };
const year = Number(process.argv[2] ?? 1975);

function run(delegate: boolean) {
  seed = 1975;
  const g: Game = createNewGame({
    managedClubId: 'fra', startYear: year,
    manager: { name: 'Pascal Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  } as any);
  ensureStaffWorld(g);
  ensureStaff(g);
  for (const t of DELEG_TASKS) if (!responsibleFor(g, t.id)) for (const r of t.roles) if (quickHire(g, r).ok) break;
  if (delegate) for (const t of DELEG_TASKS) setDelegMode(g, t.id, 'staff');
  const seen = new Set<InboxMessage>(personOf(g).messages);
  const fresh: InboxMessage[] = [];
  const collect = () => { for (const m of personOf(g).messages) if (!seen.has(m)) { seen.add(m); fresh.push(m); } };
  let pressStaff = 0, pressMajor = 0, pressSelf = 0;
  const handle = (due: ReturnType<typeof findOwnMatchDue>) => {
    const before = personOf(g).messages[0];
    const c = dueConference(g, due);
    if (personOf(g).messages[0] !== before && /Pressetermin übernommen/.test(personOf(g).messages[0].subject)) pressStaff++;
    if (!c) return;
    if (c.major) pressMajor++; else pressSelf++;
    finishConference(g, c, c.questions.map(() => 0), false);
  };
  let n = 0;
  while (!CalendarEngine.isSeasonOver(g.calendar) && n++ < 1200) {
    const went = processDay(g, ui);
    if (!went) {
      const due = findOwnMatchDue(g);
      if (due) { handle(due); quickSimOwnMatch(g, due); handle(null); processDay(g, ui); }
    }
    collect();
    // Angebote anderer Vereine: mit Jugendleiter höchstens einen Tag offen
    if (delegate) {
      const stale = personOf(g).messages.filter((m) => m.eventRef?.type === FOLLOW_OFFER && !m.eventRef.resolved && m.date < g.calendar.currentDate);
      if (stale.length) ok(false, `${g.calendar.currentDate}: Angebot für ein A-Jugend-Talent liegt noch offen`);
    }
  }
  return { g, fresh, pressStaff, pressMajor, pressSelf };
}

// --- Übertragen ----------------------------------------------------------------------------------
const a = run(true);
console.log(`     Stab: ${DELEG_TASKS.map((t) => { const m = responsibleFor(a.g, t.id); return `${t.label} → ${m ? `${m.name} (${taskLevel(m, t.id)})` : '–'}`; }).join(' · ')}`);
ok(DELEG_TASKS.every((t) => delegMode(a.g, t.id) === 'staff'), 'Einstellung gespeichert (je Manager in game.humans)');
ok(!!(a.g as any).humans?.h1?.delegate, 'Ablage unter humans.h1.delegate');
const friendlies = (clubMgmt(a.g).activities ?? []).filter((x) => x.type === 'friendly');
const own = new Set(a.g.fixtures.filter((f) => f.homeClubId === a.g.managedClubId || f.awayClubId === a.g.managedClubId).map((f) => f.date));
const planned = a.fresh.filter((m) => /eingeplant/.test(m.subject) && /Co-Trainer/.test(m.from));
console.log(`     Testspiele vom Co-Trainer: ${planned.length} (${planned.map((m) => m.shortText).join(' | ')})`);
ok(planned.length >= 2, `Co-Trainer plant Testspiele (${planned.length})`);
ok(friendlies.every((f) => !own.has(f.startDate)), 'kein Testspiel an einem eigenen Spieltag');
const contr = a.fresh.filter((m) => /^Verträge:/.test(m.subject));
console.log(`     Vertragsberichte: ${contr.map((m) => `${m.date} ${m.subject}`).join(' | ')}`);
ok(contr.length >= 1, 'Bericht des Sportdirektors zu den Verträgen');
ok(!a.fresh.some((m) => /Vertr(ag läuft|äge laufen) im Sommer aus/.test(m.subject)), 'keine Erinnerung „Verträge laufen aus“ (übernimmt der Stab)');
const signed = a.fresh.filter((m) => /verlängert bis/.test(m.subject)).length;
ok(signed >= 1, `Verträge verlängert (${signed})`);
const youth = a.fresh.filter((m) => /^A-Jugend: \d+ Folgevertr/.test(m.subject));
console.log(`     A-Jugend: ${youth.map((m) => `${m.date} ${m.subject}`).join(' | ')}`);
ok(youth.length >= 1, 'Bericht des Jugendleiters');
console.log(`     Presse: ${a.pressStaff} übernommen, ${a.pressMajor} große selbst, ${a.pressSelf} kleine selbst`);
ok(a.pressStaff >= 1, 'Co-Trainer übernimmt kleine Pressetermine');
ok(a.pressSelf === 0, 'keine kleine Pressekonferenz mehr bei dir');

// --- Selbst ------------------------------------------------------------------------------------
const b = run(false);
ok(!b.fresh.some((m) => /eingeplant/.test(m.subject) && /Co-Trainer/.test(m.from)), 'selbst: keine Testspiele vom Co-Trainer');
ok(!b.fresh.some((m) => /^Verträge:|^A-Jugend: \d+ Folgevertr|Pressetermin übernommen/.test(m.subject)), 'selbst: keine Berichte des Stabs');
ok(b.fresh.some((m) => /im Sommer aus/.test(m.subject)), 'selbst: Erinnerung an auslaufende Verträge wie bisher');
ok(b.pressStaff === 0, 'selbst: Pressekonferenzen bleiben bei dir');

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung');
process.exit(fails ? 1 : 0);
