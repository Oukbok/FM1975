// Marktwert-Auswertung eines Spielstands: SAVE=public/saves/test-50-jahre.txt node scripts/run-ts.mjs tests/mv-analyze.ts
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { economyScale, DM_PER_EUR } from '../src/engine/economy';
import { marketValueFor } from '../src/engine/clubEconomy';
import { worldClubs, WP_FIELD as W } from '../src/game/worldPool';
import { marketWage } from '../src/engine/wageModel';
const raw = readFileSync(process.env.SAVE ?? 'public/saves/test-50-jahre.txt', 'utf8');
const g: any = JSON.parse(decompressFromUTF16(raw.slice(4))!).game;
const date: string = g.calendar.currentDate;
const year = Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 7 ? 1 : 0);
const eur = (v: number) => (v * economyScale(year)) / (year >= 2002 ? DM_PER_EUR : 1);
const wc = worldClubs(g);
type R = { ov: number; age: number; v: number; lg: string; wage?: number };
const rows: R[] = [];
for (const p of Object.values<any>(g.players)) {
  if (!p.clubId || p.retired) continue;
  const c = g.clubs[p.clubId];
  const tier = c?.finances?.leagueTier ?? 1;
  rows.push({ ov: p.overall, age: p.age, v: eur(marketValueFor(p, year)), lg: `GER${tier}`, wage: eur(p.contract.wage * 52) });
}
for (const w of g.worldPool.p) {
  if (w[W.youth]) continue;
  const ci = wc.get(w[W.club]); const lg = ci ? `${ci.country.slice(0, 3).toUpperCase()}${ci.level}` : '?';
  const age = year - w[W.born];
  rows.push({ ov: w[W.ov], age, v: eur(marketValueFor({ age, overall: w[W.ov], development: { basePotential: w[W.pot] } } as any, year)), lg });
}
const M = (x: number) => (x / 1e6).toFixed(2);
console.log('Jahr', year, 'Datum', date, 'Spieler', rows.length, 'Skala', economyScale(year).toFixed(2));
rows.sort((a, b) => b.v - a.v);
for (const r of [1, 5, 10, 25, 50, 100, 200, 500, 1000, 2000]) if (rows[r - 1]) console.log(`Rang ${r}: ${M(rows[r - 1].v)} Mio (Stärke ${rows[r - 1].ov}, ${rows[r - 1].age} J, ${rows[r - 1].lg})`);
const byOv: Record<number, number[]> = {};
for (const r of rows) (byOv[r.ov] ??= []).push(r.v);
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
console.log('Stärke: Anzahl / Median Mio');
for (const ov of Object.keys(byOv).map(Number).sort((a, b) => b - a)) if (ov >= 55) console.log(ov, byOv[ov].length, M(med(byOv[ov])));
const byLg: Record<string, R[]> = {};
for (const r of rows) (byLg[r.lg] ??= []).push(r);
console.log('Liga: Spieler / Schnitt-Stärke / Schnitt Mio / Median Mio / Summe Mrd');
for (const [k, a] of Object.entries(byLg).sort((x, y) => y[1].reduce((s, r) => s + r.v, 0) - x[1].reduce((s, r) => s + r.v, 0)).slice(0, 25))
  console.log(k, a.length, (a.reduce((s, r) => s + r.ov, 0) / a.length).toFixed(1), M(a.reduce((s, r) => s + r.v, 0) / a.length), M(med(a.map((r) => r.v))), (a.reduce((s, r) => s + r.v, 0) / 1e9).toFixed(2));
// Vereine (Deutschland): Summe der 25 wertvollsten Spieler je Verein
const clubSum: Record<string, { n: string; lg: string; v: number[] }> = {};
for (const p of Object.values<any>(g.players)) {
  if (!p.clubId || p.retired || p.youth) continue;
  const c = g.clubs[p.clubId]; if (!c || c.guest || /^(eu_|w_|am)/.test(c.id)) continue;
  (clubSum[c.id] ??= { n: c.name, lg: `GER${c.finances?.leagueTier ?? 1}`, v: [] }).v.push(eur(marketValueFor(p, year)));
}
for (const w of g.worldPool.p) {
  if (w[W.youth]) continue; const ci = wc.get(w[W.club]); if (!ci || ci.country !== 'Deutschland') continue;
  const age = year - w[W.born];
  (clubSum[ci.id] ??= { n: ci.name, lg: `DEU${ci.level}`, v: [] }).v.push(eur(marketValueFor({ age, overall: w[W.ov], development: { basePotential: w[W.pot] } } as any, year)));
}
const cs = Object.values(clubSum).map((c) => ({ ...c, s: c.v.sort((a, b) => b - a).slice(0, 25).reduce((a, b) => a + b, 0) })).sort((a, b) => b.s - a.s);
for (const lg of ['GER1', 'DEU2', 'DEU3']) { const a = cs.filter((c) => c.lg === lg); console.log(lg, a.length, 'Summe Mrd', (a.reduce((s, c) => s + c.s, 0) / 1e9).toFixed(2), a.slice(0, 20).map((c) => `${c.n} ${M(c.s)}`).join(' | ')); }
