// =============================================================================
// Gehalts-Bericht (Messung „Gehaltsstruktur über die Epochen“):
//   WAGES=1 node scripts/sim.mjs 50       (je Saison + Zusammenfassung je Jahrzehnt)
//   node scripts/run-ts.mjs tests/wage-probe.ts public/saves/test-50-jahre.txt
// Gemessen (Jahresgehälter in der Anzeige-Währung des Jahres: DM bis 2001, € ab 2002):
//   Liga = Spieler der voll simulierten Liga, Welt = alle Spieler mit Verein
//   (volle Spieler mit Vertrag + Weltspieler mit Marktgehalt wie im Transfermarkt).
//   Ø Top-10/Top-50, Median, Gehaltsquote der Vereine, Verteilung der ≥ 85er auf
//   Vereine (Häufung), Finanzlage (Verschuldung).
// =============================================================================
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { leagueClubs } from '../src/game/seasonMatchday';
import { economyScale, DM_PER_EUR } from '../src/engine/economy';
import { WP_FIELD as W, worldPlayerWage } from '../src/game/worldPool';

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const med = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return t[t.length >> 1] ?? 0; };

export interface WageRow {
  y: number; lTop10: number; lTop50: number; lMed: number; wTop10: number; wTop50: number;
  quota: number; quotaTop: number; stars: number; starClubs: number; starMax: number; maxClub: string;
  debt: number; debtMin: number; topRev: number; topWage: number; ovTop: number;
}
export const wageRows: WageRow[] = [];

/** Jahresgehalt in Anzeige-Währung (Mio.). */
function annual(weekly: number, year: number): number {
  return (weekly * 52 * economyScale(year)) / (year > 2001 ? DM_PER_EUR : 1) / 1e6;
}

export function wageSnapshot(g: Game, label = ''): WageRow {
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const lc = leagueClubs(g);
  const lids = new Set(lc.map((c) => c.id));
  const league = lc.flatMap((c) => c.playerIds.map((id) => g.players[id]).filter(Boolean)) as Player[];
  const lw = league.map((p) => annual(p.contract.weeklyWage, year)).sort((a, b) => b - a);
  // Welt: volle Spieler mit Verein (ohne Weltmarkierung) + Weltspieler (Marktgehalt)
  const full = Object.values(g.players).filter((p) => p.clubId && !(p as { world?: boolean }).world);
  const ww = full.map((p) => annual(p.contract.weeklyWage, year));
  const seen = new Set(full.map((p) => p.id));
  for (const w of g.worldPool?.p ?? []) {
    if (w[W.youth] || seen.has(w[W.id])) continue;
    ww.push(annual(worldPlayerWage(g, w[W.club], w[W.ov], year), year));
  }
  ww.sort((a, b) => b - a);
  const hs = lc.map((c) => ({ c, h: c.finances.seasonHistory?.[c.finances.seasonHistory.length - 1] })).filter((x) => x.h && x.h.revenue > 0);
  const quota = med(hs.map((x) => x.h!.wageRatio));
  const topH = [...hs].sort((a, b) => b.h!.revenue - a.h!.revenue)[0];
  // Stars (≥ 85) je Verein der Liga
  const byClub = new Map<string, number>();
  for (const p of league) if (p.overall >= 85) byClub.set(p.clubId, (byClub.get(p.clubId) ?? 0) + 1);
  const starMax = Math.max(0, ...byClub.values());
  const maxClub = [...byClub.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const cur = year > 2001 ? DM_PER_EUR : 1;
  const debtors = lc.filter((c) => c.finances.balance < 0);
  const topPlayer = [...league].sort((a, b) => b.contract.weeklyWage - a.contract.weeklyWage)[0];
  const row: WageRow = {
    y: year, lTop10: avg(lw.slice(0, 10)), lTop50: avg(lw.slice(0, 50)), lMed: med(lw),
    wTop10: avg(ww.slice(0, 10)), wTop50: avg(ww.slice(0, 50)),
    quota, quotaTop: topH?.h?.wageRatio ?? 0,
    stars: [...byClub.values()].reduce((a, b) => a + b, 0), starClubs: byClub.size, starMax, maxClub: g.clubs[maxClub]?.shortName ?? maxClub,
    debt: debtors.length, debtMin: Math.min(0, ...hs.map((x) => x.c.finances.balance / x.h!.revenue)),
    topRev: topH ? topH.h!.revenue / cur / 1e6 : 0, topWage: lw[0] ?? 0, ovTop: topPlayer?.overall ?? 0,
  };
  void lids;
  const cu = year > 2001 ? '€' : 'DM';
  console.log(`   WAGES${label} ${year} (${cu}, Mio./Jahr) Liga Top1 ${row.topWage.toFixed(2)} (St. ${row.ovTop}) Top10 ${row.lTop10.toFixed(2)} Top50 ${row.lTop50.toFixed(2)} Median ${row.lMed.toFixed(2)} | Welt Top10 ${row.wTop10.toFixed(2)} Top50 ${row.wTop50.toFixed(2)} | Quote Median ${(quota * 100).toFixed(0)} % Spitze ${(row.quotaTop * 100).toFixed(0)} % (Umsatz ${row.topRev.toFixed(0)}) | ≥85: ${row.stars} auf ${row.starClubs} Vereine, max ${row.starMax} (${row.maxClub}) | Minus ${row.debt} Vereine, tiefstes ${(row.debtMin * 100).toFixed(0)} % Umsatz`);
  return row;
}

export function wagesReport(g: Game): void { wageRows.push(wageSnapshot(g)); }

export function wagesSummary(): void {
  console.log('\nGEHÄLTER je Jahrzehnt (Mio./Jahr, DM bis 2001, € ab 2002):');
  console.log('Jahrzehnt | Liga Top1 | Top10 | Top50 | Median | Welt Top10 | Top50 | Quote Med | Quote Spitze | ≥85 je Verein max | Vereine mit ≥85 | Vereine im Minus');
  for (let d = 1970; d <= 2090; d += 10) {
    const r = wageRows.filter((x) => x.y >= d && x.y < d + 10);
    if (!r.length) continue;
    const f = (k: keyof WageRow, n = 2) => avg(r.map((x) => x[k] as number)).toFixed(n);
    console.log(`${d}er | ${f('topWage')} | ${f('lTop10')} | ${f('lTop50')} | ${f('lMed')} | ${f('wTop10')} | ${f('wTop50')} | ${(avg(r.map((x) => x.quota)) * 100).toFixed(0)} % | ${(avg(r.map((x) => x.quotaTop)) * 100).toFixed(0)} % | ${f('starMax', 1)} | ${f('starClubs', 1)} | ${f('debt', 1)}`);
  }
}
