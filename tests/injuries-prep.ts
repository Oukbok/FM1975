// Spielstand für Screenshots der Arztmeldungen (tests/injuries-shots.mjs): ein eigener
// Spieler mit Mittelfußbruch (Entscheidung Schraube/Gips), einer kurz vor Ende einer
// langen Reha („Früher zurückholen“).
//   node scripts/run-ts.mjs tests/injuries-prep.ts <ein.txt> <aus.txt>
import { readFileSync, writeFileSync } from 'node:fs';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { HEADLESS_UI, processDay } from '../src/game/day';
import { migratePositions2 } from '../src/game/positions2Migration';
import { INJURY_BY_ID } from '../src/data/injuryCatalog';
import { buildInjury } from '../src/engine/injuries';
import { recordInjury } from '../src/engine/history';
import { injuryDaily } from '../src/game/injuryDaily';

const [inp, out] = process.argv.slice(2);
const raw = readFileSync(inp, 'utf8');
const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
migratePositions2(g);
g.simAutoManage = true;
for (let i = 0; i < 3; i++) processDay(g, HEADLESS_UI);
delete g.simAutoManage;
const today = g.calendar.currentDate;
const squad = g.clubs[g.managedClubId].playerIds.map((id: string) => g.players[id]).filter((p: any) => p && !p.injury)
  .sort((a: any, b: any) => b.overall - a.overall);
const [a, b] = squad;
const ia = buildInjury(INJURY_BY_ID.mittelfuss, { date: today, fromTraining: true, player: a });
a.injury = ia; a.availability = 'injured'; recordInjury(a, ia);
const ib = buildInjury(INJURY_BY_ID.innen_knie, { date: today, fromTraining: false, player: b, days: 32 });
ib.told = true; ib.daysRemaining = 8;
b.injury = ib; b.availability = 'injured'; recordInjury(b, ib);
injuryDaily(g, today);
data.meta.gameDate = today; data.meta.season = g.season;
writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
console.log(today, a.fullName, b.fullName, '→', out);
