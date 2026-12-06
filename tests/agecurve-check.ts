// =============================================================================
// Alterskurve: Startwerte = laufendes Spiel? (Wunsch Pascal 12/2026)
//   node scripts/run-ts.mjs tests/agecurve-check.ts [jahre=1975,2005]
// Profis (Feldspieler und Torhüter, 26–28) eines neuen Spiels laufen zehn Jahre durch die
// echte Entwicklung (`weeklyDevelopment` + drei Bewertungsrunden je Saison, Training 1,0,
// 55 Minuten je Woche). Je Alter: Ø Verlust gegen den eigenen Höchstwert im Spiel neben dem
// erwarteten Abbau der Startwerte (engine/ageCurve.ts `expectedDecline`, je Spieler mit seiner
// Langlebigkeit). Prüft, dass beide höchstens 1,5 Punkte auseinanderliegen.
// Teil 2 – Werte nach Alter (engine/careerShape.ts): Profis 20–21 laufen 13 Jahre durch das Spiel;
// alle drei Jahre wird jeder im selben Alter mit derselben Stärke neu erzeugt (createPlayer).
// Vergleich „Körper − Kopf“ je Alter; Prüfung: Abweichung im Mittel über alle Alter höchstens 2 Punkte (gemessen 0–1,5)
// (einzelne Alter schwanken um ±2 – zufällige Stichprobe).
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { runRatingCeremony, weeklyDevelopment, type ClubDevContext } from '../src/engine/development';
import { expectedDecline } from '../src/engine/ageCurve';
import { longevity } from '../src/engine/talent';
import { createPlayer } from '../src/engine/playerFactory';
import { seededRng } from '../src/game/legendFactory';
import type { Club, Player } from '../src/types';

let seed = 4711;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const YEARS = (process.argv[2] ?? '1975,2005').split(',').map(Number);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
let fails = 0;

for (const Y of YEARS) for (const gk of [false, true]) {
  const g = createNewGame({
    managedClubId: 'fra', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: false, speedMs: 0, startYear: Y, legends: false,
  } as any);
  const pick = Object.values(g.players).filter((p) => !p.isYouth && p.age >= 26 && p.age <= 28 && (p.naturalPosition === 'TW') === gk && p.overall >= 60);
  const players: Record<string, Player> = {};
  const club = { id: 'bench', shortName: 'BEN', playerIds: [] as string[] } as unknown as Club;
  for (const p0 of pick) {
    const p = JSON.parse(JSON.stringify(p0)) as Player;
    p.clubId = club.id; p.injury = null; p.morale = 'okay';
    players[p.id] = p; club.playerIds.push(p.id);
  }
  const ctx = (): ClubDevContext => ({ training: 1.0, environment: 1 });
  const peak = new Map<string, number>();
  const age0 = new Map<string, number>();
  for (const p of Object.values(players)) { peak.set(p.id, p.overall); age0.set(p.id, p.age); }
  const byAge = new Map<number, { real: number[]; exp: number[] }>();
  for (let y = 0; y < 10; y++) {
    const year = Y + y;
    for (let w = 0; w < 52; w++) {
      for (const p of Object.values(players)) if (w < 40) p.careerStats.minutesPlayed = (p.careerStats.minutesPlayed ?? 0) + 55;
      weeklyDevelopment(players, { [club.id]: club }, year, ctx);
      const date = (m: string) => `${year + (w >= 22 ? 1 : 0)}-${m}`;
      if (w === 13) runRatingCeremony(players, { [club.id]: club }, 'none', 'small', date('11-03'));
      if (w === 22) runRatingCeremony(players, { [club.id]: club }, 'none', 'medium', date('01-02'));
      if (w === 44) runRatingCeremony(players, { [club.id]: club }, 'none', 'large', date('06-15'));
      if (w === 26) for (const p of Object.values(players)) {
        // Mitte des Lebensjahres: Vergleich mit der Rechnung der Startwerte.
        const e = byAge.get(p.age) ?? { real: [], exp: [] };
        e.real.push(peak.get(p.id)! - p.overall);
        const o = { longevity: longevity(p), gk };
        e.exp.push(expectedDecline(p.age, { ...o, year }) - expectedDecline(age0.get(p.id)!, { ...o, year: Y }));
        byAge.set(p.age, e);
      }
      for (const p of Object.values(players)) peak.set(p.id, Math.max(peak.get(p.id)!, p.overall));
    }
    for (const p of Object.values(players)) p.age += 1;
  }
  console.log(`\n${Y} ${gk ? 'Torhüter' : 'Feldspieler'} (${pick.length}): Alter | Verlust im Spiel | erwartet (Startwerte)`);
  for (const [age, e] of [...byAge.entries()].sort((a, b) => a[0] - b[0])) {
    if (e.real.length < 5) continue;
    const r = avg(e.real), x = avg(e.exp);
    const bad = Math.abs(r - x) > 1.5 && age <= 35;
    if (bad) fails++;
    console.log(`  ${age} | ${r.toFixed(1).padStart(5)} | ${x.toFixed(1).padStart(5)}${bad ? '  ← Abweichung' : ''}`);
  }
}
// --- Teil 2: Körper − Kopf ---------------------------------------------------
const BODY = ['speed', 'acceleration', 'stamina', 'jumping', 'agility', 'strength'];
const MIND = ['decisions', 'positioning', 'vision', 'composure', 'interceptions', 'concentration', 'offTheBall', 'marking'];
const at = (p: Player, ks: string[]) => ks.reduce((a, k) => a + ((p.attributes as unknown as Record<string, number>)[k] ?? 0), 0) / ks.length;
for (const Y of YEARS) {
  const g = createNewGame({
    managedClubId: 'fra', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: false, speedMs: 0, startYear: Y, legends: false,
  } as any);
  const players: Record<string, Player> = {};
  const club = { id: 'bench', shortName: 'BEN', playerIds: [] as string[] } as unknown as Club;
  for (const p0 of Object.values(g.players).filter((p) => !p.isYouth && p.age >= 20 && p.age <= 21 && p.naturalPosition !== 'TW')) {
    const p = JSON.parse(JSON.stringify(p0)) as Player;
    p.clubId = club.id; p.injury = null; players[p.id] = p; club.playerIds.push(p.id);
  }
  const ctx = (): ClubDevContext => ({ training: 1.0, environment: 1 });
  const res = new Map<number, { g: number[]; s: number[] }>();
  for (let y = 0; y < 14; y++) {
    const year = Y + y;
    for (let w = 0; w < 52; w++) {
      for (const p of Object.values(players)) if (w < 40) p.careerStats.minutesPlayed = (p.careerStats.minutesPlayed ?? 0) + 55;
      weeklyDevelopment(players, { [club.id]: club }, year, ctx);
      const date = (m: string) => `${year + (w >= 22 ? 1 : 0)}-${m}`;
      if (w === 13) runRatingCeremony(players, { [club.id]: club }, 'none', 'small', date('11-03'));
      if (w === 22) runRatingCeremony(players, { [club.id]: club }, 'none', 'medium', date('01-02'));
      if (w === 44) runRatingCeremony(players, { [club.id]: club }, 'none', 'large', date('06-15'));
    }
    for (const p of Object.values(players)) p.age += 1;
    if (y % 3 !== 2) continue;
    for (const p of Object.values(players)) {
      const e = res.get(p.age) ?? { g: [], s: [] };
      e.g.push(at(p, BODY) - at(p, MIND));
      const q = createPlayer({ id: `${p.id}x${y}`, clubId: 'c', pos: p.naturalPosition, age: p.age, strength: p.overall, year: year + 1, date: `${year + 1}-07-01`, rng: seededRng(p.id + y) });
      e.s.push(at(q, BODY) - at(q, MIND));
      res.set(p.age, e);
    }
  }
  console.log(`\n${Y} Körper − Kopf (Feldspieler): Alter | im Spiel | neu erzeugt`);
  const diffs: number[] = [];
  for (const [age, e] of [...res.entries()].sort((a, b) => a[0] - b[0])) {
    if (e.g.length < 5) continue;
    diffs.push(avg(e.g) - avg(e.s));
    console.log(`  ${age} | ${avg(e.g).toFixed(1).padStart(5)} | ${avg(e.s).toFixed(1).padStart(5)}`);
  }
  console.log(`  Ø Abweichung (im Spiel − neu erzeugt) ${avg(diffs).toFixed(1)}`);
  if (Math.abs(avg(diffs)) > 2) { fails++; console.log('  ← zu weit auseinander'); }
}

console.log(fails ? `\n${fails} Abweichungen > 1,5 Punkte` : '\nok: Startwerte folgen dem Abbau und der Reifung im Spiel');
process.exit(fails ? 1 : 0);
