// =============================================================================
// KREDITE 2.0 (Wunsch Pascal): Kredite aus verschiedenen Gründen mit Zins je Epoche,
// Laufzeit, Tilgungsart und Bonitätsprüfung nach Vereinslage; Fan-Anleihe,
// Spendenaufruf und Börsengang als weitere Geldquellen. Reine Rechnung ohne UI,
// Ablauf im Spiel: game/creditGame.ts. Beträge NOMINAL (wie das Vereinskonto).
// -----------------------------------------------------------------------------
// Zins = Bauzins der Epoche (RATE_ANCHORS in engine/clubBusiness.ts, grob an der
// Zinsgeschichte: 1975 8,5 %, 1981 10,5 %, 1998 6 %, 2016 2,5 %, 2023 5 %)
//      + Risikoaufschlag nach Bonität (A 0,5 … D 4,5 Prozentpunkte)
//      + Laufzeitaufschlag (0,1 Punkte je Jahr vom 4. bis 10. Jahr, danach 0,04 je Jahr)
//      + endfällig +0,4. Bankkredite (Wunsch Pascal 11/2026): EIN Antrag mit Betrag,
//      Laufzeit in Jahren und Tilgung – der Zins hängt nur von Laufzeit und Bonität ab.
//      Gewählt wird nur die Gutschrift (`CreditUse`: Konto, Transferbudget, Investitionen);
//      sie bestimmt die Art des Kredits (liquidity/transfer/infra) für Bilanz und Lizenz.
// Laufzeit (`maxTerm`): ohne Gegenwert bis 8 (1975) / 10 (ab 1990) / 12 Jahre (ab 2005),
// Investitionen mit Gelände/Stadion als Sicherheit bis 20 / 25 / 30 Jahre; Bonität C
// höchstens 15, D höchstens 3 Jahre; endfällig höchstens 10 Jahre.
// Grenzen: Die Bank verlangt, dass alle Raten zusammen tragbar bleiben (Kapitaldienst
// höchstens 10 % des Jahresumsatzes ohne, 15 % mit Sicherheit) und begrenzt die Kreditsumme.
// =============================================================================
import type { Club, ClubLoan } from '../types';
import { annuity, loanInterest } from './clubBusiness';
import { lastRevenue } from './clubEconomy';
import { seqId } from './idSeq';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Zweck eines Kredits. Alte Kredite ohne `kind` sind Stadionkredite. */
export type LoanKind = 'stadium' | 'infra' | 'transfer' | 'liquidity' | 'start' | 'fanbond';
/** Arten, die ein Bankkredit von Finanzen › Kredite annimmt (je nach Gutschrift). */
export const APPLY_KINDS: LoanKind[] = ['liquidity', 'transfer', 'infra'];

/** Wohin das Geld eines Bankkredits geht (Wunsch Pascal: keine Teilung nach Zweck mehr). */
export type CreditUse = 'konto' | 'transfer' | 'infra';
export const CREDIT_USES: CreditUse[] = ['konto', 'transfer', 'infra'];
export const USE_KIND: Record<CreditUse, LoanKind> = { konto: 'liquidity', transfer: 'transfer', infra: 'infra' };
export const USE_INFO: Record<CreditUse, { label: string; purpose: string; note: string }> = {
  konto: { label: 'Konto', purpose: 'Bankkredit', note: 'Das Geld kommt frei verfügbar aufs Konto.' },
  transfer: { label: 'Transferbudget', purpose: 'Bankkredit für Transfers', note: 'Das Geld kommt aufs Konto und zusätzlich ins Transferbudget.' },
  infra: { label: 'Investitionen', purpose: 'Investitionskredit', note: 'Für Stadion, Gelände und Akademie: erweitert das Infrastruktur-Budget. Mit dem Gegenwert als Sicherheit gibt die Bank lange Laufzeiten und mehr Geld; bei der Überschuldung zählt der Kredit nur zu einem Viertel.' },
};
export const useOfKind = (k: LoanKind): CreditUse => (k === 'transfer' ? 'transfer' : k === 'infra' || k === 'stadium' ? 'infra' : 'konto');
const secured = (k: LoanKind) => k === 'infra' || k === 'stadium';
/** Höchste Laufzeit endfälliger Kredite. */
export const BULLET_MAX_YEARS = 10;

/**
 * Längste Laufzeit in Jahren (Wunsch Pascal: realistisch je Epoche): Investitionen mit Gegenwert
 * wie Baufinanzierungen (1975 bis 20, ab 1990 25, ab 2005 30 Jahre), sonst wie Firmenkredite
 * ohne Sicherheit (8 / 10 / 12 Jahre). Schwache Bonität verkürzt: C höchstens 15, D höchstens 3.
 */
export function maxTerm(year: number, kind: LoanKind, grade?: Grade): number {
  const era = year >= 2005 ? 2 : year >= 1990 ? 1 : 0;
  let m = secured(kind) ? [20, 25, 30][era] : [8, 10, 12][era];
  if (grade === 'C') m = Math.min(m, 15);
  if (grade === 'D') m = Math.min(m, 3);
  return m;
}

export interface KindInfo {
  label: string;
  /** Laufzeiten in Jahren (nur Altschulden/Fan-Anleihe/Stadion; Bankkredite: `maxTerm`). */
  terms: number[];
  /** Höchster Kapitaldienst aller Kredite (Raten je Jahr) als Anteil am Umsatz. */
  serviceCap: number;
  /** Höchste Kreditsumme als Anteil am Umsatz (bei Bonität A). */
  sizeCap: number;
  /** Zinsaufschlag des Zwecks. */
  premium: number;
  /** Anteil, mit dem der Kredit bei der Überschuldung zählt (Stadion/Gelände = Gegenwert). */
  weight: number;
  /** Endfällige Rückzahlung möglich. */
  bulletOk: boolean;
  /** Gebühr bei vorzeitiger Ablösung (Anteil der Restschuld). */
  earlyFee: number;
}

export const KIND_INFO: Record<LoanKind, KindInfo> = {
  stadium: { label: 'Stadionkredit', terms: [5, 10, 15, 20], serviceCap: 0.12, sizeCap: 1, premium: 0, weight: 0.25, bulletOk: false, earlyFee: 0.02 },
  // Bankkredite: Zins ohne Zweck-Aufschlag, ohne Sicherheit gleiche Grenzen für Konto und Transfers.
  infra: { label: 'Investitionskredit (Gelände, Akademie)', terms: [5, 10, 20], serviceCap: 0.15, sizeCap: 0.8, premium: 0, weight: 0.25, bulletOk: true, earlyFee: 0.02 },
  transfer: { label: 'Transferkredit', terms: [2, 5], serviceCap: 0.1, sizeCap: 0.35, premium: 0, weight: 1, bulletOk: true, earlyFee: 0.01 },
  liquidity: { label: 'Betriebsmittelkredit', terms: [1, 3, 5], serviceCap: 0.1, sizeCap: 0.35, premium: 0, weight: 1, bulletOk: true, earlyFee: 0.01 },
  start: { label: 'Altschulden', terms: [5, 8, 10], serviceCap: 1, sizeCap: 10, premium: 0, weight: 1, bulletOk: false, earlyFee: 0 },
  fanbond: { label: 'Fan-Anleihe', terms: [5, 6, 7], serviceCap: 1, sizeCap: 0.15, premium: 0.015, weight: 1, bulletOk: true, earlyFee: 0 },
};

export const kindOf = (l: ClubLoan): LoanKind => l.kind ?? 'stadium';

// -----------------------------------------------------------------------------
// Bonität
// -----------------------------------------------------------------------------
export type Grade = 'A' | 'B' | 'C' | 'D' | 'E';
export const GRADE_LABEL: Record<Grade, string> = { A: 'sehr gut', B: 'gut', C: 'befriedigend', D: 'ausreichend', E: 'nicht kreditwürdig' };
const GRADE_PREMIUM: Record<Grade, number> = { A: 0.005, B: 0.0125, C: 0.025, D: 0.045, E: 0.08 };
/** Anteil der Höchstsumme, den die Bank je Bonität gewährt. */
const GRADE_SIZE: Record<Grade, number> = { A: 1, B: 0.8, C: 0.6, D: 0.35, E: 0 };

export interface RatingFactor { label: string; delta: number }
export interface CreditRating { score: number; grade: Grade; label: string; factors: RatingFactor[]; revenue: number }

export const remainingDebt = (club: Club, kinds?: LoanKind[]) =>
  (club.loans ?? []).filter((l) => !kinds || kinds.includes(kindOf(l))).reduce((a, l) => a + l.remaining, 0);
/** Kapitaldienst aller Kredite je Jahr (nominal). */
export const annualService = (club: Club) => (club.loans ?? []).reduce((a, l) => a + l.monthlyRate * 12, 0);
/** Schulden ohne Gegenwert (Betriebsmittel, Transfers, Altschulden, Fan-Anleihe). */
export const unsecuredDebt = (club: Club) => remainingDebt(club, ['transfer', 'liquidity', 'start', 'fanbond']);

/**
 * Bonität 0–100 aus der Lage des Vereins: Schulden gegen Umsatz, Kontostand, Ergebnisse
 * der letzten drei Saisons, Kapitaldienst, Gehaltsquote, Ansehen, Punktabzug.
 */
export function creditRating(club: Club, year: number): CreditRating {
  const rev = Math.max(1, lastRevenue(club, year));
  const f: RatingFactor[] = [];
  const add = (label: string, d: number) => { const v = Math.round(d * 10) / 10; if (Math.abs(v) >= 0.5) f.push({ label, delta: v }); return v; };
  let s = 60;
  const bal = club.finances.balance;
  const debt = Math.max(0, -bal) + unsecuredDebt(club) + 0.5 * remainingDebt(club, ['stadium', 'infra']);
  s += add('Verschuldung gegen Umsatz', -clamp((debt / rev) * 45, 0, 45));
  if (bal > 0) s += add('Rücklagen auf dem Konto', clamp((bal / rev) * 20, 0, 12));
  const hist = (club.finances.seasonHistory ?? []).slice(-3);
  if (hist.length) {
    const avg = hist.reduce((a, h) => a + h.result / Math.max(1, h.revenue), 0) / hist.length;
    s += add(avg >= 0 ? 'Gewinne der letzten Jahre' : 'Verluste der letzten Jahre', clamp(avg * 60, -20, 12));
    const wr = hist[hist.length - 1].wageRatio;
    if (wr > 0.7) s += add('Hohe Gehaltsquote', -clamp((wr - 0.7) * 60, 0, 15));
  }
  s += add('Kapitaldienst laufender Kredite', -clamp((annualService(club) / rev) * 80, 0, 20));
  s += add('Ansehen und Größe des Vereins', clamp((club.reputation - 55) * 0.3, -8, 10));
  if (club.pointDeduction) s += add('Punktabzug wegen Überschuldung', -15);
  if (club.finances.ffp?.banSeason) s += add('Lizenzauflage', -8);
  const score = Math.round(clamp(s, 0, 100));
  const grade: Grade = score >= 78 ? 'A' : score >= 63 ? 'B' : score >= 48 ? 'C' : score >= 33 ? 'D' : 'E';
  return { score, grade, label: GRADE_LABEL[grade], factors: f.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)), revenue: rev };
}

// -----------------------------------------------------------------------------
// Angebot der Bank
// -----------------------------------------------------------------------------
export interface CreditOffer {
  ok: boolean;
  reason?: string;
  kind: LoanKind;
  principal: number;
  years: number;
  bullet: boolean;
  annualRate: number;
  /** Monatliche Rate (endfällig: nur Zinsen). */
  monthly: number;
  /** Zinskosten über die ganze Laufzeit. */
  interestTotal: number;
  /** Höchstsumme für diese Laufzeit/Tilgung. */
  maxPrincipal: number;
  rating: CreditRating;
}

/** Laufzeitaufschlag: 0,1 Punkte je Jahr vom 4. bis 10. Jahr, danach 0,04 je Jahr (30 J. = +1,5 Punkte). */
export const termPremium = (years: number) => clamp(years - 3, 0, 7) * 0.001 + Math.max(0, years - 10) * 0.0004;

/** Jahreszins für Art/Bonität/Laufzeit im Jahr `year` (Bankkredite ohne Zweck-Aufschlag). */
export function creditRate(year: number, kind: LoanKind, grade: Grade, years: number, bullet: boolean, rateCut = 0): number {
  const r = loanInterest(year) + KIND_INFO[kind].premium + GRADE_PREMIUM[grade] + termPremium(years) + (bullet ? 0.004 : 0) - rateCut;
  return Math.round(Math.max(0.01, r) * 10000) / 10000;
}

const monthlyFor = (p: number, rate: number, years: number, bullet: boolean) =>
  bullet ? Math.round((p * rate) / 12) : annuity(p, rate, years * 12);

/** Prüft einen Kreditwunsch (ohne Buchung). `principal` 0 = nur Höchstsumme ermitteln. */
export function creditOffer(club: Club, year: number, kind: LoanKind, principal: number, years: number, bullet: boolean, rateCut = 0): CreditOffer {
  const info = KIND_INFO[kind];
  const rating = creditRating(club, year);
  const rev = rating.revenue;
  const useBullet = bullet && info.bulletOk && years <= BULLET_MAX_YEARS && (rating.grade === 'A' || rating.grade === 'B');
  const rate = creditRate(year, kind, rating.grade, years, useBullet, rateCut);
  // Höchstsumme: Größe nach Umsatz × Bonität, zusätzlich muss der Kapitaldienst tragbar bleiben.
  const sizeMax = rev * info.sizeCap * GRADE_SIZE[rating.grade];
  const room = Math.max(0, info.serviceCap * rev - annualService(club));
  const perUnit = monthlyFor(1_000_000, rate, years, useBullet) * 12 / 1_000_000;
  const serviceMax = perUnit > 0 ? room / perUnit : sizeMax;
  const maxPrincipal = Math.max(0, Math.floor(Math.min(sizeMax, serviceMax) / 10000) * 10000);
  const p = Math.round(principal / 10000) * 10000;
  const monthly = monthlyFor(p, rate, years, useBullet);
  const interestTotal = Math.max(0, useBullet ? monthly * years * 12 : monthly * years * 12 - p);
  const base = { kind, principal: p, years, bullet: useBullet, annualRate: rate, monthly, interestTotal, maxPrincipal, rating };
  if (rating.grade === 'E') return { ...base, ok: false, reason: 'Die Bank lehnt ab: Der Verein gilt derzeit als nicht kreditwürdig.' };
  if (rating.grade === 'D' && kind !== 'liquidity') return { ...base, ok: false, reason: 'Bei ausreichender Bonität gibt die Bank nur noch kurzfristiges Geld aufs Konto.' };
  const bank = APPLY_KINDS.includes(kind);
  const top = maxTerm(year, kind, rating.grade);
  if (bank ? years < 1 || years > top || years !== Math.round(years) : !info.terms.includes(years)) {
    return { ...base, ok: false, reason: bank ? `Die Bank bietet hier höchstens ${top} Jahre Laufzeit an.` : 'Diese Laufzeit bietet die Bank nicht an.' };
  }
  if (maxPrincipal < 10000) return { ...base, ok: false, reason: 'Die Bank lehnt ab: Die Raten aller Kredite wären zu hoch für den Umsatz.' };
  if (p < 10000) return { ...base, ok: false, reason: 'Betrag zu klein.' };
  if (p > maxPrincipal) return { ...base, ok: false, reason: 'Der Betrag übersteigt, was die Bank dem Verein zutraut.' };
  return { ...base, ok: true };
}

/** Neuer Kredit aus einem geprüften Angebot (ID aus der laufenden Nummer, nie aus der Uhrzeit). */
export function loanFromOffer(o: Pick<CreditOffer, 'kind' | 'principal' | 'years' | 'bullet' | 'annualRate' | 'monthly'>, date: string, purpose: string, lender: string): ClubLoan {
  return {
    id: seqId('loan-'), purpose, principal: o.principal, remaining: o.principal, monthlyRate: o.monthly,
    annualRate: o.annualRate, startDate: date, months: o.years * 12, paidMonths: 0, kind: o.kind,
    ...(o.bullet ? { bullet: true } : {}), lender,
  };
}

/** Altschulden zum Spielstart als laufender Kredit (Schnittstelle für die Startfinanzen). */
export function startDebtLoan(club: Club, amount: number, date: string, year: number, years = 8): ClubLoan {
  const rate = creditRate(year, 'start', 'C', years, false);
  return loanFromOffer({ kind: 'start', principal: Math.round(amount / 1000) * 1000, years, bullet: false, annualRate: rate, monthly: annuity(amount, rate, years * 12) }, date, 'Altschulden aus früheren Jahren', 'Hausbank');
}

/** Kosten der vorzeitigen Ablösung (Restschuld + Vorfälligkeitsgebühr). */
export function payoffCost(l: ClubLoan): { total: number; fee: number } {
  const fee = Math.round(l.remaining * KIND_INFO[kindOf(l)].earlyFee);
  return { total: l.remaining + fee, fee };
}

// -----------------------------------------------------------------------------
// Fans um Geld bitten
// -----------------------------------------------------------------------------
/** Fan-Anleihen gibt es im Spiel ab 2011 (erste große Fan-Anleihen deutscher Vereine 2011/12). */
export const FAN_BOND_YEAR = 2011;

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

export interface AppealOutlook {
  /** Erfolgschance 0..1. */
  chance: number;
  /** Erwarteter Betrag bei Erfolg (nominal). */
  amount: number;
  /** Ansehen, das der Aufruf kostet (bei Erfolg bzw. Misserfolg). */
  repCostOk: number;
  repCostFail: number;
  crisis: boolean;
}

/**
 * Spendenaufruf: gelingt selten – außer der Verein steht mit dem Rücken zur Wand
 * (Konto im Minus). Dann helfen treue Fans mit Aktionen wie Rettungs-Trikots,
 * Benefizspiel und Spendenkonto. Ein Aufruf ohne Not kostet Ansehen.
 */
export function appealOutlook(club: Club, year: number, fanMood: number, tradition: number, members: number): AppealOutlook {
  const rev = Math.max(1, lastRevenue(club, year));
  const crisis = club.finances.balance < 0;
  const loyal = clamp(fanMood / 100, 0, 1) * 0.6 + clamp(tradition / 100, 0, 1) * 0.4;
  const chance = crisis ? clamp(0.3 + loyal * 0.45 + (club.finances.balance < -0.2 * rev ? 0.1 : 0), 0.25, 0.85) : clamp(0.04 + loyal * 0.06, 0.03, 0.1);
  // Ertrag: je Mitglied/Fan ein kleiner Betrag; in der Not deutlich mehr.
  const base = rev * (crisis ? 0.035 + loyal * 0.05 : 0.006 + loyal * 0.006);
  const perHead = members * 12 * (year >= 2002 ? 1 : 2) * (crisis ? 1 : 0.3);
  const amount = base + Math.min(perHead, rev * 0.03) / 2;
  return { chance, amount: Math.round(amount / 1000) * 1000, repCostOk: crisis ? 0.3 : 1, repCostFail: crisis ? 0.6 : 1.5, crisis };
}

/** Ergebnis eines Aufrufs – fest aus Verein und Saison (kein Neuladen-Würfeln). */
export function rollAppeal(club: Club, season: string, chance: number): { ok: boolean; factor: number } {
  const r = hash01(`${club.id}:${season}:appeal`);
  return { ok: r < chance, factor: 0.75 + hash01(`${club.id}:${season}:amount`) * 0.5 };
}

export interface FanBondOutlook { ok: boolean; reason?: string; volume: number; rate: number; years: number; fee: number }

/** Fan-Anleihe: endfällig, 5–7 Jahre, Zins über Bankniveau; Volumen nach Fans und Marke. */
export function fanBondOutlook(club: Club, year: number, fanMood: number, members: number): FanBondOutlook {
  const rating = creditRating(club, year);
  const rev = rating.revenue;
  const years = 6;
  // Vorbild: Fan-Anleihen der 2010er mit 5–7 % Zins (Bankniveau + rund 2–3 Punkte).
  const rate = creditRate(year, 'fanbond', rating.grade === 'E' ? 'D' : rating.grade, years, false);
  const volume = Math.round(Math.min(rev * KIND_INFO.fanbond.sizeCap, rev * 0.04 + members * 60 * clamp(fanMood / 60, 0.4, 1.3)) / 10000) * 10000;
  const base = { volume, rate, years, fee: Math.round(volume * 0.04) };
  if (year < FAN_BOND_YEAR) return { ...base, ok: false, reason: `Fan-Anleihen gibt es erst ab ${FAN_BOND_YEAR}.` };
  if ((club.loans ?? []).some((l) => kindOf(l) === 'fanbond')) return { ...base, ok: false, reason: 'Es läuft bereits eine Fan-Anleihe.' };
  if (rating.grade === 'E') return { ...base, ok: false, reason: 'Ohne Bonität zeichnet kaum jemand – die Anleihe würde nicht voll.' };
  if (fanMood < 35) return { ...base, ok: false, reason: 'Die Stimmung unter den Fans ist zu schlecht für eine Anleihe.' };
  return { ...base, ok: true };
}

// -----------------------------------------------------------------------------
// Börsengang
// -----------------------------------------------------------------------------
/** Ausgabepreis je Prozent beim Börsengang (Abschlag 10 % auf den Investorpreis, Kosten 5 %). */
export function ipoPerPct(investorPerPct: number): { gross: number; net: number } {
  const gross = Math.round(investorPerPct * 0.9);
  return { gross, net: Math.round(gross * 0.95) };
}
