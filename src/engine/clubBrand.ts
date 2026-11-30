// =============================================================================
// FINANZEN 2.0 — Marke (regional/national/international), Marke & Ruf nach der
// Saison, Vermarktung. Teil von engine/clubEconomy.ts (dort weitergereicht).
// =============================================================================
import { Club, ClubBrand } from '../types';
import { economyScale, revenueShare } from './economy';
import { legacyFx } from './clubLegacy';

const revenueShareCommercial = (y: number) => revenueShare('commercial', y);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// -----------------------------------------------------------------------------
// Marke
// -----------------------------------------------------------------------------
/** Marke, die allein aus dem Ruf zu erwarten wäre. */
export function brandFromReputation(rep: number): ClubBrand {
  return {
    regional: clamp(rep + 12, 0, 100),
    national: clamp(rep - 8, 0, 100),
    international: clamp((rep - 62) * 1.6, 0, 100),
  };
}

/**
 * Markenwert verändern – gleiche Regel für jeden Verein (Wunsch Pascal 11/2026: die Marke der KI-Vereine
 * soll sich genauso verhalten wie die eigene, kein Dauer-100). Zuwachs wird oben immer zäher: bis 60
 * voll, darüber nur noch der Anteil (100 − Wert) / 40 (bei 90 ein Viertel, bei 98 ein Zwanzigstel);
 * Verluste wirken voll. 100 ist damit praktisch nicht zu halten – die Rückkehr zum Ruf-Anker
 * (`updateBrand`) zieht jede Saison wieder ein Stück herunter.
 */
export function brandStep(v: number, delta: number): number {
  if (delta <= 0) return clamp(v + delta, 0, 100);
  return clamp(v + delta * clamp((100 - v) / 40, 0, 1), 0, 100);
}

/** Zuwachs/Verlust auf alle drei Bereiche einer Marke (Vereinsgelände, Trainingslager, Halle …). */
export function addBrand(b: ClubBrand, d: { regional?: number; national?: number; international?: number }): void {
  if (d.regional) b.regional = brandStep(b.regional, d.regional);
  if (d.national) b.national = brandStep(b.national, d.national);
  if (d.international) b.international = brandStep(b.international, d.international);
}

export function ensureBrand(c: Club): ClubBrand {
  if (!c.brand) c.brand = brandFromReputation(c.reputation ?? 50);
  return c.brand;
}

/**
 * Später Spielstart (Wunsch Pascal 11/2026: Finanzen der Topvereine 2026 realistisch): Weltmarken der
 * Großklubs gibt es dann schon – im Spiel wächst die internationale Marke nur über Jahre Europapokal.
 * Vereine ab Ruf 80 starten deshalb mit höherer internationaler (bis +55) und nationaler Marke (bis +10),
 * voll ab 2017, nichts vor 1992. Gilt für jeden Verein gleich (auch deinen). Bis +45 stieg München Rot beim
 * Start 2026 in drei Saisons noch von 82 auf 91 (Umsatz 690 → 980 Mio. €) – jetzt startet die Spitze nahe
 * ihrem Gleichgewicht. Vorher lag München Rot beim
 * Start 2025/26 bei ≈ 430 Mio. € Umsatz gegen ≈ 860 in echt (docs/research/finanzen-startjahre.md).
 */
export function seedStartBrand(c: Club, year: number): void {
  const rep = c.reputation ?? 50;
  const era = clamp((year - 1992) / 25, 0, 1);
  if (era <= 0 || rep < 80) return;
  const b = ensureBrand(c);
  const k = Math.min(1, (rep - 80) / 12);
  b.international = Math.max(b.international, Math.min(95, b.international + 55 * k * era));
  b.national = Math.max(b.national, Math.min(97, b.national + 10 * k * era));
}

/** Gewicht der internationalen Bekanntheit je Epoche (Globalisierung, Auslands-TV). */
export function internationalWeight(year: number): number {
  return clamp(0.1 + (year - 1975) * 0.011, 0.1, 0.65);
}

export function brandIndex(b: ClubBrand, year: number): number {
  return 0.45 * b.regional + 0.35 * b.national + internationalWeight(year) * b.international;
}

/**
 * Multiplikator für Sponsoring und Fanartikel: Marke im Verhältnis zu dem, was der
 * Ruf allein erwarten lässt. Abnehmender Grenznutzen und Deckel (Sättigung).
 */
/**
 * Median des Markenverhältnisses der KI-Erstligisten (gesetzt zum Saisonstart, game/clubLegacyGame.ts
 * `bindReachRef`): Über Jahrzehnte wachsen die Marken vieler KI-Vereine über das, was ihr Ruf erwarten
 * lässt – ohne diesen Bezug lag der Median-Erstligist 2025 in einem 1975 begonnenen Spiel bei Fanartikeln
 * und Vermarktung beim Anderthalbfachen eines 2025 begonnenen Spiels. Höchstens geteilt, nie vergrößert.
 */
let ratioMedian = 1;
export function setBrandRatioMedian(m: number): void { ratioMedian = Math.max(1, m || 1); }
export function resetBrandRatioMedian(): void { ratioMedian = 1; }

/** Markenverhältnis ohne Bezug (Marke ÷ was der Ruf erwarten lässt). */
export function brandRatio(c: Club, year: number): number {
  return brandIndex(ensureBrand(c), year) / Math.max(10, brandIndex(brandFromReputation(c.reputation ?? 50), year));
}

export function commercialMultiplier(c: Club, year: number): number {
  const ratio = brandRatio(c, year) / ratioMedian;
  // × Strahlkraft aus Jahrzehnten Erfolg (engine/clubLegacy.ts, 1 = Ligamittel), gedämpft wie beim Sponsoring.
  return Math.pow(clamp(ratio, 0.6, 1.9), 0.8) * Math.sqrt(legacyFx(c.id));
}

// -----------------------------------------------------------------------------
// Marke & Ruf nach der Saison
// -----------------------------------------------------------------------------
export interface SeasonOutcome {
  /** Platz in der Liga (1 = Meister), Ligagröße, Ebene (1 = 1. Liga). */
  position: number;
  size: number;
  tier: number;
  cupWinner: boolean;
  /** Europapokal-Punkte (siehe engine/world.ts seasonEuroPoints). */
  euroPoints: number;
  euroTitle: boolean;
}

export function updateBrand(c: Club, o: SeasonOutcome, year: number, isManaged: boolean): void {
  const b = ensureBrand(c);
  const perf = o.size > 1 ? 1 - (o.position - 1) / (o.size - 1) : 0.5;
  const tierBonus = o.tier === 1 ? 0 : o.tier === 2 ? -2.5 : -5;
  const anchor = brandFromReputation(c.reputation ?? 50);
  const champion = o.tier === 1 && o.position === 1;
  // Regional: treue Fans, wenig Schwankung.
  // Erfolg über brandStep (oben zäh), Rückkehr zum Ruf-Anker linear – gleiche Rechnung für alle Vereine.
  b.regional = brandStep(b.regional, (perf - 0.5) * 1.5 + tierBonus * 0.3 + (anchor.regional - b.regional) * 0.05);
  // National: Titel und Tabellenplatz zählen.
  b.national = brandStep(b.national, (perf - 0.5) * 3 + tierBonus + (champion ? 4 : 0) + (o.cupWinner ? 2 : 0)
    + (anchor.national - b.national) * 0.08);
  // International: Europapokal und Meistertitel; ab den 1990ern wichtiger.
  // Seit den 1990ern (Champions League, weltweite Übertragungen) bringt jeder Europapokal-Abend mehr
  // internationale Bekanntheit: wer Jahr für Jahr weit kommt, wird zur Weltmarke.
  const euroW = 0.7 + 0.3 * clamp((year - 1990) / 30, 0, 1);
  const intGain = o.euroPoints * euroW + (o.euroTitle ? 6 : 0) + (champion ? (year >= 1990 ? 2.5 : 1) : 0);
  b.international = brandStep(b.international, intGain - 1.2 + (anchor.international - b.international) * 0.06);
  // Ruf der KI-Vereine driftet mit dem Erfolg (der eigene Verein: siehe game/day.ts).
  if (!isManaged) {
    const repTarget = 35 + perf * 30 + (o.tier === 1 ? 20 : o.tier === 2 ? 8 : 0) + (champion ? 8 : 0);
    c.reputation = Math.round(clamp(c.reputation + (repTarget - c.reputation) * 0.12, 20, 99));
  }
}

// -----------------------------------------------------------------------------
// Vermarktung (Partner, Lizenzen, Werbung) – Business-Plätze laufen über das Stadionumfeld
// -----------------------------------------------------------------------------
/** Durchschnittsumsatz eines Erstligisten 1975 (Recherche: Median ≈ 4,5 Mio. DM; Bezug für die Vermarktung). */
export const AVG_REVENUE_1975 = 4_500_000;
/** Anteil der pauschalen Vermarktung, der neben Sponsoring 2.0 und Hospitality bleibt (vorher 0,85). */
export const COMMERCIAL_REST = 0.3;

/**
 * Jahreswert der Vermarktung (nominal): 1975 praktisch null, ab den 1990ern ein
 * Hauptpfeiler. Große Marken verdienen überproportional (internationale Strahlkraft),
 * gedeckelt durch die Markenwerte (max. 100).
 */
export function commercialAnnualFor(c: Club, tier: number, year: number): number {
  const b = ensureBrand(c);
  const growth = Math.max(0, revenueShareCommercial(year) - revenueShareCommercial(1975));
  const size = Math.pow(Math.max(5, brandIndex(b, year)) / 45, 1.5);
  const tierF = tier <= 1 ? 1 : tier === 2 ? 0.35 : 0.1;
  // Hospitality (Business-Plätze) verdient das Stadionumfeld (engine/grounds.ts), Partner,
  // Trikot, Banden und Ausrüster das Sponsoring 2.0 (engine/sponsorship.ts). Hier bleiben
  // Lizenzen, Events, Kooperationen und sonstige Vermarktung: Anteil COMMERCIAL_REST.
  return Math.round(AVG_REVENUE_1975 * economyScale(year) * growth * 0.6 * size * tierF * COMMERCIAL_REST);
}
