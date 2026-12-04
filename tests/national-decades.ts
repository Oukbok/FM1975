// Langer Lauf Nationalteams (Kontinentalturniere, Qualifikation, Nationenliga): Spielstart im
// angegebenen Jahr, Zeit laufen lassen bis zum Enddatum; misst die Laufzeit des Nationalteil
// je Tag und die Größe von `game.national` im Spielstand.
//   node scripts/run-ts.mjs tests/national-decades.ts [startjahr] [bis]
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { nationalState } from '../src/game/national/nationalGame';
import { KIND_SHORT } from '../src/data/continentalCups';

const startYear = Number(process.argv[2] || 2017);
const until = process.argv[3] || `${startYear + 4}-07-31`;
const g = createNewGame({ managedClubId: 'muc', manager: { name: 'T', nationality: 'GER', birthYear: 1960, style: 'balanced', background: 'newcomer' } as any, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear } as any);
(g as any).simAutoManage = true;
const t0 = Date.now();
let maxDay = 0, days = 0, last = '';
while (g.calendar.currentDate < until) {
  const a = Date.now();
  if (CalendarEngine.isSeasonOver(g.calendar)) startNextSeason(g);
  else processDay(g, HEADLESS_UI);
  const dt = Date.now() - a; days++; if (dt > maxDay) maxDay = dt;
  if (dt > 400) console.log(`  langer Tag ${g.calendar.currentDate}: ${dt} ms`);
  if (g.calendar.currentDate !== last && (g.calendar.currentDate.endsWith('-01-01') || g.calendar.currentDate.endsWith('-07-01'))) {
    last = g.calendar.currentDate;
    const st = nationalState(g);
    console.log(`${g.calendar.currentDate}: national ${Math.round(JSON.stringify(st).length / 1024)} KB, Spielstand ${Math.round(JSON.stringify(g).length / 1024 / 1024 * 10) / 10} MB, Kampagnen ${(st.quals ?? []).filter((q) => !q.done).map((q) => q.key).join(' ')}, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
}
const st = nationalState(g);
console.log(`\n${days} Tage, Schnitt ${Math.round((Date.now() - t0) / days)} ms/Tag, längster Tag ${maxDay} ms`);
for (const p of st.past ?? []) console.log(`${KIND_SHORT[p.kind].padEnd(20)} ${p.year} ${p.teams.length} Teams: ${p.winner} vor ${p.runnerUp}`);
for (const q of st.quals ?? []) console.log(`${q.key}: ${q.groups.length} Gruppen, ${q.fx.length} Spiele${q.done ? `, weiter: ${q.qualified?.join(' ')}` : ''}`);
console.log('NL-Setzliste:', JSON.stringify(st.nlSeed?.NL?.map((l) => l.length)));
