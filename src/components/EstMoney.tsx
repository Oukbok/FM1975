// Geschätzter Marktwert/Gehalt fremder Spieler (game/knownMoney.ts): Spanne „1,2–1,6 Mio. DM“,
// genau bekannt = ein Betrag. Tooltip nennt die Schätzung. CSS `28-estimate.css`.
import type { MoneySpan } from '../game/knownMoney';
import { fmtPrice, fmtPriceRange, fmtWage, fmtWageRange } from '../ui/format';

/** Text eines geschätzten Marktwerts. */
export const priceSpanText = (s: MoneySpan): string => (s.exact ? fmtPrice(s.lo) : fmtPriceRange(s.lo, s.hi));
/** Text eines geschätzten Gehalts (Wochengehalt 1975-Basis); genau = voller Betrag mit Zeitraum. */
export const wageSpanText = (s: MoneySpan, unit = true): string => (s.exact ? fmtWage(s.lo, { unit }) : fmtWageRange(s.lo, s.hi));

export function EstMoney({ s, kind, unit = true, className }: { s: MoneySpan; kind: 'price' | 'wage'; unit?: boolean; className?: string }) {
  const text = kind === 'price' ? priceSpanText(s) : wageSpanText(s, unit);
  return (
    <span className={`${className ?? ''}${s.exact ? '' : ' est-rng est-money'}`} title={s.exact ? undefined : 'Geschätzt (Kenntnis deines Stabs)'}>
      {text}
    </span>
  );
}
