// =============================================================================
// MANAGER-AUTOPILOT, Teil Vorstand (tests/simManager.ts, MANAGER=1)
// -----------------------------------------------------------------------------
// Realismus-Prüfung 12/2026: Der eigene Verein wurde in den Test-Vorlagen zum Seriensieger
// (Frankfurt Rot 31 Meisterschaften in 55 Jahren). Ursache vor allem: Der eigene Verein rechnet
// mit der vollen Vereinswirtschaft (Sponsoren, Fanartikel …) statt dem KI-Haushalt, im Autopiloten
// bekommt er dann das KI-Transferbudget aus dem ganzen Kontostand (`aiTransferBudget`) und kauft
// jedes Jahr die Besten. Ein echter Manager bekommt vom Vorstand ein Budget, das sich an der
// Liga orientiert (game/budgetPlan.ts, im Autopiloten aus). Deshalb deckelt dieser Teil das
// Transferbudget je Saison auf 90 % des größten Budgets der Ligakonkurrenz (BOARD_CAP) – der Verein
// kann mit den Großen mithalten, aber sie nicht Jahr für Jahr überbieten.
// =============================================================================
import type { Game } from '../src/game/state';
import { lastRevenue } from '../src/engine/clubEconomy';
import { economyScale } from '../src/engine/economy';
import { WAGE_OVERHEAD } from '../src/engine/finances';

const BOARD_CAP = Number(process.env.BOARD_CAP ?? 0.9);
export const boardStats = { season: '', before: 0, cap: 0, wageFrame: 0, wageCap: 0 };

// Meister je Saison (Tabellenführer am letzten Tag der Saison): nach Titeln wird der Kader
// wie bei echten Meistern geplündert (tests/simManagerInbox.ts `champRecent`) und der Vorstand
// hält das Geld zusammen – sonst entstehen Dauer-Dynastien.
const champs: boolean[] = [];
let seen = { season: '', leader: '' };
/** Wie viele der letzten drei Saisons hat der eigene Verein die Liga gewonnen? */
export const champRecent = () => champs.slice(-3).filter(Boolean).length;
export const champLast = () => !!champs[champs.length - 1];

/** Täglich: sobald die KI ihre Saisonbudgets gesetzt hat, das eigene Budget einmal je Saison deckeln. */
export function managerBoardDaily(g: Game): void {
  if (seen.season && seen.season !== g.season) champs.push(seen.leader === g.managedClubId);
  const lead = g.table?.rows?.[0];
  if (lead && (lead.played ?? 0) > 0) seen = { season: g.season, leader: lead.clubId };
  else if (seen.season !== g.season) seen = { season: g.season, leader: '' };
  wageCap(g);
  if (!g.aiMarket || g.aiMarket.season !== g.season || boardStats.season === g.season) return;
  const me = g.clubs[g.managedClubId];
  if (!me) return;
  const ids = (g.table?.rows ?? []).map((r) => r.clubId).filter((id) => id !== me.id);
  const rivals = ids.map((id) => g.clubs[id]?.finances.transferBudget ?? 0);
  if (!rivals.length) return;
  const cap = Math.max(...rivals) * BOARD_CAP * [1, 0.6, 0.4, 0.3][champRecent()];
  boardStats.season = g.season;
  boardStats.before = me.finances.transferBudget;
  boardStats.cap = cap;
  if (me.finances.transferBudget > cap) me.finances.transferBudget = cap;
}

/**
 * Gehaltsrahmen wie beim Vorstand eines echten Vereins: höchstens so groß wie der größte Rahmen der
 * Ligakonkurrenz (nach Titeln weniger). Das Geldpolster, das die KI zusätzlich auf zwei Jahre verteilt
 * für Gehälter nutzt (game/aiClubs.ts `aiCanPay`), wird abgezogen – sonst kauft ein reicher eigener
 * Verein nach Bosman jeden ablösefreien Star.
 */
function wageCap(g: Game): void {
  const me = g.clubs[g.managedClubId];
  if (!me || me.finances.aiWageFrame == null) return;
  const year = Number(g.calendar.currentDate.slice(0, 4));
  const rivals = (g.table?.rows ?? []).map((r) => r.clubId).filter((id) => id !== me.id)
    .map((id) => g.clubs[id]?.finances.aiWageFrame ?? 0);
  if (!rivals.length) return;
  const rev = lastRevenue(me, year);
  const cash = Math.max(0, me.finances.balance - 0.3 * rev) / economyScale(year) / 104 / WAGE_OVERHEAD;
  const cap = Math.max(...rivals) * [1, 0.9, 0.8, 0.75][champRecent()] - cash;
  boardStats.wageFrame = me.finances.aiWageFrame; boardStats.wageCap = cap;
  if (me.finances.aiWageFrame > cap) me.finances.aiWageFrame = Math.max(0, Math.round(cap));
}

export function managerBoardReport(): string {
  const k = (v: number) => `${Math.round(v / 1000)}k`;
  return `   VORSTAND Transferbudget ${k(boardStats.before)} → Deckel ${k(boardStats.cap)} (größtes Budget der Liga × ${BOARD_CAP}, Titel zuletzt ${champRecent()}/3) | Gehaltsrahmen ${k(boardStats.wageFrame)} → Deckel ${k(boardStats.wageCap)} je Woche`;
}
