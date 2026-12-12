// Ironman (game/ironman.ts): ein Spielstand, kein Neuladen.
// Prüft: Platz beim Spielstart, normales Spiel ohne Ironman, Montags-Regel, Spielstand-Rundreise,
// abgebrochenes Spiel im Textmodus wird beim Laden zu Ende simuliert (genau einmal).
//   npm run test:ironman
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import type { Game } from '../src/game/state';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { clearMatchOpen, isIronman, isIronmanSlot, ironmanWeeklyDue, markMatchOpen, noteMatchFinishedOnLoad, openMatchOnLoad } from '../src/game/ironman';
import { personOf } from '../src/game/person';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let errors = 0;
const expect = (cond: boolean, msg: string) => { if (!cond) { console.error('FEHLER:', msg); errors++; } else console.log('ok  ', msg); };

const fresh = (ironman?: boolean): Game => createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1935, style: 'balanced', background: 'rookie' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  ...(ironman ? { ironman: true } : {}),
});

const plain = fresh();
expect(!isIronman(plain) && plain.ironman === undefined, 'Normales Spiel hat kein Ironman-Feld');

const g = fresh(true);
expect(!!g.ironman && isIronmanSlot(g.ironman.slot), `Ironman-Platz gesetzt (${g.ironman?.slot})`);
expect(g.ironman?.since === g.calendar.currentDate, 'Ironman seit Spielstart');

// Bis zum ersten eigenen Spiel; Montage zählen.
let mondays = 0, guard = 0;
while (!findOwnMatchDue(g) && guard++ < 200) {
  processDay(g, HEADLESS_UI);
  if (ironmanWeeklyDue(g)) mondays++;
}
const due = findOwnMatchDue(g);
expect(!!due, `Eigenes Spiel erreicht (${g.calendar.currentDate}, ${due?.label})`);
expect(guard < 14 || mondays > 0, `Montags-Speicherung greift (${mondays} Montage in ${guard} Tagen)`);

// Anpfiff im Textmodus: vermerken, „speichern“ (JSON wie im Spielstand), Fenster zu.
markMatchOpen(g, due!.matchId);
const saved: Game = JSON.parse(JSON.stringify(g));
expect(saved.ironman?.matchOpen === due!.matchId, 'Laufendes Spiel steht im Spielstand');

// Laden: Spiel steht noch an → wird zu Ende simuliert.
const due2 = findOwnMatchDue(saved);
const open = openMatchOnLoad(saved, due2?.matchId);
expect(open === due!.matchId, 'Beim Laden wird das abgebrochene Spiel erkannt');
quickSimOwnMatch(saved, due2!);
processDay(saved, HEADLESS_UI);
clearMatchOpen(saved);
noteMatchFinishedOnLoad(saved, due2!.label);
const m = saved.fixtures.find((x) => x.id === due!.matchId);
const played = m ? m.status !== 'scheduled' : findOwnMatchDue(saved)?.matchId !== due!.matchId;
expect(played, 'Abgebrochenes Spiel ist gespielt');
expect(!saved.ironman?.matchOpen, 'Vermerk danach gelöscht');
expect(personOf(saved).messages[0]?.from === 'Ironman', 'Nachricht über das nachgespielte Spiel');

// Zweites Laden ohne Vermerk / Vermerk zu einem anderen Spiel: nichts passiert, Vermerk fällt weg.
expect(openMatchOnLoad(saved, findOwnMatchDue(saved)?.matchId) === null, 'Ohne Vermerk kein Nachspielen');
saved.ironman!.matchOpen = 'gibt-es-nicht';
expect(openMatchOnLoad(saved, findOwnMatchDue(saved)?.matchId) === null && !saved.ironman!.matchOpen, 'Veralteter Vermerk wird verworfen');

if (errors) { console.error(`\n${errors} Fehler`); process.exit(1); }
console.log('\nIronman: alles in Ordnung');
