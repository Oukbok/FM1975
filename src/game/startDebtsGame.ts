// =============================================================================
// Startschulden beim Anlegen eines neuen Spiels (Daten data/startDebts.ts): Vereine,
// die im Startjahr nachweislich hoch verschuldet waren, beginnen mit einem Kredit
// „Altschulden“ (`Club.loans`, Markierung `kind: 'start'`). Zins und Tilgung laufen
// monatlich wie bei jedem Kredit (engine/clubBusiness.ts `serviceLoans`); die
// Kredit-Oberfläche (Finanzen › Bilanz) zeigt ihn mit den übrigen Krediten.
// Nur Vereine mit vollem Kader (Spielerliga, Ebene 1–2); nie rückwirkend beim Laden.
// =============================================================================
import { startDebtFor } from '../data/startDebts';
import { DM_PER_EUR, LAST_DM_YEAR } from '../engine/economy';
import { startDebtLoan } from '../engine/credit';
import { isLeagueClub } from '../engine/clubEconomy';
import { Game } from './state';

/** Legt die Altschulden-Kredite an. Liefert die IDs der betroffenen Vereine. */
export function applyStartDebts(g: Game, year: number, date: string): string[] {
  const hit: string[] = [];
  for (const c of Object.values(g.clubs)) {
    if (!isLeagueClub(c) || (c.finances.leagueTier ?? 1) > 2) continue;
    const d = startDebtFor(c.id, year);
    if (!d || (c.loans ?? []).some((l) => l.kind === 'start')) continue;
    const nominal = d.mio * 1e6 * (year > LAST_DM_YEAR ? DM_PER_EUR : 1);
    // Kredit-Mechanik (engine/credit.ts): Art „start“ = Altschulden, Begründung aus der Recherche als Zweck.
    const loan = startDebtLoan(c, nominal, date, year, d.years);
    loan.purpose = `Altschulden bei Spielbeginn: ${d.note}`;
    (c.loans ??= []).push(loan);
    hit.push(c.id);
  }
  return hit;
}
