// Funktionstest Kredite 2.0 (Wunsch Pascal): Bonität, Zinsen je Epoche, Kredit beantragen/
// tilgen/ablösen, endfällig, Zinsen als Ausgabe + Tilgung ohne Ergebniswirkung, Spendenaufruf,
// Fan-Anleihe, Börsengang mit 50+1, KI-Kredite, Überschuldung/Lizenz, Bilanz-Seite (Modell).
//   node scripts/run-ts.mjs tests/credit-test.ts      (npm run test:credit)
import { createNewGame } from '../src/game/newGame';
import { monthlyClubBusiness, outsource, sellInvestorShare } from '../src/game/clubBusiness';
import { aiCreditMonthly, askFans, appealView, goPublic, ipoQuote, issueFanBond, fanBondView, payoffLoan, quoteCredit, takeCredit } from '../src/game/creditGame';
import { creditRate, creditRating, kindOf, maxTerm, startDebtLoan, USE_KIND } from '../src/engine/credit';
import { closeSeasonFinances, checkLicense, lastRevenue } from '../src/engine/clubEconomy';
import { insolvencyVerdict } from '../src/engine/clubBusiness';
import { externalShare } from '../src/game/corporateGame';
import { ledgerSeasons } from '../src/views/finance/ledger/ledgerModel';
import { fmtRep } from '../src/ui/format';
import type { Club } from '../src/types';
import { runOwnerChecks } from './majority-owner-checks';

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? 'OK  ' : 'FEHL'} ${label}`); if (!cond) fails++; };

const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const me = g.clubs[g.managedClubId];
const hist = (rev: number, result: number, wr = 0.5) => [{ season: '1974/75', income: { ...me.finances.income }, expenses: { ...me.finances.expenses }, revenue: rev, result, balanceEnd: me.finances.balance, wageRatio: wr }];

// --- Zinsen je Epoche ---
ok(creditRate(1981, 'liquidity', 'B', 2, false) > creditRate(2016, 'liquidity', 'B', 2, false), `Zins 1981 (${creditRate(1981, 'liquidity', 'B', 2, false)}) > 2016 (${creditRate(2016, 'liquidity', 'B', 2, false)})`);
ok(creditRate(1990, 'transfer', 'D', 3, false) > creditRate(1990, 'transfer', 'A', 3, false), 'Schlechtere Bonität = höherer Zins');
ok(creditRate(1990, 'infra', 'B', 15, false) > creditRate(1990, 'infra', 'B', 5, false), 'Längere Laufzeit = höherer Zins');

// --- Bonität ---
me.finances.seasonHistory = hist(8_000_000, 600_000) as any;
me.finances.balance = 2_000_000;
const rGood = creditRating(me, 1975);
ok(rGood.grade === 'A' || rGood.grade === 'B', `Gesunder Verein: Note ${rGood.grade} (${rGood.score})`);
me.finances.balance = -7_000_000;
me.finances.seasonHistory = hist(8_000_000, -2_500_000, 0.9) as any;
const rBad = creditRating(me, 1975);
ok(rBad.grade === 'D' || rBad.grade === 'E', `Überschuldeter Verein: Note ${rBad.grade} (${rBad.score})`);
ok(!quoteCredit(g, 'transfer', 500_000, 3, false).ok, 'Schlechte Bonität: kein Transferkredit');

// --- Kredit aufnehmen: Transfer ---
me.finances.balance = 2_000_000;
me.finances.seasonHistory = hist(8_000_000, 600_000) as any;
const tb0 = me.finances.transferBudget;
const q = quoteCredit(g, 'transfer', 0, 3, false);
ok(q.maxPrincipal > 0, `Höchstsumme Transferkredit ${q.maxPrincipal}`);
const amount = Math.round(q.maxPrincipal / 2 / 10000) * 10000;
const income0 = Object.values(me.finances.income).reduce((a, b) => a + b, 0);
const res = takeCredit(g, 'transfer', amount, 3, false);
ok(res.ok, `Transferkredit bewilligt: ${res.text}`);
ok(me.finances.transferBudget > tb0, `Transferbudget ${tb0} → ${me.finances.transferBudget}`);
ok(Object.values(me.finances.income).reduce((a, b) => a + b, 0) === income0, 'Auszahlung ist keine Einnahme');
ok(me.finances.financing?.in === amount, 'Auszahlung als Finanzierung gezählt');
ok(me.loans!.some((l) => kindOf(l) === 'transfer' && l.id.startsWith('loan-s')), 'Kredit-ID aus laufender Nummer');
const tooMuch = quoteCredit(g, 'transfer', q.maxPrincipal * 3, 3, false);
ok(!tooMuch.ok, `Zu großer Betrag abgelehnt (${tooMuch.reason})`);

// --- Raten: Zinsen als Ausgabe, Tilgung ohne Ergebnis ---
const int0 = me.finances.expenses.interest ?? 0;
const other0 = me.finances.expenses.other;
const rem0 = me.loans!.find((l) => kindOf(l) === 'transfer')!.remaining;
monthlyClubBusiness(g, '1975-09-01');
const loanT = me.loans!.find((l) => kindOf(l) === 'transfer')!;
ok((me.finances.expenses.interest ?? 0) > int0, `Zinsen gebucht: ${(me.finances.expenses.interest ?? 0) - int0}`);
ok(me.finances.expenses.other === other0, 'Kreditrate nicht mehr unter Sonstiges');
ok(loanT.remaining < rem0 && (me.finances.financing?.out ?? 0) === rem0 - loanT.remaining, 'Tilgung als Finanzierung gezählt');

// --- endfällig ---
me.loans = [];
const qb = quoteCredit(g, 'infra', 1_000_000, 5, true);
ok(qb.bullet, `Endfällig bei Note ${qb.rating.grade}`);
takeCredit(g, 'infra', 1_000_000, 5, true);
const lb = me.loans!.find((l) => l.bullet)!;
for (let m = 0; m < 59; m++) monthlyClubBusiness(g, `19${76 + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}-01`);
ok(lb.remaining === 1_000_000, 'Endfällig: bis zum letzten Monat keine Tilgung');
monthlyClubBusiness(g, '1981-01-01');
ok(!me.loans!.some((l) => l.id === lb.id), 'Endfällig: Rückzahlung im letzten Monat');

// --- Ablösen ---
me.finances.balance = 5_000_000;
takeCredit(g, 'infra', 500_000, 10, false);
const li = me.loans!.find((l) => kindOf(l) === 'infra')!;
const bal1 = me.finances.balance;
payoffLoan(g, li.id);
ok(!me.loans!.some((l) => l.id === li.id) && me.finances.balance < bal1 - 500_000, 'Ablösung mit Vorfälligkeitsgebühr');

// --- Spendenaufruf ---
me.finances.balance = 3_000_000;
const calm = appealView(g);
ok(calm.chance <= 0.1 && !calm.crisis, `Ohne Not geringe Chance (${calm.chance})`);
me.finances.balance = -1_500_000;
const crisis = appealView(g);
ok(crisis.crisis && crisis.chance >= 0.3, `In der Not bessere Chance (${crisis.chance.toFixed(2)})`);
const rep0 = me.reputation;
askFans(g);
ok(me.reputation < rep0, `Aufruf kostet Ansehen (${rep0} → ${me.reputation})`);
ok(!!appealView(g).block, 'Nur einmal je Saison');
ok((fmtRep(me.reputation).split(',')[1] ?? '').length <= 2, `Ansehen angezeigt als ${fmtRep(me.reputation)}`);
ok(fmtRep(72.34567) === '72,35' && fmtRep(70) === '70', 'fmtRep: höchstens 2 Nachkommastellen');

// --- Fan-Anleihe ---
ok(!fanBondView(g).ok, '1975 keine Fan-Anleihe');
g.calendar.currentDate = '2012-08-01';
me.finances.balance = 2_000_000;
me.finances.seasonHistory = hist(60_000_000, 2_000_000) as any;
const fb = fanBondView(g);
ok(fb.ok && fb.volume > 0, `2012 Fan-Anleihe ${fb.volume} zu ${fb.rate}`);
issueFanBond(g);
ok(me.loans!.some((l) => kindOf(l) === 'fanbond' && l.bullet), 'Fan-Anleihe endfällig angelegt');
ok(!fanBondView(g).ok, 'Nur eine Fan-Anleihe gleichzeitig');

// --- Börsengang, 50+1 ---
g.calendar.currentDate = '1997-08-01';
ok(!ipoQuote(g, 10).ok, '1997 kein Börsengang');
g.calendar.currentDate = '2001-08-01';
me.reputation = 80;
ok(ipoQuote(g, 10).reason?.includes('ausgliedern'), 'Börsengang erst nach Ausgliederung');
outsource(g);
sellInvestorShare(g, 24);
ok(ipoQuote(g, 20).ok, 'Börsengang mit 20 % möglich');
ok(!ipoQuote(g, 26).ok || !ipoQuote(g, 25).ok, `50+1: höchstens 49 % (${ipoQuote(g, 25).reason})`);
const bal2 = me.finances.balance;
goPublic(g, 25);
ok(me.corporate?.listed?.float === 25 && externalShare(me) === 49 && me.finances.balance > bal2, `Börsengang: Fremdanteil ${externalShare(me)} %`);

// --- Überschuldung & Lizenz: ungesicherte Kredite voll ---
const c: Club = JSON.parse(JSON.stringify(me));
c.finances.balance = 0;
c.loans = [startDebtLoan(c, 6_000_000, '2001-08-01', 2001)];
c.finances.seasonHistory = hist(10_000_000, 0) as any;
ok(insolvencyVerdict(c, 10_000_000, false).points > 0, 'Altschulden zählen voll bei der Überschuldung');
c.loans = [{ ...c.loans[0], kind: 'stadium' }];
ok(insolvencyVerdict(c, 10_000_000, false).points === 0, 'Stadionkredit zählt nur zu einem Viertel');
c.loans = [{ ...c.loans[0], kind: 'liquidity', remaining: 5_000_000 }];
ok(checkLicense(c, '2001/02', 2001).level === 'ban', 'Lizenz: Betriebsmittelkredit zählt wie Minus');

// --- KI: Umschuldung ---
const ai = Object.values(g.clubs).find((x) => x.id !== me.id && x.coach && (x.finances.seasonHistory?.length ?? 0) === 0 && !x.id.startsWith('w_'))!;
const rev = lastRevenue(ai, 2001);
ai.finances.balance = -0.15 * rev;
ai.loans = [];
aiCreditMonthly(g, '2001-09-01');
ok((ai.loans ?? []).some((l) => kindOf(l) === 'liquidity') && ai.finances.balance < 0, `KI schuldet um (Kontostand ${Math.round(ai.finances.balance)})`);

// --- Bilanz-Modell ---
closeSeasonFinances(me, '2001/02');
const rows = ledgerSeasons(me.finances, '2002/03');
const last = rows[rows.length - 2];
ok(rows[rows.length - 1].live && last.season === '2001/02', `Bilanz: ${rows.length} Saisons, letzte abgeschlossen ${last.season}`);
ok(last.income.some((p) => p.cat.fin && p.value > 0), 'Bilanz zeigt Kreditauszahlung schraffiert');
ok(me.finances.financing === undefined, 'Finanzierung zum Saisonende zurückgesetzt');

// --- Ein Kreditantrag (Wunsch Pascal 11/2026): Laufzeit in Jahren, Zins nur nach Laufzeit + Bonität ---
ok(maxTerm(1975, 'infra') === 20 && maxTerm(1995, 'infra') === 25 && maxTerm(2010, 'infra') === 30, 'Investitionen: 20/25/30 Jahre je Epoche');
ok(maxTerm(1975, 'liquidity') === 8 && maxTerm(2010, 'transfer') === 12, 'Ohne Sicherheit: 8 bzw. 12 Jahre');
ok(maxTerm(2010, 'infra', 'C') === 15 && maxTerm(2010, 'liquidity', 'D') === 3, 'Schwache Bonität verkürzt die Laufzeit');
ok(creditRate(1990, 'liquidity', 'B', 7, false) === creditRate(1990, 'transfer', 'B', 7, false) && creditRate(1990, 'transfer', 'B', 7, false) === creditRate(1990, 'infra', 'B', 7, false), 'Zins hängt nicht von der Gutschrift ab');
ok(creditRate(1990, 'infra', 'B', 30, false) > creditRate(1990, 'infra', 'B', 20, false) && creditRate(1990, 'infra', 'B', 30, false) - creditRate(1990, 'infra', 'B', 3, false) < 0.0151, `30 Jahre: Aufschlag ${((creditRate(1990, 'infra', 'B', 30, false) - creditRate(1990, 'infra', 'B', 3, false)) * 100).toFixed(2)} Punkte`);
{
  const save = { date: g.calendar.currentDate, loans: me.loans, bal: me.finances.balance };
  g.calendar.currentDate = '1995-08-01';
  me.loans = [];
  me.finances.balance = 2_000_000;
  me.finances.seasonHistory = hist(8_000_000, 600_000) as any;
  const long = quoteCredit(g, 'infra', 0, 25, false);
  ok(long.maxPrincipal > 0 && quoteCredit(g, 'infra', long.maxPrincipal, 25, false).ok, `1995: Investitionskredit über 25 Jahre bis ${long.maxPrincipal}`);
  ok(!quoteCredit(g, 'infra', 500_000, 26, false).ok, '1995: 26 Jahre abgelehnt');
  ok(!quoteCredit(g, 'liquidity', 500_000, 15, false).ok, 'Ohne Sicherheit keine 15 Jahre');
  ok(quoteCredit(g, 'liquidity', 500_000, 7, false).ok, 'Konto-Kredit über 7 Jahre (jede ganze Jahreszahl)');
  ok(!quoteCredit(g, 'infra', 500_000, 15, true).bullet, 'Endfällig höchstens 10 Jahre');
  ok(USE_KIND.transfer === 'transfer' && USE_KIND.infra === 'infra' && USE_KIND.konto === 'liquidity', 'Gutschrift bestimmt die Kreditart');
  const r25 = takeCredit(g, 'infra', 1_000_000, 25, false);
  const l25 = me.loans!.find((l) => l.months === 300);
  ok(r25.ok && !!l25 && kindOf(l25) === 'infra' && l25.purpose === 'Investitionskredit', `25-Jahres-Kredit angelegt (${l25?.purpose})`);
  // Spielstand-Kompatibilität: alter Kredit mit Laufzeit, die es heute nicht mehr gäbe, läuft weiter.
  const old = { id: 'loan-alt', purpose: 'Transferkredit', principal: 600_000, remaining: 600_000, monthlyRate: 20_000, annualRate: 0.09, startDate: '1994-08-01', months: 36, paidMonths: 12, kind: 'transfer' as const };
  me.loans!.push(old);
  monthlyClubBusiness(g, '1995-09-01');
  const oldNow = me.loans!.find((l) => l.id === 'loan-alt');
  ok(!!oldNow && oldNow.paidMonths === 13 && oldNow.remaining < 600_000, 'Alter Kredit läuft unverändert weiter');
  g.calendar.currentDate = save.date; me.loans = save.loans; me.finances.balance = save.bal;
}

// --- Mehrheitseigner + Achsen (Wunsch Pascal 11/2026) ---
runOwnerChecks(g, ok);

console.log(fails ? `\n${fails} Fehler.` : '\nKredite 2.0: alle Prüfungen bestanden.');
process.exit(fails ? 1 : 0);
