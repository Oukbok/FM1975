// =============================================================================
// ERTRAGSTEUERN DER VEREINE (Wunsch Pascal 12.12.2026: Geldsenke gegen Milliardenkonten)
// -----------------------------------------------------------------------------
// Profifußball ist auch beim eingetragenen Verein ein steuerpflichtiger
// wirtschaftlicher Geschäftsbetrieb: Auf den Gewinn fallen Körperschaft- und
// Gewerbesteuer an (Bundesliga-Steuerverfahren der 1970er/80er, heute zahlen
// Spitzenvereine jährlich zweistellige Millionenbeträge). Bisher blieb jeder
// Gewinn ungeschmälert auf dem Konto – erfolgreiche Vereine (vor allem der
// eigene, mit voller Vermarktung) horteten über Jahrzehnte Milliarden.
//
// Regel (alle Ligavereine, Mensch und KI gleich):
//  - Zum Saisonstart wird der Gewinn der Vorsaison versteuert (Ergebnis vor Steuern,
//    Transfers voll im Jahr der Zahlung).
//  - Verluste werden vorgetragen (`ClubFinances.taxLoss`) und mit späteren Gewinnen verrechnet.
//  - Satz je Epoche, gemittelt über die großen Fußballländer (Körperschaft- + Gewerbesteuer):
//    bis 1989 ≈ 50 %, 1990er ≈ 45 %, 2001–2007 ≈ 38 %, ab 2008 ≈ 30 %.
// Buchung als Ausgabe „Steuern“ (Kategorie `taxes`).
// =============================================================================
import type { Club, SeasonFinanceRecord } from '../types';

/** Effektiver Ertragsteuersatz eines Jahres (0–1). */
export function taxRate(year: number): number {
  if (year < 1990) return 0.5;
  if (year < 2001) return 0.45;
  if (year < 2008) return 0.38;
  return 0.3;
}

/** Ergebnis einer Saison vor Steuern. */
export function preTaxResult(h: SeasonFinanceRecord): number {
  return h.result + (h.expenses.taxes ?? 0);
}

export interface TaxBill { season: string; taxable: number; tax: number; lossBefore: number; lossAfter: number; rate: number; result: number }

/**
 * Steuerbescheid für die abgeschlossene Saison (ändert nichts). Verlustvortrag wird verrechnet;
 * ein Verlust erhöht den Vortrag.
 */
export function taxBill(club: Club, year: number): TaxBill | null {
  const hist = club.finances.seasonHistory;
  const h = hist?.[hist.length - 1];
  if (!h) return null;
  const result = preTaxResult(h);
  const lossBefore = club.finances.taxLoss ?? 0;
  const rate = taxRate(year);
  if (result <= 0) return { season: h.season, taxable: 0, tax: 0, lossBefore, lossAfter: lossBefore - result, rate, result };
  const taxable = Math.max(0, result - lossBefore);
  return { season: h.season, taxable, tax: Math.round(taxable * rate), lossBefore, lossAfter: Math.max(0, lossBefore - result), rate, result };
}
