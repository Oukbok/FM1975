// Hallenturniere nach Wahl beim Spielstart (game/indoorMode.ts): Historisch / Halb historisch / Durchgängig.
// Prüft ab 2005 die Regeln voller Kalender: jeder Teilnehmer in seiner Winterpause, nicht in der
// Vorbereitung, nicht im Wintertrainingslager (eigene + KI-Lager), nicht bei der Klub-WM, nicht während
// eines Turniers der Nationalmannschaften; KI-Lager weichen Hallentagen aus; Comeback-Verlauf.
//   npm run test:indoormode
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import type { Game } from '../src/game/state';
import { CalendarEngine } from '../src/engine/calendar';
import { allTournaments } from '../src/game/indoorGame';
import { BreakCache } from '../src/game/indoorWindow';
import { campState, indoorState, type IndoorTournament } from '../src/game/winterShared';
import { INDOOR_MODES, MODERN_RULES, indoorModeOf, indoorPhaseFor, nationalTournamentDay, updateRevival, type IndoorMode } from '../src/game/indoorMode';
import { blockAvailable, BLOCKS_BY_ID } from '../src/engine/weeklyTraining';
import { hallDrillSeason } from '../src/game/indoorRecords';
import { gameChangesFor } from '../src/game/briefingChanges';

let seed = 2010;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let errors = 0;
const expect = (cond: boolean, msg: string) => { if (!cond) { console.error('FEHLER:', msg); errors++; } };

function fresh(mode: IndoorMode | undefined, startYear: number): Game {
  return createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'Test', nationality: 'GER', birthYear: startYear - 40, style: 'balanced', background: 'rookie' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear,
    ...(mode ? { indoorMode: mode } : {}),
  });
}

/** Spielt bis `until` und prüft jedes deutsche Turnier am Turniertag gegen die Regeln voller Kalender. */
function playWinter(g: Game, until: string, label: string): { checked: number; tournaments: number; participants: number } {
  let checked = 0, participants = 0;
  const seen = new Set<string>();
  let guard = 0;
  while (g.calendar.currentDate < until && guard++ < 500) {
    const today = g.calendar.currentDate;
    const cur = indoorState(g).current;
    if (cur && cur.season === g.season) {
      const bc = new BreakCache(g);
      for (const t of allTournaments(cur)) {
        if (t.kind === 'abroad' || t.done || t.date !== today || seen.has(t.id)) continue;
        seen.add(t.id);
        checked++;
        participants += t.clubIds.length;
        expect(!nationalTournamentDay(t.date), `${label}: ${t.name} während eines Turniers der Nationalmannschaften`);
        for (const id of t.clubIds) {
          expect(bc.fits(id, t.date, t.days, true), `${label}: ${id} spielt am ${t.date} (${t.name}) trotz voller Kalender`);
          const w = bc.window(id);
          if (w) expect(CalendarEngine.addDays(t.date, t.days - 1 + MODERN_RULES.prepDays) <= w.to, `${label}: ${id} spielt in der Vorbereitung (${t.date}, Pause bis ${w.to})`);
        }
        // Doppelbelegung: kein Verein in zwei Turnieren am selben Tag.
        const sameDay = allTournaments(cur).filter((o) => o !== t && o.date === t.date);
        for (const o of sameDay) expect(!o.clubIds.some((id) => t.clubIds.includes(id)), `${label}: Doppelbelegung am ${t.date}`);
      }
    }
    processDay(g, HEADLESS_UI);
  }
  // KI-Wintertrainingslager kollidieren nicht mit Hallentagen.
  const cur = indoorState(g).current!;
  const hall = new Map<string, Set<string>>();
  for (const t of allTournaments(cur)) if (t.done) for (const id of t.clubIds) {
    const s = hall.get(id) ?? new Set<string>();
    for (let i = 0; i < t.days; i++) s.add(CalendarEngine.addDays(t.date, i));
    hall.set(id, s);
  }
  for (const a of campState(g).ai) {
    if (!a.clubId || a.season !== 'winter') continue;
    const h = hall.get(a.clubId);
    if (!h) continue;
    for (let d = a.start; d <= a.end; d = CalendarEngine.addDays(d, 1)) expect(!h.has(d), `${label}: ${a.clubId} gleichzeitig im Trainingslager und in der Halle (${d})`);
  }
  return { checked, tournaments: allTournaments(cur).filter((t: IndoorTournament) => t.kind !== 'abroad').length, participants };
}

// 1) Auswahl-Texte und Standard
expect(INDOOR_MODES.map((m) => m.id).join() === 'historic,semi,always', 'Reihenfolge der Optionen');

// 2) Historisch (Standard) ab 2010: keine deutschen Hallenturniere, kein Hallentraining
{
  const g = fresh(undefined, 2010);
  expect(indoorModeOf(g) === 'historic' && !indoorState(g).mode, 'Standard ist historisch, ohne Feld im Spielstand');
  expect(indoorPhaseFor(g, 2011) === 'none', 'Historisch 2011 ohne Halle');
  expect(!blockAvailable(BLOCKS_BY_ID.halle, 2010), 'Hallentraining historisch nach 2004');
  playWinter(g, '2011-01-25', 'historisch 2010/11');
  const cur = indoorState(g).current!;
  expect(cur.phase === 'none' && cur.tournaments.length === 0 && !cur.masters, 'Historisch 2010/11 hat Hallenturniere');
  console.log('Historisch 2010/11: keine Hallenturniere.');
}

// 3) Durchgängig ab 2010: Hallenfinale-Phase, Turniere nur nach den Regeln voller Kalender
{
  const g = fresh('always', 2010);
  expect(indoorState(g).mode === 'always', 'Wahl nicht im Spielstand');
  expect(blockAvailable(BLOCKS_BY_ID.halle, 2010) && hallDrillSeason('2010-12-01'), 'Hallentraining bei „Durchgängig“ nicht verfügbar');
  expect(indoorPhaseFor(g, 2011) === 'masters' && indoorPhaseFor(g, 1985) === 'invitational', 'Abschnitte „Durchgängig“');
  expect(gameChangesFor(2004, { indoorMode: 'always' }).every((c) => c.kind !== 'halle') && gameChangesFor(2004).some((c) => c.kind === 'halle'), 'Briefing kennt „Durchgängig“ nicht');
  const r = playWinter(g, '2011-02-05', 'durchgängig 2010/11');
  const cur = indoorState(g).current!;
  expect(cur.phase === 'masters', 'Durchgängig 2010/11 ohne Hallenfinal-Phase');
  expect(r.tournaments >= 2, `Durchgängig 2010/11: zu wenige Turniere (${r.tournaments})`);
  expect(cur.tournaments.every((t) => t.done && t.clubIds.length >= 6), 'Durchgängig: Turniere nicht gespielt bzw. zu klein');
  const youth = cur.tournaments.flatMap((t) => Object.entries(t.squads).filter(([id]) => id !== g.managedClubId).map(([, s]) => s));
  const rot = youth.filter((s) => s !== 'stars').length / Math.max(1, youth.length);
  expect(rot >= 0.55, `Durchgängig: zu viele Stammkräfte (${Math.round(rot * 100)} % Nachwuchs/Rotation)`);
  console.log(`Durchgängig 2010/11: ${r.tournaments} Turniere${cur.masters ? ` + Hallenfinale ${cur.masters.done ? 'gespielt' : 'offen'} (${cur.masters.date})` : ' (Hallenfinale fand keinen freien Termin)'}, ${r.checked} am Turniertag geprüft, Nachwuchs/Rotation ${Math.round(rot * 100)} %.`);
}

// 3b) Winter-WM 2022 (20.11.–18.12.): keine Halle während des Turniers
{
  const g = fresh('always', 2022);
  const r = playWinter(g, '2023-02-05', 'durchgängig 2022/23');
  const cur = indoorState(g).current!;
  expect(cur.tournaments.every((t) => t.date > '2022-12-19'), 'Halle während der Winter-WM 2022');
  console.log(`Durchgängig 2022/23 (Winter-WM): ${r.tournaments} Turniere, erstes am ${[...cur.tournaments].sort((a, b) => a.date.localeCompare(b.date))[0]?.date ?? '–'}.`);
}

// 4) Halb historisch: ohne Comeback keine Turniere; mit Comeback Hallen-Cups nach denselben Regeln
{
  const g = fresh('semi', 2014);
  expect(indoorPhaseFor(g, 2015) === 'none', 'Halb historisch ohne Comeback');
  // Comeback für diesen Winter erzwingen (sonst Zufall ab dem Winter 2008).
  indoorState(g).revival = { since: 2015, demand: 45, stage: 1, count: 1 };
  expect(indoorPhaseFor(g, 2015) === 'regional', 'Comeback-Stufe 1 = Hallen-Cups');
  const r = playWinter(g, '2015-02-05', 'Comeback 2014/15');
  const cur = indoorState(g).current!;
  expect(cur.phase === 'regional' && !cur.masters, 'Comeback 2014/15 nicht als Hallen-Cups');
  expect(r.tournaments >= 1, 'Comeback ohne Turnier');
  console.log(`Comeback 2014/15: ${r.tournaments} Hallen-Cups, ${r.checked} am Turniertag geprüft, Nachfrage danach ${indoorState(g).revival!.demand}.`);
  // Nachfrage: volle Winter heben, leere senken bis zum Ende
  const st = indoorState(g);
  st.revival = { since: 2016, demand: 64, stage: 1, count: 1 };
  const fake = (wy: number, held: number, missed: number) => ({
    season: `${wy - 1}/${String(wy % 100).padStart(2, '0')}`, winterYear: wy, phase: 'regional' as const,
    tournaments: [...Array(held)].map((_, i) => ({ id: `x${i}`, done: true, result: { ranking: [] } } as any)).concat([...Array(missed)].map((_, i) => ({ id: `y${i}`, done: false } as any))),
  });
  updateRevival(g, fake(2017, 3, 0) as any, '2017-02-01');
  expect(st.revival!.stage === 2 || st.revival!.demand > 64, 'Volle Hallen heben die Nachfrage nicht');
  for (let wy = 2018; wy < 2030 && st.revival!.ended == null; wy++) updateRevival(g, fake(wy, 0, 3) as any, `${wy}-02-01`);
  expect(st.revival!.ended != null, 'Comeback schläft bei Ausfällen nicht ein');
  expect(indoorPhaseFor(g, st.revival!.ended! + 1) === 'none', 'Nach dem Ende weiter Hallenturniere');
  console.log(`Comeback-Verlauf: Ende im Winter ${st.revival!.ended}.`);
}

if (errors) { console.error(`${errors} Fehler.`); process.exit(1); }
console.log('Hallen-Modus: alle Prüfungen bestanden.');
