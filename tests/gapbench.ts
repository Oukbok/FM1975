// Stärkeunterschied → Ergebnis: eigener Verein des Spielstands (Standard 50-Jahre-Stand, Frankfurt Rot) gegen
// alle Vereine mit Kader. Aufruf: node scripts/run-ts.mjs tests/gapbench.ts [n]  (SAVE=…, FAV=<clubId>, LEAGUES=1).
// Spalte „Diff“ = Mannschaftsstärke vor einem Sahnetag (sim.ts underdogDay).
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { migrateValueSet2 } from '../src/game/valueSet2Migration';
import { setEraYear } from '../src/engine/positions';
import { MatchSim, START_GAP } from '../src/engine/match/sim';
import { onPitch } from '../src/engine/match/state';
import { rating } from '../src/engine/match/team';

const raw = readFileSync(process.env.SAVE ?? 'public/saves/test-50-jahre.txt', 'utf8');
const d = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g: any = d.game ?? d.state ?? d;
const year = Number(g.calendar.currentDate.slice(0, 4));
setEraYear(year); migrateValueSet2(g);
const P = g.players;
const all: any[] = Object.values(g.clubs ?? {}).length ? Object.values(g.clubs) : g.clubList;
const withSquad = all.filter((c: any) => c.playerIds?.filter((id: string) => P[id]).length >= 16);
const me = all.find((c: any) => c.id === g.managedClubId);
const bra = all.filter((c: any) => /bratisl/i.test(c.name));
console.log('Jahr', year, 'Vereine mit Kader', withSquad.length, 'von', all.length, '| eigener', me?.name, '| Bratislava:', bra.map((c: any) => c.name + ' ' + c.playerIds?.length).join(', '));
const N = Number(process.argv[2] ?? 60);
const str = (s: MatchSim, side: 'home' | 'away') => onPitch(s.team(side)).reduce((x: number, m: any) => x + rating(m), 0) / 11;
type Acc = { n: number; gF: number; gA: number; w: number; dr: number; sF: number; sA: number; xF: number; xA: number; pos: number; sMe: number; sOp: number; sOpEnd: number; sMeEnd: number; big: number; momMe: number };
const buckets = new Map<number, Acc>();
const fav = process.env.FAV ? all.find((c: any) => c.id === process.env.FAV) : me;
const opps = withSquad.filter((c: any) => c.id !== fav.id);
let seed = 1, upN = 0, upW = 0;
for (const o of opps) {
  for (let i = 0; i < Math.max(1, Math.round(N * 40 / opps.length)); i++) {
    const meHome = i % 2 === 1;
    const s = new MatchSim(meHome ? fav : o, meHome ? o : fav, P, { year, seed: seed++, humanClubIds: [], competition: 'Europapokal' } as any);
    const ms = meHome ? 'home' : 'away', os = meHome ? 'away' : 'home';
    const b = str(s, os), a = b + START_GAP.v;
    const up = s.upset != null;
    if (up) upN++;
    s.runToEnd();
    const gap = Math.round((a - b) / 5) * 5;
    const k = buckets.get(gap) ?? { n: 0, gF: 0, gA: 0, w: 0, dr: 0, sF: 0, sA: 0, xF: 0, xA: 0, pos: 0, sMe: 0, sOp: 0, sOpEnd: 0, sMeEnd: 0, big: 0, momMe: 0 };
    const M = s.team(ms), O = s.team(os);
    k.n++; k.gF += M.goals; k.gA += O.goals; if (M.goals > O.goals) k.w++; else if (M.goals === O.goals) k.dr++;
    k.sF += M.stats.shots; k.sA += O.stats.shots; k.xF += M.stats.xg; k.xA += O.stats.xg;
    k.pos += M.stats.possession / Math.max(1, M.stats.possession + O.stats.possession);
    k.sMe += a; k.sOp += b; k.sOpEnd += str(s, os); k.sMeEnd += str(s, ms);
    if (M.goals - O.goals >= 4) k.big++;
    if (up && M.goals < O.goals) upW++;
    const mom = s.momentum.filter((v) => v != null && Math.abs(v) >= 0.02);
    k.momMe += mom.filter((v) => (meHome ? v > 0 : v < 0)).length / Math.max(1, mom.length);
    buckets.set(gap, k);
  }
}
console.log('Sahnetage', upN, 'davon Außenseitersiege', upW);
console.log('Diff  Spiele  Stärke(Start→Ende) Fav/Geg   Sieg   Remis  Tore F:G   Schüsse F:G  xG F:G     Ballbes.  ≥4 Tore Vorsprung  Momentum-Balken Fav');
for (const [gap, k] of [...buckets].sort((x, y) => x[0] - y[0])) {
  const f = (v: number) => (v / k.n).toFixed(1);
  console.log(`${String(gap).padStart(4)} ${String(k.n).padStart(6)}   ${f(k.sMe)}→${f(k.sMeEnd)} / ${f(k.sOp)}→${f(k.sOpEnd)}   ${(k.w / k.n * 100).toFixed(0).padStart(4)}%  ${(k.dr / k.n * 100).toFixed(0).padStart(4)}%   ${f(k.gF)}:${f(k.gA)}     ${f(k.sF)}:${f(k.sA)}    ${(k.xF / k.n).toFixed(2)}:${(k.xA / k.n).toFixed(2)}   ${(k.pos / k.n * 100).toFixed(0)}%     ${(k.big / k.n * 100).toFixed(0)}%     ${(k.momMe / k.n * 100).toFixed(0)}%`);
}
if (process.env.LEAGUES) {
  const byDiv = new Map<string, number[]>();
  for (const c of withSquad) {
    const ids = c.playerIds.map((id: string) => P[id]).filter(Boolean).sort((a: any, b: any) => b.overall - a.overall).slice(0, 11);
    const s = new MatchSim(c, opps[0] === c ? opps[1] : opps[0], P, { year, seed: 1, humanClubIds: [] } as any);
    const k = String(c.division ?? c.leagueId ?? '?');
    (byDiv.get(k) ?? byDiv.set(k, []).get(k)!).push(Math.round(str(s, 'home')));
  }
  for (const [k, v] of byDiv) console.log('Liga', k, v.sort((a, b) => b - a).join(' '));
}
