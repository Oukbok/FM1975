// Spielstand für die Screenshots „Rollen im Kader“ (aus der Vorlage „Test 10 Jahre“):
// ~10 Wochen weiterspielen (Messung/Verlauf), eine Zusage, ein Spielergespräch eines
// Transfers mit einem 17-Jährigen (Wahl Jugend-/Profivertrag), Verein schon einig.
//   node scripts/run-ts.mjs tests/roles-prep.ts <ein.txt> <aus.txt>   → schreibt <aus.txt>.json mit IDs
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { HEADLESS_UI, processDay } from '../src/game/day';
import { migratePositions2 } from '../src/game/positions2Migration';
import { migrateRoles, setRole } from '../src/game/squadRolesGame';
import { startTalk } from '../src/game/transferTalks';
import { youthOptionFor } from '../src/game/youthContract';
import { autoFillLineup } from '../src/engine/lineupAI';
import type { Player } from '../src/types';

const [inp, out] = process.argv.slice(2);
const raw = readFileSync(inp, 'utf8');
const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
migratePositions2(g);
migrateRoles(g);
g.simAutoManage = true;
const club = g.clubs[g.managedClubId];
for (let i = 0; i < 75; i++) {
  if (new Date(`${g.calendar.currentDate}T00:00:00Z`).getUTCDay() === 5 && club.tactics) club.tactics = autoFillLineup(club, g.players, club.tactics);
  processDay(g, HEADLESS_UI);
}
const own = club.playerIds.map((id: string) => g.players[id]).filter((p: Player) => p && !p.isYouth) as Player[];
const bench = own.filter((p) => p.naturalPosition !== 'TW').sort((a, b) => a.overall - b.overall)[2];
if (bench) setRole(g, bench, 'key', 'neg');
const young = (Object.values(g.players) as Player[]).filter((p) => p.clubId !== club.id && g.clubs[p.clubId] && !p.isYouth && p.age >= 16 && p.age <= 18)
  .sort((a, b) => b.overall - a.overall).find((p) => youthOptionFor(g, p, club));
let talkId = '';
if (young) {
  const t = startTalk(g, young.id);
  if (typeof t !== 'string') {
    t.phase = 'player'; t.pPatience = 100; t.pkg = { fee: 50000, installments: false, sellOn: 0, bonus: 0 } as never;
    talkId = t.id;
  } else console.error('Kein Gespräch:', t);
}
delete g.simAutoManage;
data.meta.gameDate = g.calendar.currentDate; data.meta.season = g.season;
writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
writeFileSync(out + '.json', JSON.stringify({ talkId, young: young?.fullName, bench: bench?.id, date: g.calendar.currentDate }));
console.log(g.calendar.currentDate, talkId, young?.fullName, young?.age, '→', out);
