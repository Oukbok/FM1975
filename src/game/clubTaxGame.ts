// =============================================================================
// Ertragsteuern im Spielablauf: zum Saisonstart für alle Ligavereine (Rechnung engine/clubTax.ts).
// Läuft vor den KI-Haushalten (game/seasonFinance.ts openFinancialSeason), damit deren
// Budgets schon mit dem Konto nach Steuern rechnen.
// =============================================================================
import { taxBill } from '../engine/clubTax';
import { isLeagueClub } from '../engine/clubEconomy';
import { formatMoney, yearOf } from '../engine/economy';
import { book } from '../engine/finances';
import { makeMessage, pushMessage } from '../engine/messages';
import { isHumanClub } from './humanData';
import { personOf } from './person';
import type { Game } from './state';

export function seasonTaxes(g: Game, date: string): void {
  const year = yearOf(date);
  for (const c of Object.values(g.clubs)) {
    if (!isLeagueClub(c)) continue;
    const bill = taxBill(c, year);
    if (!bill) continue;
    c.finances.taxLoss = bill.lossAfter > 0 ? Math.round(bill.lossAfter) : undefined;
    const human = isHumanClub(g, c.id);
    if (bill.tax > 0) book(c.finances, date, -bill.tax, 'taxes', `Ertragsteuern Saison ${bill.season}`, human);
    if (c.id !== g.managedClubId) continue;
    const fmt = (v: number) => formatMoney(v, year);
    const season = bill.season;
    pushMessage(personOf(g).messages, makeMessage({
      date, category: 'board', from: 'Finanzabteilung',
      subject: bill.tax > 0 ? `Steuerbescheid ${season}: ${fmt(bill.tax)}` : `Steuerbescheid ${season}: keine Steuern`,
      shortText: bill.tax > 0 ? `Auf den Gewinn der Vorsaison fallen ${Math.round(bill.rate * 100)} % Ertragsteuern an.` : 'Ohne Gewinn fallen keine Ertragsteuern an.',
      bodyText: bill.tax > 0
        ? `Der Gewinn der Saison ${season} vor Steuern beträgt ${fmt(bill.result)}.`
          + (bill.lossBefore > 0 ? ` Davon werden ${fmt(Math.min(bill.lossBefore, bill.result))} mit Verlusten aus früheren Jahren verrechnet.` : '')
          + ` Auf ${fmt(bill.taxable)} fallen Körperschaft- und Gewerbesteuer von zusammen etwa ${Math.round(bill.rate * 100)} % an: ${fmt(bill.tax)} sind bezahlt.`
        : `Die Saison ${season} endete mit ${fmt(bill.result)} vor Steuern. Der Verlust wird vorgetragen und mit späteren Gewinnen verrechnet`
          + (bill.lossAfter > 0 ? ` (Verlustvortrag jetzt ${fmt(bill.lossAfter)}).` : '.'),
      actionRequired: false,
    }));
  }
}
