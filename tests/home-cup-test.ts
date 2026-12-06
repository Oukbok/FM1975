// =============================================================================
// Heimatpokal im Modus des Heimatlandes (game/homeCup.ts, data/nationalCups): Feldgröße,
// Ebenen, Amateure, Gesetzte, Hin/Rück, Schnellspiele gegen Sim-Vereine, ganze Saison.
//   npm run test:homecup        (ONLY=ger75,ger95,eng,ita,esp,aut,ger3 einzeln)
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { CalendarEngine } from '../src/engine/calendar';
import { leaguesFor, leaguePreview } from '../src/screens/newgame/clubPreview';
import { saveGameSync as saveGame, loadGameSync as loadGame } from '../src/engine/save';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { homeCup } from '../src/data/nationalCups';
import type { Game } from '../src/game/state';
import { writeFileSync } from 'node:fs';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
  clear: () => store.clear(),
};

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const only = (process.env.ONLY ?? '').split(',').filter(Boolean);
const want = (k: string) => !only.length || only.includes(k);

function start(cc: string, year: number, tier = 1, pickAt = 0.5): Game {
  if (cc === 'ger' && year === 1975 && tier === 1) {
    return createNewGame({ managedClubId: 'fra', manager: { name: 'T', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'ex_pro', startMode: 'manager' } as any,
      difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 } as any);
  }
  const lgs = leaguesFor(cc, year).filter((l) => l.tier === tier);
  const prev = leaguePreview(lgs[0].key, cc, year);
  const pick = prev[Math.min(prev.length - 1, Math.floor(prev.length * pickAt))].id;
  return createNewGame({
    managedClubId: pick, manager: { name: 'T', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'ex_pro', startMode: 'manager' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, ...(year !== 1975 ? { startYear: year } : {}), ...(cc !== 'ger' ? { country: cc } : {}),
  } as any);
}
const tick = (g: Game) => {
  if (!processDay(g, HEADLESS_UI)) {
    const due = findOwnMatchDue(g);
    if (due) { quickSimOwnMatch(g, due); processDay(g, HEADLESS_UI); }
  }
};
const name = (g: Game, id: string) => g.clubs[id]?.name ?? g.simClubs[id]?.name ?? id;

function describe(g: Game): string {
  const c = g.cup;
  return c.rounds.map((r) => `${r.name}(${r.need}${r.legs === 2 ? ',H/R' : ''}${r.entrants?.length ? `,+${r.entrants.length}` : ''}) ${r.date}${r.dates?.[1] ? '/' + r.dates[1] : ''}`).join(' | ');
}

function check(key: string, cc: string, year: number, expect: { size: number; rounds: number; two?: number; seeds?: number }, tier = 1, playSeason = true) {
  if (!want(key)) return;
  const t0 = Date.now();
  const g = start(cc, year, tier);
  const c = g.cup;
  const y = Number(c.season.slice(0, 4));
  const f = homeCup(y);
  console.log(`\n== ${key}: ${f.name} ${c.season} – ${c.participantIds.length} Vereine, Amateure ${c.amateurClubIds.length}, voll ${c.participantIds.filter((id) => g.clubs[id]).length}`);
  console.log('   ' + describe(g));
  ok(c.participantIds.length === expect.size, `${key}: Feld ${c.participantIds.length} (erwartet ${expect.size})`);
  ok(c.rounds.length === expect.rounds, `${key}: ${c.rounds.length} Runden (erwartet ${expect.rounds})`);
  ok(new Set(c.participantIds).size === c.participantIds.length, `${key}: keine doppelten Teilnehmer`);
  ok(c.participantIds.includes(g.managedClubId), `${key}: eigener Verein im Feld`);
  ok(c.participantIds.every((id) => g.clubs[id] || g.simClubs[id]), `${key}: alle Teilnehmer bekannt`);
  ok(c.rounds.every((r, i) => i === 0 || r.date > (c.rounds[i - 1].dates?.at(-1) ?? c.rounds[i - 1].date)), `${key}: Runden zeitlich geordnet`);
  ok(c.rounds.every((r) => (r.dates ?? [r.date]).every((d) => d <= `${y + 1}-06-29`)), `${key}: alle Termine vor dem Saisonende`);
  if (expect.two != null) ok(c.rounds.filter((r) => r.legs === 2).length === expect.two, `${key}: ${expect.two} Runden mit Hin/Rück`);
  if (expect.seeds != null) ok((c.rounds.find((r) => r.entrants?.length)?.entrants?.length ?? 0) === expect.seeds, `${key}: ${expect.seeds} Gesetzte steigen später ein`);
  if (!playSeason) return;
  let guard = 0, saved = false;
  while (!CalendarEngine.isSeasonOver(g.calendar) && guard++ < 1200) {
    tick(g);
    if (!saved && g.calendar.currentDate >= `${y}-12-20`) {
      saved = true;
      const s = saveGame('hc', { name: 't', managerName: 't', clubName: 't', clubId: g.managedClubId, season: g.season, gameDate: g.calendar.currentDate }, g);
      const l = s ? loadGame<Game>('hc') : null;
      if (l) prepareLoadedGame(l.game);
      // DUMP=ordner: Spielstand zum Zeitpunkt für Bildschirmfotos (tests/national-cups-shots.mjs, HOME=1)
      if (process.env.DUMP) { const k = [...store.keys()].find((x) => x.endsWith('_save_hc')); if (k) writeFileSync(`${process.env.DUMP}/${key}.txt`, store.get(k)!); }
      ok(!!l && JSON.stringify(l.game.cup.rounds.map((r) => r.ties.map((t) => t.winnerClubId))) === JSON.stringify(g.cup.rounds.map((r) => r.ties.map((t) => t.winnerClubId))), `${key}: Pokal nach Speichern/Laden gleich`);
    }
  }
  const ties = c.rounds.flatMap((r) => r.ties);
  ok(!!g.cup.winnerClubId, `${key}: Sieger ${g.cup.winnerClubId ? name(g, g.cup.winnerClubId) : '–'}`);
  ok(ties.every((t) => t.played && t.winnerClubId && (t.winnerClubId === t.homeClubId || t.winnerClubId === t.awayClubId)), `${key}: alle ${ties.length} Begegnungen entschieden`);
  ok(c.rounds.every((r) => r.ties.length * 2 === r.need), `${key}: jede Runde voll besetzt`);
  const twoTies = c.rounds.filter((r) => r.legs === 2).flatMap((r) => r.ties);
  ok(twoTies.every((t) => t.legs?.length === 2 && t.legs[0].played && t.legs[1].played && t.legs[1].home === t.awayClubId
    && t.homeGoals === (t.legs[0].homeGoals ?? 0) + (t.legs[1].awayGoals ?? 0)), `${key}: Hin/Rück mit Gesamtstand (${twoTies.length})`);
  const sim = ties.filter((t) => !t.match?.events?.length).length;
  console.log(`   ${ties.length} Begegnungen, davon ${sim} im Schnellmodell; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

check('ger75', 'ger', 1975, { size: 64, rounds: 6 });
check('ger95', 'ger', 1995, { size: 64, rounds: 6, two: 0 });
check('eng', 'eng', 1980, { size: 64, rounds: 6 });
check('ita', 'ita', 2010, { size: 40, rounds: 6, seeds: 8, two: 1 });
check('esp', 'esp', 1990, { size: 46, rounds: 6, two: 5, seeds: 6 });
check('aut', 'aut', 1980, { size: 32, rounds: 5, two: 1 });
check('ger3', 'ger', 2010, { size: 64, rounds: 6 }, 3, false);

console.log(fails ? `\n${fails} Fehler` : '\nAlle Prüfungen bestanden');
process.exit(fails ? 1 : 0);
