// Spielstand für Screenshots Wettbewerbe › Ligensystem › Ligaansehen (tests/leaguerep-shots.mjs):
//   node scripts/run-ts.mjs tests/leaguerep-prep.ts [datei] [startjahr] [bis]
// Neues Spiel (Historisch) im Startjahr, Saisons ohne UI bis zum Datum `bis` (Standard 2022 → 2023-09-10:
// Saisonwechsel 2023/24 mit Staatsfonds in Saudi-Arabien).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { compressToUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { SAVE_VERSION } from '../src/engine/save';

const file = process.argv[2] || 'test-output/leaguerep/stand.txt';
const year = Number(process.argv[3] || 2022);
const until = process.argv[4] || '2023-09-10';
mkdirSync(dirname(file), { recursive: true });
const g: any = createNewGame({ managedClubId: 'fra', manager: { name: 'Test', nationality: 'GER', birthYear: year - 38, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: year, historyMode: 'medium', leagueRepMode: 'historic' } as any);
g.simAutoManage = true;
for (let guard = 0; g.calendar.currentDate < until && guard < 2000; guard++) {
  if (CalendarEngine.isSeasonOver(g.calendar)) { startNextSeason(g); continue; }
  processDay(g, HEADLESS_UI);
}
delete g.simAutoManage;
const meta = { slot: 'sim', name: 'Ligaansehen', managerName: 'Test', clubName: g.clubs.fra.name, clubId: 'fra', season: g.season, gameDate: g.calendar.currentDate, savedAt: '2026-11-29T00:00:00.000Z', version: SAVE_VERSION };
writeFileSync(file, 'LZ1:' + compressToUTF16(JSON.stringify({ meta, game: g })));
console.log(file, g.calendar.currentDate, JSON.stringify(g.worldInvest));
