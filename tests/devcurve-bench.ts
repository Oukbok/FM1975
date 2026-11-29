// =============================================================================
// Entwicklungskurve unter festen Bedingungen (Wunsch Pascal: Potenzial nur mit Glück und/oder sehr
// guten Trainingsbedingungen; Höhepunkt im Mittel mit 25–28):
//   node scripts/run-ts.mjs tests/devcurve-bench.ts [wiederholungen=3]
// Junge Profis (17–20) eines neuen Spiels 1995 laufen ohne Spiele 16 Jahre durch die echte
// Entwicklung (`weeklyDevelopment` + drei Bewertungsrunden je Saison) – je Gruppe feste Bedingungen:
// Trainingsfaktor × Einsatzminuten je Woche (40 Wochen Saison) × Trainerteam (Niveau = Potenzial,
// keine Decke). Ausgabe je Gruppe: Anteil ≥ wahres Potenzial − 1 bzw. ≥ Grundpotenzial − 1,
// Alter beim Höchstwert (erstes Erreichen und Mitte des Plateaus).
// Ergänzt die Messung im ganzen Spiel `DEV=1 node scripts/sim.mjs 30` (tests/simDevelopment.ts).
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { runRatingCeremony, setClubCoaching, truePotential, weeklyDevelopment, type ClubDevContext } from '../src/engine/development';
import type { Club, Player } from '../src/types';

let seed = 4711;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const REPS = Number(process.argv[2] ?? 3);
const YEAR0 = Number(process.env.YEAR ?? 1995);

const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: false, speedMs: 300, startYear: YEAR0,
});
const young = Object.values(g.players).filter((p) => !p.isYouth && p.age >= 17 && p.age <= 20 && truePotential(p) >= p.overall + 4);
console.log(`Ausgangslage ${YEAR0}: ${young.length} junge Profis (17–20, Potenzial ≥ Stärke + 4)`);

interface Cond { label: string; training: number; minutes: number; coach: boolean }
const CONDS: Cond[] = [
  { label: 'schwach  (Training 0,88, 10 Min./Woche)', training: 0.88, minutes: 10, coach: false },
  { label: 'mäßig    (0,95, 35 Min.)', training: 0.95, minutes: 35, coach: false },
  { label: 'normal   (1,00, 55 Min.)', training: 1.0, minutes: 55, coach: false },
  { label: 'gut      (1,10, 70 Min.)', training: 1.1, minutes: 70, coach: true },
  { label: 'sehr gut (1,25, 85 Min.)', training: 1.25, minutes: 85, coach: true },
  { label: 'Bank, gutes Training (1,25, 15 Min.)', training: 1.25, minutes: 15, coach: true },
];

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const pct = (a: number, b: number) => `${Math.round((a / Math.max(1, b)) * 100)} %`;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

for (const c of CONDS) {
  let n = 0, reach = 0, reachBase = 0, over = 0;
  const peakFirst: number[] = [], peakMid: number[] = [], gaps: number[] = [];
  for (let rep = 0; rep < REPS; rep++) {
    const players: Record<string, Player> = {};
    const club = { id: 'bench', shortName: 'BEN', playerIds: [] as string[] } as unknown as Club;
    for (const p0 of young) {
      const p = clone(p0);
      p.id = `${p0.id}_r${rep}`;
      p.clubId = club.id; p.injury = null as any; p.morale = 'okay';
      players[p.id] = p; club.playerIds.push(p.id);
    }
    const clubs: Record<string, Club> = { [club.id]: club };
    const ctx = (): ClubDevContext => ({ training: c.training, environment: 1 });
    const track = new Map<string, { max: number; first: number; last: number; base: number }>();
    for (let y = 0; y < 16; y++) {
      const year = YEAR0 + y;
      // Trainerteam auf Höhe des Potenzials (keine Decke) bzw. ohne Trainerteam.
      setClubCoaching(c.coach ? new Map([[club.id, { level: 84, gk: 84 }]]) : null);
      for (let w = 0; w < 52; w++) {
        const inSeason = w < 40;
        for (const p of Object.values(players)) {
          p.careerStats = p.careerStats ?? ({ minutesPlayed: 0 } as any);
          if (inSeason) p.careerStats.minutesPlayed = (p.careerStats.minutesPlayed ?? 0) + c.minutes;
        }
        weeklyDevelopment(players, clubs, year, ctx);
        const date = (m: string) => `${year + (w >= 22 ? 1 : 0)}-${m}`;
        if (w === 13) runRatingCeremony(players, clubs, 'none', 'small', date('11-03'));
        if (w === 22) runRatingCeremony(players, clubs, 'none', 'medium', date('01-02'));
        if (w === 44) runRatingCeremony(players, clubs, 'none', 'large', date('06-15'));
      }
      for (const p of Object.values(players)) {
        const t = track.get(p.id) ?? { max: 0, first: p.age, last: p.age, base: p.development.basePotential ?? 0 };
        if (p.overall > t.max) { t.max = p.overall; t.first = p.age; t.last = p.age; } else if (p.overall === t.max) t.last = p.age;
        track.set(p.id, t);
        p.age += 1;
      }
    }
    setClubCoaching(null);
    for (const p of Object.values(players)) {
      const t = track.get(p.id)!;
      const pot = truePotential(p);
      n++;
      if (t.max >= pot - 1) reach++;
      if (t.max >= t.base - 1) reachBase++;
      if (t.max > pot) over++;
      gaps.push(pot - t.max);
      peakFirst.push(t.first); peakMid.push((t.first + t.last) / 2);
    }
  }
  console.log(`${c.label.padEnd(38)} n=${n} | ≥ Potenzial−1 ${pct(reach, n)} (über ${pct(over, n)}, Ø Abstand ${avg(gaps).toFixed(1)}) | ≥ Grundpotenzial−1 ${pct(reachBase, n)} | Höchstwert mit Ø ${avg(peakFirst).toFixed(1)} J. (Plateau-Mitte ${avg(peakMid).toFixed(1)})`);
}
