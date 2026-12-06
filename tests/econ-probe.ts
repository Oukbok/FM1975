// =============================================================================
// Wirtschafts-Abgleich (12/2026): eine Saison ab START (Deutschland) spielen und die Summe der
// 1. Liga mit den echten Zahlen vergleichen (DFL-Wirtschaftsreport: Umsatz und Anteile der Erlösarten).
//   START=2024 node scripts/run-ts.mjs tests/econ-probe.ts
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { leagueClubs } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { economyScale } from '../src/engine/economy';
import { merchGlobalAnnual } from '../src/engine/sponsorship';
import type { Game } from '../src/game/state';

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const year = Number(process.env.START ?? 2024);
const g: Game = createNewGame({
  managedClubId: 'mgl', manager: { name: 'T', nationality: 'GER', birthYear: year - 40, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: year, country: 'ger',
} as any);
(g as any).simAutoManage = true;
const ids = leagueClubs(g).map((c) => c.id);
let guard = 0;
while (!CalendarEngine.isSeasonOver(g.calendar)) { processDay(g, HEADLESS_UI); if (++guard > 1000) throw new Error('Saison endet nicht'); }
// Vor dem Saisonwechsel lesen: alle Vereine der Liga, auch Absteiger.
const eur = 1 / 1.95583; // intern immer DM
const recs = ids.map((id) => g.clubs[id]?.finances.income).filter(Boolean) as Record<string, number>[];
const sumK = (k: string) => recs.reduce((a, r) => a + (r[k] ?? 0), 0);
const kinds = ['ticketSales', 'tvMoney', 'sponsorship', 'merchandise', 'prizeMoney', 'catering', 'advertising', 'commercial', 'membership', 'matchday', 'other'];
const per = recs.map((r) => kinds.reduce((a, k) => a + (r[k] ?? 0), 0)).sort((a, b) => a - b);
const tot = per.reduce((a, b) => a + b, 0);
const trf = sumK('transferIncome');
const M = (v: number) => `${(v * eur / 1e6).toFixed(0)} Mio. €`;
const pct = (v: number) => `${(100 * v / (tot + trf)).toFixed(1)} %`;
const inc = sumK;
const match = inc('ticketSales') + inc('catering') + inc('matchday');
const ad = inc('sponsorship') + inc('advertising') + inc('commercial');
console.log(`Saison ${year}/${(year + 1) % 100}: ${recs.length} Vereine, Umsatz 1. Liga ${M(tot)} ohne Transfers, ${M(tot + trf)} mit (economyScale ${economyScale(year).toFixed(1)})`);
console.log(`  Median ${M(per[per.length >> 1])}, Spitze ${M(per[per.length - 1])}, Schluss ${M(per[0])} (ohne Transfers)`);
console.log(`  Spielbetrieb ${pct(match)} · Werbung ${pct(ad)} · Medien ${pct(inc('tvMoney') + inc('prizeMoney'))} · Transfer ${pct(inc('transferIncome'))} · Fanartikel ${pct(inc('merchandise'))} · Sonstige ${pct(inc('membership') + inc('other'))}`);
const wq = ids.map((id) => g.clubs[id]).filter(Boolean).map((c) => { const e = c.finances.expenses as any; const r = kinds.reduce((a, k) => a + ((c.finances.income as any)[k] ?? 0), 0); return ((e.wages ?? 0) + (e.staffWages ?? 0)) / Math.max(1, r); }).sort((a, b) => a - b);
console.log(`  Personalkosten/Umsatz Median ${(wq[wq.length >> 1] * 100).toFixed(0)} %`);
const glob = ids.map((id) => g.clubs[id]).filter(Boolean).map((c) => merchGlobalAnnual(c, year, 1)).sort((a, b) => b - a);
console.log(`  Fanartikel ${M(sumK('merchandise'))}, davon weltweit ≈ ${M(glob.reduce((a, b) => a + b, 0))} (Spitze ${M(glob[0])}, 5. ${M(glob[4])})`);
