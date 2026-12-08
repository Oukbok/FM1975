// Spielstände für Screenshots von Sommertournee/Weihnachtsfeier (tests/trips-shots.mjs):
//   node scripts/run-ts.mjs tests/trips-prep.ts <ordner>
// → trips-1975-07.txt (Frankfurt Rot, Saisonstart), trips-1975-11.txt (Ende November), trips-2017-07.txt (Topverein 2017)
import { writeFileSync, mkdirSync } from 'node:fs';
import { compressToUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { HEADLESS_UI, processDay } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { leaguesFor, leaguePreview } from '../src/screens/newgame/clubPreview';
import type { Game } from '../src/game/state';
import { planEvent, busyDays } from '../src/game/calendarPlans';
import { tourOffers, xmasCost } from '../src/game/clubTrips';
import { xmasDefs } from '../src/data/clubTrips';
import { addDaysUTC } from '../src/data/activities';
import { SAVE_VERSION } from '../src/engine/save';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null), setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear(),
};
const dir = process.argv[2] || 'test-output/trips';
mkdirSync(dir, { recursive: true });
const mgr = { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'ex_pro', startMode: 'manager' } as any;
const write = (g: Game, file: string) => {
  const c = g.clubs[g.managedClubId];
  const data = { meta: { slot: 'sim', name: file, managerName: 'Test', clubName: c.name, clubId: c.id, season: g.season, gameDate: g.calendar.currentDate, savedAt: new Date().toISOString(), version: SAVE_VERSION }, game: g };
  writeFileSync(`${dir}/${file}`, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
  console.log(`${dir}/${file}: ${c.name}, ${g.calendar.currentDate}, Ruf ${c.reputation}`);
};

const tick = (g: Game) => { if (!processDay(g, HEADLESS_UI)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, HEADLESS_UI); } } };
const free = (g: Game, from: string, days: number) => {
  const busy = busyDays(g);
  const match = new Set(g.fixtures.filter((m) => m.involvesPlayerClub).map((m) => m.date));
  for (let d = from, i = 0; i < 60; i++, d = addDaysUTC(d, 1)) {
    let ok = true;
    for (let k = 0; k < days; k++) { const x = addDaysUTC(d, k); if (busy.has(x) || match.has(x)) ok = false; }
    if (ok) return d;
  }
  return from;
};
function runTour(g: Game, id: string, file: string) {
  const o = tourOffers(g).find((x) => x.def.id === id)!;
  const start = free(g, addDaysUTC(g.calendar.currentDate, 2), o.days);
  const e = planEvent(g, 'tour', start, o.days, 0, { tourId: id, money: o.fee }, `Sommertournee: ${o.name}`, () => undefined);
  if (e) throw new Error(e);
  const end = addDaysUTC(start, o.days - 1);
  let n = 0;
  while (g.calendar.currentDate <= end && n++ < 40) tick(g);
  write(g, file);
}
const g = createNewGame({ managedClubId: 'fra', manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 } as any);
write(g, 'trips-1975-07.txt');
let guard = 0;
while (g.calendar.currentDate < '1975-11-29' && guard++ < 200) {
  if (!processDay(g, HEADLESS_UI)) { const due = findOwnMatchDue(g); if (due) { quickSimOwnMatch(g, due); processDay(g, HEADLESS_UI); } }
}
write(g, 'trips-1975-11.txt');
{
  const d = xmasDefs(1975).find((x) => x.id === 'gasthaus')!;
  const day = free(g, '1975-12-01', 1);
  const e = planEvent(g, 'xmas', day, 1, xmasCost(g, d, ['family']), { xmasId: d.id, guests: ['family'] }, `Weihnachtsfeier: ${d.label}`, () => undefined);
  if (e) throw new Error(e);
  let n = 0;
  while (g.calendar.currentDate <= day && n++ < 40) tick(g);
  write(g, 'trips-1975-12-xmasdone.txt');
}
runTour(createNewGame({ managedClubId: 'fra', manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 } as any), 'kuestenturnier', 'trips-1975-07-tourdone.txt');

const lgs = leaguesFor('ger', 2017).filter((l) => l.tier === 1);
const top = leaguePreview(lgs[0].key, 'ger', 2017)[0].id;
const g2 = createNewGame({ managedClubId: top, manager: mgr, difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: 2017 } as any);
write(g2, 'trips-2017-07.txt');
runTour(g2, 'asien', 'trips-2017-07-tourdone.txt');
