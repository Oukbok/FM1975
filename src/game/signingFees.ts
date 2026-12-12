// =============================================================================
// HANDGELD & BERATERPROVISION DER KI-VEREINE (Wunsch Pascal: Spieler fordern
// zusätzlich Handgelder in realistischen Höhen je Epoche – auch bei KI-Vereinen)
// -----------------------------------------------------------------------------
// Der eigene Verein verhandelt Handgeld/Provision am Verhandlungstisch
// (game/contractTalk.ts, game/transferTalks.ts). KI-Vereine zahlen dieselben
// Einmalzahlungen beim Zugang – Höhe aus der Forderung des Spielers
// (engine/playerWishes.ts `wageDemand` → `signingWeeks`) bzw. aus dem Gehalt.
// Gebucht als Transferausgabe („Handgeld …“), zieht vom Transferbudget ab.
// Prämien (Sieg/Remis) zahlen alle Vereine schon laufend (engine/finances.ts
// PLAYER_WIN_BONUS, WAGE_OVERHEAD im KI-Gehaltsrahmen).
// =============================================================================
import type { Club, Player } from '../types';
import { economyScale } from '../engine/economy';
import { book } from '../engine/finances';
import { personaOf } from '../engine/persona';
import { agentShare, hasAgent, signingWeeks, type WageDemand } from '../engine/playerWishes';
import type { Game } from './state';
import { isHumanClub } from './humanData';

/** Einmalzahlungen (1975-Basis) eines KI-Zugangs: Handgeld + Beraterprovision. */
export function aiSigningCost(p: Player, wage: number, year: number, free: boolean, demand?: Pick<WageDemand, 'signingFee' | 'agentFee'>): { signing: number; agent: number } {
  if (demand) return { signing: Math.max(0, demand.signingFee), agent: Math.max(0, demand.agentFee) };
  const geld = personaOf(p).geld;
  const signing = Math.round(wage * signingWeeks(year, free && year >= 1996 ? 'free' : 'transfer', geld) / 100) * 100;
  const agent = hasAgent(p, year) ? Math.round(agentShare(year) * wage * 52 * 2.5 / 100) * 100 : 0;
  return { signing, agent };
}

/**
 * Bucht Handgeld und Provision eines KI-Zugangs beim Käufer (nicht beim eigenen Verein – der verhandelt
 * selbst; im Sim-Autopiloten zählt er als KI). Gibt den nominalen Betrag zurück.
 */
export function bookAiSigning(g: Game, buyer: Club, p: Player, today: string, free: boolean, demand?: Pick<WageDemand, 'signingFee' | 'agentFee'>): number {
  const mine = isHumanClub(g, buyer.id) && !(g as { simAutoManage?: boolean }).simAutoManage;
  if (mine) return 0;
  const year = Number(today.slice(0, 4));
  const { signing, agent } = aiSigningCost(p, p.contract.weeklyWage, year, free, demand);
  // Wer knapp bei Kasse ist, handelt Einmalzahlungen herunter: höchstens 40 % des freien Guthabens, mindestens
  // ein Viertel der Forderung (sonst kein Wechsel – der ist hier schon vollzogen, also nur gedeckelt).
  const scale = economyScale(year);
  const cash = Math.max(0, buyer.finances.balance) / scale * 0.4;
  const once = Math.round(Math.min(signing + agent, Math.max(cash, (signing + agent) / 4)));
  if (once <= 0) return 0;
  const nominal = Math.round(once * scale);
  book(buyer.finances, today, -nominal, 'transfer_expense', `Handgeld/Provision ${p.fullName}`, false);
  buyer.finances.transferBudget -= once;
  return nominal;
}
