// =============================================================================
// GEGNER-VORBEREITUNG DER KI-TRAINER (Wunsch Pascal 12.12.2026: der Spieler soll
// nur einen kleinen Vorteil haben, wenn er gut arbeitet)
// -----------------------------------------------------------------------------
// Der Mensch bekommt einen kleinen Bonus auf die Tagesform, wenn er den
// Gegnerbericht liest und seine Taktik nach den Tipps stellt (game/oppReport.ts
// `prepBonusOf`, bis 1 %). KI-Trainer bereiteten sich bisher gar nicht vor – ein
// Vorsprung schon fürs Lesen. Jetzt bereitet sich jeder KI-Trainer nach seiner
// Taktik-Fähigkeit vor: Höchstwert wie beim Menschen (Stufe der Epoche, Fachwissen
// aus der Fähigkeit), davon trifft er 30–80 % (schwach → stark). Der Mensch liegt
// damit nur vorn, wenn er besser vorbereitet ist als der Trainer gegenüber.
// Ohne Zufall: Spiele bleiben aus dem Seed gleich reproduzierbar.
// =============================================================================
import { coachRepLevel } from '../staffGen';
import type { Club } from '../../types';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Stufe des Gegnerberichts, die ein KI-Verein der Epoche hat (Video ab 1993, Daten ab 2013). */
export function aiReportTier(year: number): 1 | 2 | 3 {
  return year >= 2013 ? 3 : year >= 1993 ? 2 : 1;
}

/** Höchster Vorbereitungs-Bonus je Stufe und Fachwissen 0–20 (gleiche Formel wie game/oppReport.ts `prepMax`). */
export function prepCap(tier: 1 | 2 | 3, skill: number): number {
  const s = clamp(skill, 0, 20);
  return tier === 3 ? 0.006 + s * 0.0002 : tier === 2 ? 0.0045 + s * 0.00015 : 0.003 + s * 0.0001;
}

/** Vorbereitung eines KI-Trainers auf den Gegner: Anteil auf die Tagesform (0 ohne Trainer). */
export function aiPrepOf(club: Club, year: number): number {
  const c = club.coach;
  if (!c) return 0;
  const taktik = (c.sm as { skills?: { taktik?: number } } | undefined)?.skills?.taktik ?? coachRepLevel(c.reputation);
  const q = clamp((taktik - 40) / 57, 0, 1);
  return Math.round(prepCap(aiReportTier(year), q * 20) * (0.3 + 0.5 * q) * 10000) / 10000;
}
