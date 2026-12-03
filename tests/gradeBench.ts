// =============================================================================
// Verteilung der Spielernoten 0–10 (engine/match/rating.ts):
//   node scripts/run-ts.mjs tests/gradeBench.ts [spiele]   (SAVE=public/saves/test-50-jahre.txt für einen festen Stand)
// Misst Histogramm, Mittel/Streuung je Mannschaftsteil, Ränder (≤ 1 / ≥ 9 / 0 / 10),
// Mannschaftsschnitt nach Tordifferenz und die Note der Torschützen. Prüft Zielbereiche.
// =============================================================================
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { grade, gradeParts } from '../src/engine/match/rating';
import { finishMatch } from '../src/engine/match/finish';

const N = Number(process.argv[2] ?? 1500);
let seed = 11;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const g: any = process.env.SAVE ? (() => {
  const raw = readFileSync(process.env.SAVE!, 'utf8');
  const d = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
  const game = d.game ?? d.state ?? d;
  setEraYear(Number(game.calendar.currentDate.slice(0, 4)));
  migrateValueSet2(game);
  return game;
})() : createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Sim', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const clubs = leagueClubs(g);
const year = Number(g.calendar.currentDate.slice(0, 4));
setEraYear(year);

const hist = new Array(101).fill(0);
const byGrp: Record<string, number[]> = { GK: [], DEF: [], MID: [], ATT: [] };
const byGd: Record<number, number[]> = {};
const scorers: number[] = [], hat: number[] = [], full: number[] = [], subs: number[] = [];
const parts = { scenes: 0, silent: 0, team: 0, day: 0, n: 0 };
const sq = { scenes: 0, silent: 0, team: 0, day: 0 };
let motmSum = 0, motmN = 0, best: [number, string] = [-1, ''], worst: [number, string] = [11, ''];
for (let i = 0; i < N; i++) {
  const h = clubs[i % clubs.length];
  let a = clubs[(i * 7 + 3) % clubs.length];
  if (a === h) a = clubs[(i + 1) % clubs.length];
  const sim = new MatchSim(h, a, g.players, { year, seed: i * 977 + 13, humanClubIds: [] });
  sim.runToEnd();
  for (const T of [sim.home, sim.away]) {
    const O = T === sim.home ? sim.away : sim.home;
    const gd = Math.max(-5, Math.min(5, T.goals - O.goals));
    const tg: number[] = [];
    for (const m of T.players) {
      if (!(m.started || m.minuteIn > 0 || m.onPitch)) continue;
      const v = grade(sim, m);
      const p = gradeParts(sim, m);
      parts.scenes += p.scenes; parts.silent += p.silent; parts.team += p.team; parts.day += p.day; parts.n++;
      sq.scenes += p.scenes ** 2; sq.silent += p.silent ** 2; sq.team += p.team ** 2; sq.day += p.day ** 2;
      hist[Math.round(v * 10)]++;
      byGrp[m.group].push(v);
      if (m.started && m.minuteOut === null) full.push(v); else if (!m.started) subs.push(v);
      if (m.goals > 0) scorers.push(v);
      if (m.goals >= 3) hat.push(v);
      if (m.started) tg.push(v);
      const desc = `${v.toFixed(1)} ${m.p.lastName} (${m.group}) ${sim.home.club.name} ${sim.home.goals}:${sim.away.goals} ${sim.away.club.name} – Tore ${m.goals}, Vorl. ${m.assists}, Rot ${m.red + m.yellowRed}, Eigentor ${m.ownGoals}`;
      if (v > best[0]) best = [v, desc];
      if (v < worst[0]) worst = [v, desc];
    }
    (byGd[gd] ??= []).push(tg.reduce((s, x) => s + x, 0) / Math.max(1, tg.length));
  }
  const out = finishMatch(sim, {});
  const motm = out.result.manOfTheMatchId;
  for (const T of [sim.home, sim.away]) for (const m of T.players) if (m.id === motm) { motmSum += grade(sim, m); motmN++; }
}

const all = Object.values(byGrp).flat();
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const share = (f: (x: number) => boolean) => all.filter(f).length / all.length;
const f2 = (x: number) => x.toFixed(2);
console.log(`${N} Spiele, Jahr ${year}, ${all.length} Noten`);
console.log(`Mittel ${f2(mean(all))}  Streuung ${f2(sd(all))}  · volle 90 Min. ${f2(mean(full))} (±${f2(sd(full))}) · Einwechsler ${f2(mean(subs))} (±${f2(sd(subs))})`);
for (const k of Object.keys(byGrp)) console.log(`  ${k.padEnd(3)} ${f2(mean(byGrp[k]))} ±${f2(sd(byGrp[k]))}`);
console.log('Histogramm (ganze Noten):');
for (let n = 0; n <= 10; n++) {
  const c = hist.slice(Math.max(0, n * 10 - 5), Math.min(101, n * 10 + 5)).reduce((s, x) => s + x, 0);
  console.log(`  ${String(n).padStart(2)}  ${(c / all.length * 100).toFixed(2).padStart(6)} %  ${'#'.repeat(Math.round(c / all.length * 200))}`);
}
console.log(`Ränder: ≥ 9,0 ${(share((x) => x >= 9) * 100).toFixed(2)} % · ≤ 1,0 ${(share((x) => x <= 1) * 100).toFixed(2)} % · 10,0 ${all.filter((x) => x >= 10).length}× · 0,0 ${all.filter((x) => x <= 0).length}×`);
console.log(`Torschützen ${f2(mean(scorers))} · Dreierpacker ${f2(mean(hat))} (${hat.length}) · Spieler des Spiels ${f2(motmSum / Math.max(1, motmN))}`);
console.log('Mannschaftsschnitt (Startelf) nach Tordifferenz:');
for (let d = -5; d <= 5; d++) if (byGd[d]) console.log(`  ${d > 0 ? '+' : ''}${d}: ${f2(mean(byGd[d]))} (${byGd[d].length})`);
const n = parts.n;
console.log(`Anteile (Mittel/Streuung der Punkte): Szenen ${f2(parts.scenes / n)}/${f2(Math.sqrt(sq.scenes / n))} · still ${f2(parts.silent / n)}/${f2(Math.sqrt(sq.silent / n))} · Mannschaft ${f2(parts.team / n)}/${f2(Math.sqrt(sq.team / n))} · Tagesform ${f2(parts.day / n)}/${f2(Math.sqrt(sq.day / n))}`);
console.log(`Beste:  ${best[1]}`);
console.log(`Schlechteste: ${worst[1]}`);

// Zielbereiche (Wunsch Pascal: Start 5, alles erreichbar, Ränder nur in Ausnahmen)
const fails: string[] = [];
if (Math.abs(mean(all) - 5.1) > 0.35) fails.push(`Mittel ${f2(mean(all))} nicht bei ≈ 5`);
if (sd(full) < 0.85 || sd(full) > 1.5) fails.push(`Streuung ${f2(sd(full))} außerhalb 0,85–1,5`);
if (share((x) => x >= 9) > 0.01 || share((x) => x <= 1) > 0.01) fails.push('Ränder zu häufig');
if (all.filter((x) => x >= 10 || x <= 0).length > all.length * 0.0005) fails.push('0 oder 10 zu häufig');
if (byGd[-5] && mean(byGd[-5]) > 4) fails.push(`Mannschaft bei −5 zu gut (${f2(mean(byGd[-5]))})`);
if (byGd[5] && mean(byGd[5]) < 6) fails.push(`Mannschaft bei +5 zu schlecht (${f2(mean(byGd[5]))})`);
console.log(fails.length ? `FEHLER: ${fails.join('; ')}` : 'OK: Verteilung im Zielbereich');
process.exitCode = fails.length ? 1 : 0;
