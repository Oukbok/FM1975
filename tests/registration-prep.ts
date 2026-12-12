// Spielstand für Screenshots der Registrierung (Wunsch Pascal): neues Spiel bis kurz vor die Meldefrist,
// damit die Box „offen“ zeigt und der Co-Trainer seinen Hinweis geschickt hat.
//   node scripts/run-ts.mjs tests/registration-prep.ts <land> <jahr> <tage-vor-frist> <datei> [nicht-eu]
// Beispiel: node scripts/run-ts.mjs tests/registration-prep.ts esp 2005 3 test-output/registration/esp.txt 5
import { compressToUTF16 } from 'lz-string';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createNewGame } from '../src/game/newGame';
import { processDay } from '../src/game/day';
import { HEADLESS_UI } from '../src/game/dayUi';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { leaguesFor, leaguePreview } from '../src/screens/newgame/clubPreview';
import { SAVE_VERSION } from '../src/engine/save';
import { compDeadline, regRows } from '../src/game/registrationComps';
import { addDaysISO } from '../src/engine/trainingPlan';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
const [cc, ys, before, file, nonEU] = process.argv.slice(2);
const year = Number(ys);
const lg = leaguesFor(cc, year).find((l) => l.tier === 1)!;
const club = leaguePreview(lg.key, cc, year)[2].id;
const g = createNewGame({ managedClubId: club, manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'rookie' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: year, country: cc } as any);
const my = g.clubs[g.managedClubId];
// Optional: einige Spieler zu Nicht-EU-Spielern machen (Hinweis „zu viele Ausländer“ sichtbar).
if (nonEU) my.playerIds.slice(3, 3 + Number(nonEU)).forEach((id, i) => { g.players[id].nationality = i % 2 ? 'ARG' : 'BRA'; });
const until = addDaysISO(compDeadline(g, 'league')!, -Number(before));
for (let i = 0; i < 400 && g.calendar.currentDate < until; i++) if (!processDay(g, HEADLESS_UI)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, HEADLESS_UI); } }
for (const k of ['briefing', 'budget', 'seasonPromises']) if ((g as any)[k]?.pending) (g as any)[k].pending = false;
const meta = { slot: 'reg', name: 'Registrierung', managerName: 'Test', clubName: my.name, clubId: my.id, season: g.season, gameDate: g.calendar.currentDate, savedAt: '2026-01-01T00:00:00.000Z', version: SAVE_VERSION };
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, 'LZ1:' + compressToUTF16(JSON.stringify({ meta, game: g })));
console.log('Spielstand', file, my.name, g.leagues.playerDivision.name, g.calendar.currentDate, regRows(g).map((r) => `${r.label}: ${r.statusText}`).join(' | '));
console.log('Nachrichten', personOf(g).messages.filter((m) => m.from === 'Co-Trainer').slice(0, 4).map((m) => m.subject).join(' | '));
