// =============================================================================
// Finanzen › Bilanz (Wunsch Pascal): Einnahmen und Ausgaben je Saison als gestapelte
// Balken über die letzten Jahre. Daten = gespeicherte Saisonbilanzen
// (`ClubFinances.seasonHistory`, bis 30 Saisons) + laufende Saison. Nur Anzeige.
// =============================================================================
import type { ClubFinances, SeasonFinanceRecord } from '../../../types';

export interface LedgerCat { key: string; label: string; color: string; /** Finanzierung ohne Ergebniswirkung (schraffiert) */ fin?: boolean }

type Inc = ClubFinances['income'];
type Exp = ClubFinances['expenses'];

export const INCOME_CATS: (LedgerCat & { of: (i: Inc, f?: { in: number; out: number }) => number })[] = [
  { key: 'spieltag', label: 'Spieltag (Karten, Catering, Hefte)', color: 'var(--bil-in-1)', of: (i) => i.ticketSales + (i.catering ?? 0) + (i.matchday ?? 0) },
  { key: 'tv', label: 'TV- & Mediengelder', color: 'var(--bil-in-2)', of: (i) => i.tvMoney },
  { key: 'sponsor', label: 'Sponsoring, Werbung, Vermarktung', color: 'var(--bil-in-4)', of: (i) => i.sponsorship + (i.advertising ?? 0) + (i.commercial ?? 0) },
  { key: 'merch', label: 'Fanartikel', color: 'var(--bil-in-5)', of: (i) => i.merchandise },
  { key: 'mitglieder', label: 'Mitgliedsbeiträge', color: 'var(--bil-in-3)', of: (i) => i.membership ?? 0 },
  { key: 'praemien', label: 'Prämien', color: 'var(--bil-in-6)', of: (i) => i.prizeMoney },
  { key: 'transfer', label: 'Transfererlöse', color: 'var(--bil-in-7)', of: (i) => i.transferIncome },
  { key: 'sonst', label: 'Sonstiges (Kapital, Spenden …)', color: 'var(--bil-in-8)', of: (i) => i.other },
  { key: 'kredit', label: 'Kredite und Anleihen (Auszahlung)', color: 'var(--bil-in-8)', fin: true, of: (_i, f) => f?.in ?? 0 },
];

export const EXPENSE_CATS: (LedgerCat & { of: (e: Exp, f?: { in: number; out: number }) => number })[] = [
  { key: 'gehalt', label: 'Spielergehälter', color: 'var(--bil-out-1)', of: (e) => e.wages },
  { key: 'stab', label: 'Betreuerstab', color: 'var(--bil-out-2)', of: (e) => e.staffWages },
  { key: 'stadion', label: 'Stadion & Gebäude', color: 'var(--bil-out-3)', of: (e) => e.stadiumMaintenance + (e.facilities ?? 0) },
  { key: 'jugend', label: 'Nachwuchs (Akademie)', color: 'var(--bil-out-4)', of: (e) => e.trainingFacilities },
  { key: 'betrieb', label: 'Betrieb, Vermarktung, Sonstiges', color: 'var(--bil-out-5)', of: (e) => (e.operations ?? 0) + e.other },
  { key: 'transfer', label: 'Transferausgaben', color: 'var(--bil-out-6)', of: (e) => e.transferExpense },
  { key: 'zins', label: 'Zinsen', color: 'var(--bil-out-8)', of: (e) => e.interest ?? 0 },
  { key: 'tilgung', label: 'Tilgung von Krediten', color: 'var(--bil-out-7)', fin: true, of: (_e, f) => f?.out ?? 0 },
];

export interface LedgerPart { cat: LedgerCat; value: number }
export interface LedgerSeason {
  season: string;
  live: boolean;
  income: LedgerPart[];
  expense: LedgerPart[];
  totalIn: number;
  totalOut: number;
  /** Ergebnis der Saison (ohne Kreditauszahlung/Tilgung). */
  result: number;
  balanceEnd: number;
}

function build(season: string, live: boolean, inc: Inc, exp: Exp, fin: { in: number; out: number } | undefined, balanceEnd: number): LedgerSeason {
  const income = INCOME_CATS.map((c) => ({ cat: c, value: Math.max(0, Math.round(c.of(inc, fin))) }));
  const expense = EXPENSE_CATS.map((c) => ({ cat: c, value: Math.max(0, Math.round(c.of(exp, fin))) }));
  const sum = (l: LedgerPart[], fin?: boolean) => l.reduce((a, p) => a + (fin == null || !!p.cat.fin === fin ? p.value : 0), 0);
  return {
    season, live, income, expense, totalIn: sum(income), totalOut: sum(expense),
    result: sum(income, false) - sum(expense, false), balanceEnd,
  };
}

/** Alle Saisons mit Bilanz (älteste zuerst) + laufende Saison. */
export function ledgerSeasons(fin: ClubFinances, currentSeason: string): LedgerSeason[] {
  const hist: SeasonFinanceRecord[] = (fin.seasonHistory ?? []).filter((h) => h.season !== currentSeason);
  const out = hist.map((h) => build(h.season, false, h.income, h.expenses, h.financing, h.balanceEnd));
  out.push(build(currentSeason, true, fin.income, fin.expenses, fin.financing, Math.round(fin.balance)));
  return out;
}

/** Runde Obergrenze für die Y-Achse. */
export function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((x) => x >= v)) ?? 10 * p;
}
