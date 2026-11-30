// =============================================================================
// Finanzniveau je Startjahr (Wunsch Pascal: Start in späteren Jahren realistisch).
// Neues Spiel im Startjahr → eine Saison ohne UI → Erlöse der 1. Liga je Verein
// (ohne Transfers) in der Anzeigewährung, Median/Spanne/Mix gegen die Recherche
// (docs/research/finanzen-startjahre.md).
//   node scripts/run-ts.mjs tests/finstart-probe.ts [jahre=1975,1985,1995,2005,2015,2025] [verein=mgl]
//   ROWS=1 zusätzlich jede Zeile der Liga.
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { leagueClubs } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import { DM_PER_EUR } from '../src/engine/economy';
import { Game } from '../src/game/state';
import { legacyFx } from '../src/engine/clubLegacy';
import { composeHome } from '../src/game/worldCompose';
import { lowerTierPlan } from '../src/game/lowerTierStart';

/** Verein: ID oder „t2:n“/„t3:n“ = n-ter Verein der 2./3. Ebene im Startjahr. */
function pickClub(spec: string, y: number): string {
  const m = /^t(\d):(\d+)$/.exec(spec);
  if (!m) return spec;
  const tier = Number(m[1]), n = Number(m[2]);
  if (tier >= 3) return lowerTierPlan('ger', y).find((d) => d.meta.tier === tier)?.clubs[n]?.id ?? 'mgl';
  const comp = composeHome('ger', y)!;
  const list = tier === 1 ? comp.tier1.map((s) => s.id) : comp.second.flatMap((s) => s.clubs.map((x: any) => x.id ?? x));
  return list[n] ?? 'mgl';
}

const years = (process.argv[2] ?? '1975,1985,1995,2005,2015,2025').split(',').map(Number);
const clubSpec = process.argv[3] ?? 'mgl';

/** Recherche (je Verein der 1. Liga, ohne Transfers; DM bis 2001, € ab 2002): Median, Spitze. */
export const REAL: Record<number, { med: number; top: number; note: string }> = {
  1975: { med: 4.5, top: 9, note: 'Modellbasis (finances-research-1975.md)' },
  1985: { med: 13, top: 35, note: 'BL ≈ 280–300 Mio. DM, Bayern ≈ 35 Mio. DM' },
  1995: { med: 30, top: 110, note: 'BL ≈ 650–700 Mio. DM ohne Transfers, Bayern ≈ 110 Mio. DM' },
  2005: { med: 55, top: 190, note: 'BL 1,32 Mrd. € ohne Transfers, Bayern ≈ 190 Mio. €' },
  2015: { med: 95, top: 475, note: 'BL 2,39 Mrd. € ohne Transfers, Bayern ≈ 475 Mio. €' },
  2025: { med: 165, top: 800, note: 'BL 4,25 Mrd. € ohne Transfers, Bayern ≈ 800 Mio. €' },
};

let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const med = (xs: number[]) => { const t = [...xs].sort((a, b) => a - b); return t.length ? (t[(t.length - 1) >> 1] + t[t.length >> 1]) / 2 : 0; };

for (const y of years) {
  seed = 1975 + y;
  const clubId = pickClub(clubSpec, y);
  const g: Game = createNewGame({
    managedClubId: clubId,
    manager: { name: 'Probe', nationality: 'GER', birthYear: y - 40, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear: y, country: 'ger',
  } as any);
  (g as any).simAutoManage = true;
  let guard = 0;
  while (!CalendarEngine.isSeasonOver(g.calendar)) { processDay(g, HEADLESS_UI); if (++guard > 1000) throw new Error('Saison endet nicht'); }
  const cur = y >= 2002 ? DM_PER_EUR : 1;
  const unit = y >= 2002 ? '€' : 'DM';
  const M = (v: number) => v / cur / 1e6;
  const rows = leagueClubs(g).filter((c) => !c.id.startsWith('am')).map((c) => {
    const i = c.finances.income;
    const md = i.ticketSales + i.catering + i.matchday;
    const adv = i.sponsorship + i.advertising + (i.commercial ?? 0);
    const rev = md + i.tvMoney + adv + i.merchandise + i.prizeMoney + i.membership + i.other;
    return { c, rev, md, tv: i.tvMoney, adv, merch: i.merchandise, prize: i.prizeMoney, rest: i.membership + i.other, wages: c.finances.expenses.wages + c.finances.expenses.staffWages, bal: c.finances.balance };
  }).sort((a, b) => b.rev - a.rev);
  const r = REAL[y];
  const revs = rows.map((x) => x.rev);
  const share = (k: 'md' | 'tv' | 'adv' | 'merch' | 'prize' | 'rest') => Math.round(rows.reduce((a, x) => a + x[k], 0) / Math.max(1, revs.reduce((a, b) => a + b, 0)) * 100);
  console.log(`\n=== Start ${y} (${g.season}, ${rows.length} Vereine, ${unit}) ===`);
  console.log(`Umsatz o. Transfers: Median ${M(med(revs)).toFixed(1)} (Soll ${r?.med ?? '?'}) | Spitze ${M(revs[0]).toFixed(1)} ${rows[0].c.shortName} (Soll ${r?.top ?? '?'}) | min ${M(revs[revs.length - 1]).toFixed(1)} | Summe ${M(revs.reduce((a, b) => a + b, 0)).toFixed(0)}`);
  console.log(`Mix: Spieltag ${share('md')} % | TV ${share('tv')} % | Werbung ${share('adv')} % | Fanart. ${share('merch')} % | Prämien ${share('prize')} % | Rest ${share('rest')} %`);
  console.log(`Median je Art: Spieltag ${M(med(rows.map((x) => x.md))).toFixed(1)} TV ${M(med(rows.map((x) => x.tv))).toFixed(1)} Werbung ${M(med(rows.map((x) => x.adv))).toFixed(1)} Fanart. ${M(med(rows.map((x) => x.merch))).toFixed(1)} | Personal/Umsatz ${med(rows.map((x) => x.wages / Math.max(1, x.rev))).toFixed(2)} | Konto Median ${M(med(rows.map((x) => x.bal))).toFixed(1)}`);
  const lg = g.fixtures.filter((f) => f.result);
  const att = lg.reduce((a, f) => a + (f.result?.attendance ?? 0), 0) / Math.max(1, lg.length);
  // Spieltagserlös je Zuschauer: alle Heimspiele (auch Pokal/Europapokal) ≈ Ligaspiele × 1,1.
  const perHead = rows.reduce((a, x) => a + x.md, 0) / Math.max(1, att * lg.length * 1.1) / cur;
  console.log(`Zuschauer Ø Liga ${Math.round(att)} | Spieltag je Zuschauer ≈ ${perHead.toFixed(1)} ${unit}`);
  const me = rows.find((x) => x.c.id === clubId);
  if (me) console.log(`Eigener Verein ${me.c.shortName}: Umsatz ${M(me.rev).toFixed(1)} (Rang ${rows.indexOf(me) + 1}) Spieltag ${M(me.md).toFixed(1)} TV ${M(me.tv).toFixed(1)} Werbung ${M(me.adv).toFixed(1)} Fanart. ${M(me.merch).toFixed(1)}`);
  if (process.env.ROWS) for (const x of rows) console.log(`  ${x.c.shortName.padEnd(5)} rep ${x.c.reputation} ×${legacyFx(x.c.id).toFixed(2)} Umsatz ${M(x.rev).toFixed(1).padStart(6)} | Spt ${M(x.md).toFixed(1)} TV ${M(x.tv).toFixed(1)} Wer ${M(x.adv).toFixed(1)} Fan ${M(x.merch).toFixed(1)} Prä ${M(x.prize).toFixed(1)} Rest ${M(x.rest).toFixed(1)} | Zusch ${x.c.stadium.capacity} | Tick ${M(x.c.finances.income.ticketSales).toFixed(1)} Cat ${M(x.c.finances.income.catering).toFixed(1)} Prog ${M(x.c.finances.income.matchday).toFixed(1)} Spons ${M(x.c.finances.income.sponsorship).toFixed(1)} Adv ${M(x.c.finances.income.advertising).toFixed(1)} Comm ${M(x.c.finances.income.commercial ?? 0).toFixed(1)} Mitgl ${M(x.c.finances.income.membership).toFixed(1)}`);
}
