// =============================================================================
// GALA KRISTALLSTERN — Ablauf (Wunsch Pascal 12/2026, Mockups „Wahlen spannender“, Variante A)
// Gleicher Ablauf, Auftritt je Epoche:
//   1975–1989 „Sonderheft“: Rangliste auf dem Holztisch, Abdeckblatt deckt von Platz 10 nach
//             oben auf, zum Schluss die Titelseite mit dem Sieger (keine TV-Gala damals).
//   1990–2006 „TV-Gala“: Vorhang, Scheinwerfer, Umschlag der Jury.
//   ab 2007   „Show“: wie die TV-Gala, Finalisten als Umrisse im Nebel.
// Akte der Bühne: Vorhang → Nominierte → Plätze 10–4 → Finalisten → Platz 3 → Finale →
// Umschlag → Sieger → Endbild. Jeder Schritt läuft nach `ms` von selbst weiter (Klick schneller).
// =============================================================================
import type { GBEntry } from '../../game/goldenBallGame';

export type GalaEra = 'heft' | 'tv' | 'show';
export type GalaAct = 'curtain' | 'nominees' | 'count' | 'finalists' | 'third' | 'final' | 'envelope' | 'winner' | 'end' | 'mag' | 'cover';
export interface GalaStep { a: GalaAct; k?: number; ms?: number }

export const galaEra = (year: number): GalaEra => (year < 1990 ? 'heft' : year < 2007 ? 'tv' : 'show');

/** Punkte der Jury (aus der Wertung abgeleitet, gleiche Reihenfolge). */
export const juryPoints = (e: GBEntry) => Math.max(1, Math.round(e.pts * 10));

/** Schrittfolge je Epoche und Länge der Liste (letzter Schritt = Endbild, ohne Zeitgeber). */
export function galaSteps(era: GalaEra, n: number): GalaStep[] {
  if (era === 'heft') {
    const s: GalaStep[] = [];
    for (let k = 0; k <= n; k++) s.push({ a: 'mag', k, ms: k === 0 ? 2200 : k >= n - 2 ? 1900 : 1000 });
    s.push({ a: 'cover' });
    return s;
  }
  const s: GalaStep[] = [{ a: 'curtain', ms: 4500 }];
  if (n >= 4) {
    s.push({ a: 'nominees', ms: 5200 });
    for (let k = 1; k <= n - 3; k++) s.push({ a: 'count', k, ms: k === n - 3 ? 2400 : 1400 });
  }
  if (n >= 3) s.push({ a: 'finalists', ms: 4600 }, { a: 'third', ms: 3600 });
  if (n >= 2) s.push({ a: 'final', ms: 5200 });
  s.push({ a: 'envelope', ms: 4400 }, { a: 'winner', ms: 6500 }, { a: 'end' });
  return s;
}

/** Fortschrittsleiste der Bühne: acht Akte. */
export const GALA_ACTS = ['Vorhang', 'Nominierte', 'Plätze 10–4', 'Finalisten', 'Platz 3', 'Finale', 'Umschlag', 'Sieger'] as const;
const ACT_IX: Partial<Record<GalaAct, number>> = { curtain: 0, nominees: 1, count: 2, finalists: 3, third: 4, final: 5, envelope: 6, winner: 7, end: 7 };
export const actIndex = (a: GalaAct) => ACT_IX[a] ?? 0;
