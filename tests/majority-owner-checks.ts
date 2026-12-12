// Prüfungen Mehrheitseigner (game/majorityOwner.ts) und Achsen mit geraden Schritten
// (ui/moneyAxis.ts) – läuft in `npm run test:credit` mit (Wunsch Pascal 11/2026).
import type { Game } from '../src/game/state';
import { majorityOwnerDaily, ownerOf } from '../src/game/majorityOwner';
import { barTopLabel, fmtAxisMoney, moneyAxis, niceAxis } from '../src/ui/moneyAxis';
import { currencyAt } from '../src/engine/economy';
import { setDisplayYear } from '../src/ui/format';
import { personOf } from '../src/game/person';

export function runOwnerChecks(g: Game, ok: (c: unknown, l: string) => void): void {
  // --- Achsen: gerade Schritte in der Anzeige-Währung, nichts Krummes ---
  const a = niceAxis(585.33, 4);
  ok(a.ticks.join(',') === '0,200,400,600', `Achse 585,33 → ${a.ticks.join(' / ')}`);
  ok(niceAxis(9.4, 4).ticks.join(',') === '0,2.5,5,7.5,10', `Achse 9,4 → ${niceAxis(9.4, 4).ticks.join(' / ')}`);
  setDisplayYear(2010);
  const per = currencyAt(2010).perDM;
  const m = moneyAxis(1_150_000_000, 4);
  const stepE = (m.ticks[1] - m.ticks[0]) * per;
  ok(m.ticks.every((t) => Math.abs((t * per) / stepE - Math.round((t * per) / stepE)) < 1e-6) && m.max >= 1_150_000_000,
    `Euro-Achse rund: ${m.ticks.map(fmtAxisMoney).join(' / ')}`);
  ok(!m.ticks.map(fmtAxisMoney).some((l) => /,\d{3}|,\d\d Mio/.test(l)), 'keine krummen Achsenwerte');
  setDisplayYear(1990);
  const b = barTopLabel(875_340_000);
  ok(b.num === '875,3' && b.unit === 'Mio', `Balkenzahl ${b.num} ${b.unit}`);
  const b2 = barTopLabel(1_520_000_000);
  ok(b2.num === '1,5' && b2.unit === 'Mrd', `Balkenzahl ${b2.num} ${b2.unit}`);

  // --- Mehrheitseigner ---
  const me = g.clubs[g.managedClubId];
  const corp = me.corporate!;
  corp.investorShare = 60; // Test: Land ohne 50+1 angenommen
  corp.listed = undefined;
  const msgs0 = personOf(g).messages.length;
  g.calendar.currentDate = '2001-07-15';
  majorityOwnerDaily(g, '2001-07-15');
  const o = ownerOf(me)!;
  ok(!!o && personOf(g).messages.length > msgs0, `Mehrheitseigner erkannt (${o?.kind})`);
  g.calendar.currentDate = '2001-08-01';
  majorityOwnerDaily(g, '2001-08-01');
  ok(o.demand?.season === g.season, `Forderung gestellt: ${o.demand?.kind}`);
  o.mood = 5; me.boardConfidence = 60;
  const tb = me.finances.transferBudget;
  g.calendar.currentDate = '2001-09-01';
  majorityOwnerDaily(g, '2001-09-01');
  ok(me.boardConfidence === 56, `Einmischung: Vorstandsvertrauen ${me.boardConfidence}`);
  ok(me.finances.transferBudget < tb, 'Unzufrieden: Transfermittel gekürzt');
  // Verfehlte Forderung (Gewinn) dreimal in Folge → Ultimatum, dann Geld weg.
  me.finances.expenses.other += 1e12;
  for (let i = 1; i <= 3; i++) {
    o.demand = { kind: 'gewinn', season: g.season, target: 0 };
    const bal = me.finances.balance;
    g.calendar.currentDate = '2002-06-29';
    majorityOwnerDaily(g, '2002-06-29');
    if (i < 3) ok(o.strikes === i, `Verfehlung ${i}: Verwarnungen ${o.strikes}`);
    else ok(me.finances.balance < bal && (me.boardConfidence ?? 60) <= 18 && o.strikes === 1, `dritte Verfehlung: Geld abgezogen, Vertrauen ${me.boardConfidence}`);
  }
  me.finances.expenses.other -= 1e12;
  // Mäzen mit guter Laune → Kapitalspritze.
  o.kind = 'maezen'; o.mood = 95; o.boostSeason = undefined;
  const bal3 = me.finances.balance;
  g.calendar.currentDate = '2001-10-01';
  majorityOwnerDaily(g, '2001-10-01');
  ok(me.finances.balance > bal3 && o.boostSeason === g.season, 'Mäzen: Kapitalspritze');
  // Rückkauf unter 50 % beendet den Einfluss.
  corp.investorShare = 40;
  majorityOwnerDaily(g, '2001-10-02');
  ok(!corp.owner, 'unter 50 %: kein Mehrheitseigner mehr');
}
