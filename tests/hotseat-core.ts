// =============================================================================
// MEHRSPIELER-KERN (docs/systems/multiplayer.md): zwei Menschen in einem Spielstand.
// Der zweite Mensch wird hier von Hand angelegt (der Spielstart kann es noch nicht).
// Prüft: wer Mensch ist, Zugwechsel (Verein, Person, Vereinsdaten), Rückweg, Speichern/Laden
// und dass der Tagesablauf mit zwei Menschen läuft.
//   npm run test:hotseat [tage=40]
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { clubMgmt } from '../src/game/clubMgmt';
import { personOf } from '../src/game/person';
import { activeHumanId, forEachHuman, humanClubIds, humanData, humanIds, isHumanClub, withHuman } from '../src/game/humanData';
import { createDefaultWeeklyPlan } from '../src/engine/weeklyTraining';
import type { Game } from '../src/game/state';
import { switchActiveHuman } from '../src/game/humanData';
import { humanDueToAct, isHotSeat, keepHumansTogether } from '../src/game/hotseat';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { pendingDecisions } from '../src/engine/messages';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
  clear: () => store.clear(),
};
let seed = 4711;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const DAYS = Math.max(5, Number(process.argv[2]) || 40);

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const mgr = { name: 'Erster', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any;
const g: Game = createNewGame({ managedClubId: 'fra', manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 } as any);
const c1 = g.managedClubId;
const c2 = g.table.rows.map((r) => r.clubId).find((id) => id !== c1)!;

// Zweiten Menschen anlegen (später: Spielstart).
const h2 = humanData(g, 'h2');
h2.clubId = c2;
h2.manager = { ...personOf(g).manager, name: 'Zweiter' };
h2.messages = [];
(g.mgmt ??= {})[c2] = { hiredStaff: [], staff: [], trainingPlan: createDefaultWeeklyPlan(), marketing: {}, activities: [] };

ok(humanIds(g).join() === 'h1,h2', `zwei Menschen (${humanIds(g).join()})`);
ok(isHumanClub(g, c1) && isHumanClub(g, c2) && humanClubIds(g).length === 2, `beide Vereine menschlich (${c1}, ${c2})`);
ok(activeHumanId(g) === 'h1' && personOf(g).manager.name === 'Erster', 'am Zug: der erste');

const mine1 = clubMgmt(g);
withHuman(g, 'h2', () => {
  ok(activeHumanId(g) === 'h2' && g.managedClubId === c2, 'Zugwechsel: Verein des zweiten');
  ok(personOf(g).manager.name === 'Zweiter', 'Zugwechsel: Person des zweiten');
  ok(clubMgmt(g) === g.mgmt![c2] && clubMgmt(g) !== mine1, 'Zugwechsel: Vereinsdaten des zweiten');
  ok(humanData(g, 'h1').clubId === c1 && isHumanClub(g, c1), 'erster bleibt Mensch, sein Verein im Bündel');
});
ok(activeHumanId(g) === 'h1' && g.managedClubId === c1 && clubMgmt(g) === mine1, 'zurück beim ersten');
ok(humanData(g, 'h2').clubId === c2 && humanData(g, 'h1').clubId === undefined && !('activeHuman' in g), 'Bündel wie vorher');

const seen: string[] = [];
forEachHuman(g, (id) => seen.push(`${id}:${g.managedClubId}`));
ok(seen.join() === `h1:${c1},h2:${c2}`, `jeder Mensch aus seiner Sicht (${seen.join()})`);

// Speichern/Laden
const g2: Game = JSON.parse(JSON.stringify(g));
prepareLoadedGame(g2);
ok(humanIds(g2).join() === 'h1,h2' && isHumanClub(g2, c2) && humanData(g2, 'h2').manager?.name === 'Zweiter', 'Laden: zweiter Mensch erhalten');
ok(!!g2.mgmt?.[c2]?.trainingPlan && !!g2.mgmt?.[c1]?.trainingPlan, 'Laden: Vereinsdaten beider erhalten');

// Tagesablauf mit zwei Menschen
let err = '';
try {
  for (let i = 0; i < DAYS; i++) {
    if (!processDay(g, HEADLESS_UI)) {
      const due = findOwnMatchDue(g);
      if (due) { quickSimOwnMatch(g, due); processDay(g, HEADLESS_UI); }
    }
  }
} catch (e) { err = String((e as Error)?.stack ?? e); }
ok(!err, `Tagesablauf ${DAYS} Tage mit zwei Menschen (${g.calendar.currentDate})${err ? ': ' + err.slice(0, 300) : ''}`);
ok(isHumanClub(g, c1) && isHumanClub(g, c2) && activeHumanId(g) === 'h1', 'danach: beide Menschen, erster am Zug');
{
  const nums = g.clubs[c2].playerIds.map((id) => g.players[id]?.shirtNumber ?? 0);
  ok(nums.every((n) => n > 0) && new Set(nums).size === nums.length, `zweiter Verein: Rückennummern vergeben (${nums.length} Spieler)`);
}


// ---------------------------------------------------------------------------
// Spielstart „Multiplayer“: zweiter Mensch über createNewGame (extraHumans), Tagesablauf mit Übergabe
// wie in der Oberfläche (onHumanDue → Zug wechseln, eigenes Spiel schnell simulieren), Saisonwechsel.
// ---------------------------------------------------------------------------
{
  const mgr2 = { name: 'Zweite', nationality: 'GER', birthYear: 1945, style: 'balanced', background: 'ex_pro' } as any;
  const probe: Game = createNewGame({ managedClubId: 'fra', manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 } as any);
  const other = probe.table.rows.map((r) => r.clubId).find((id) => id !== 'fra')!;
  const mg: Game = createNewGame({ managedClubId: 'fra', manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
    extraHumans: [{ clubId: other, manager: mgr2 }] } as any);
  ok(isHotSeat(mg) && humanIds(mg).join() === 'h1,h2' && humanData(mg, 'h2').clubId === other, `Spielstart Multiplayer: zwei Menschen (${other})`);
  withHuman(mg, 'h2', () => {
    ok((clubMgmt(mg).staff ?? []).length > 0 && !!clubMgmt(mg).budget, 'zweiter Mensch: Stab und Budget');
    ok(personOf(mg).messages.some((m) => m.subject.includes('Willkommen')) && personOf(mg).manager.name === 'Zweite', 'zweiter Mensch: Begrüßung im eigenen Postfach');
  });
  ok(!personOf(mg).messages.some((m) => m.subject.includes('Zweite')), 'erster Mensch: keine Post des zweiten');
  let passes = 0, ownMatches = [0, 0], err2 = '';
  const ui = { ...HEADLESS_UI, onHumanDue: (id: string) => { passes++; switchActiveHuman(mg, id); } };
  const answer = () => { for (const m of pendingDecisions(personOf(mg).messages)) { m.choices = undefined as any; (m as any).actionRequired = false; } };
  try {
    for (let i = 0; i < 420 && !mg.over; i++) {
      if (CalendarEngine.isSeasonOver(mg.calendar)) { startNextSeason(mg); continue; }
      answer();
      for (let k = 0; k < 6; k++) {
        if (processDay(mg, ui)) break;
        const due = findOwnMatchDue(mg);
        if (due) { ownMatches[activeHumanId(mg) === 'h1' ? 0 : 1]++; quickSimOwnMatch(mg, due); }
        answer();
      }
    }
  } catch (e) { err2 = String((e as Error)?.stack ?? e); }
  ok(!err2, `Multiplayer: Saison + Saisonwechsel (${mg.season}, ${mg.calendar.currentDate})${err2 ? ': ' + err2.slice(0, 400) : ''}`);
  ok(passes > 5 && ownMatches[0] > 10 && ownMatches[1] > 10, `Übergaben ${passes}, eigene Spiele ${ownMatches.join('/')}`);
  const c1 = activeHumanId(mg) === 'h1' ? mg.managedClubId : humanData(mg, 'h1').clubId!;
  const c2 = activeHumanId(mg) === 'h2' ? mg.managedClubId : humanData(mg, 'h2').clubId!;
  ok(!!mg.clubs[c1] && !!mg.clubs[c2] && mg.table.rows.some((r) => r.clubId === c1) && mg.table.rows.some((r) => r.clubId === c2), 'neue Saison: beide Menschen in der Spielerliga');
  {
    // Abstieg nur des zweiten Menschen: er bleibt in der Spielerliga, ein anderer Verein geht dafür.
    const top = mg.table.rows.map((r) => r.clubId).filter((id) => id !== c2);
    const mem = { a: { ids: [...top] }, b: { ids: [c2, 'x1', 'x2'] } };
    const sw = keepHumansTogether(mg, mem);
    ok(sw.length === 1 && mem.a.ids.includes(c2) && mem.a.ids.includes(c1) && mem.b.ids.includes(sw[0][1]) && mem.a.ids.length === top.length,
      `Saisonwechsel: zweiter Mensch bleibt bei den anderen (Tausch mit ${sw[0]?.[1]})`);
  }
}

console.log(fails ? `\n${fails} Prüfung(en) fehlgeschlagen` : '\nAlle Prüfungen bestanden');
if (fails) process.exit(1);
