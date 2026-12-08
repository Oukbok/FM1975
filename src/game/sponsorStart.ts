// =============================================================================
// SPONSORING – STARTPHASE (Wunsch Pascal 8.12.2026): Zum Spielstart übernimmt der
// Manager die Verträge seines Vorgängers (alle Werbeflächen belegt, wie bei den
// KI-Vereinen). Bis zum Ende der Startphase darf er über jeden Vertrag neu verhandeln
// (Angebot des bisherigen Partners, gilt sofort) oder ihn ohne Ablöse auflösen und die
// Fläche neu vergeben. Ablage je Manager: `humans[…].sponsorStart` (game/humanData.ts).
// Spielablauf: game/sponsorGame.ts (initSponsorship, sign, terminationCost).
// =============================================================================
import { SLOT_BY_ID } from '../data/sponsorCatalog';
import { economyScale, yearOf } from '../engine/economy';
import { hashStr, mulberry32 } from '../engine/leagues';
import { slotMarketValue } from '../engine/sponsorship';
import type { Club } from '../types';
import type { SponsorDeal, SponsorDealOffer } from '../types/sponsor';
import { humanData, humanDataPeek } from './humanData';
import type { Game } from './state';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** „31. August 1975“ (UTC). */
export function dateWords(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}. ${MONTHS[m - 1]} ${y}`;
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}

/**
 * Ende der Startphase: 31. August des Startjahres (Ende der Sommerpause), mindestens 45 Tage nach dem Start,
 * höchstens bis zum Saisonende.
 */
export function startPhaseEnd(today: string, seasonEnd: string): string {
  const aug = `${today.slice(0, 4)}-08-31`;
  const min = addDays(today, 45);
  const end = aug > min ? aug : min;
  return end < seasonEnd ? end : seasonEnd;
}

/** Startphase für den Verein `clubId` eröffnen. */
export function openStartPhase(g: Game, clubId: string, until: string): void {
  humanData(g).sponsorStart = { clubId, until };
}

/** Ende der laufenden Startphase des eigenen Vereins (ISO) oder null. */
export function startPhaseUntil(g: Game, c?: Club): string | null {
  const s = humanDataPeek(g)?.sponsorStart;
  if (!s) return null;
  if (c && c.id !== s.clubId) return null;
  if (s.clubId !== g.managedClubId) return null;
  return g.calendar.currentDate <= s.until ? s.until : null;
}

/** Übernommener Vertrag, der gerade ohne Ablöse aufgelöst werden darf. */
export function freeInStartPhase(g: Game, d: SponsorDeal): boolean {
  return !!d.inherited && !!startPhaseUntil(g);
}

/** Angebot des bisherigen Partners für eine Neuverhandlung (gilt sofort nach der Unterschrift). */
export function reopenOffer(g: Game, c: Club, d: SponsorDeal, tier: number, until: string): SponsorDealOffer {
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const rng = mulberry32(hashStr(`reopen|${d.id}|${today}`));
  const market = slotMarketValue(c, d.slot, year, tier) / economyScale(year);
  const value = Math.max(d.annualValue * (0.97 + rng() * 0.08), market * (0.92 + rng() * 0.12));
  const def = SLOT_BY_ID[d.slot];
  const years = def.years[0] + Math.floor(rng() * (def.years[1] - def.years[0] + 1));
  return {
    id: `${d.id}-neu`, slot: d.slot, partner: d.partner, industry: d.industry, country: d.country,
    annualValue: Math.round(value / 500) * 500, years, bonuses: { ...d.bonuses }, clauses: d.clauses.map((x) => ({ ...x })),
    interest: 0.7, rounds: 0, until, renewal: true, reopen: d.id,
  };
}
