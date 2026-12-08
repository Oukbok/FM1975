// =============================================================================
// MANAGER-FÄHIGKEITEN — Wirkung im Spiel (nur der Verein des Menschen)
// -----------------------------------------------------------------------------
// Jede Stelle im Spiel fragt hier nach; keine Fähigkeit wirkt direkt auf die
// Spielstärke in der Match-Engine. Stufe 4 = neutral (Faktor 1 bzw. 0).
//   Angriff/Abwehr/Athletik → game/trainerTeam.ts blockFactorFn (Trainingsbausteine)
//   Athletik                → trainingInjuryReduction (Trainingsverletzungen)
//   Taktik                  → game/cohesionGame.ts (Tempo der Eingespieltheit)
//   Menschenführung         → game/playerTalk.ts (Gesprächserfolg), game/moraleJolt.ts (Moral nach Niederlagen)
//   Jugendarbeit            → game/dayYouthIntake.ts (Potenzial des neuen Jahrgangs)
//   Verhandlung             → game/transferTalks.ts (Ablöse), transferPlayerTalk/contractTalk (Gehalt)
//   Marketing               → engine/financeBook.ts Buchungs-Haken (Sponsoren, Werbung, Fanartikel, Vermarktung)
// Epochengewicht: Marketing wirkt vor 1990 nur halb (wenig Werbegeld), Verhandlung ab 1996 stärker
// (ablösefreie Wechsel, Berater).
// =============================================================================
import { setBookHook } from '../../engine/financeBook';
import type { FinanceCategory, TrainingBlockCategory } from '../../types';
import type { Game } from '../state';
import { mgrSkillsPeek } from './state';
import { FULL, shareOf, type MgrSkill } from './skills';

const yearOf = (g: Game) => Number(g.calendar.currentDate.slice(0, 4));

/** Epochengewicht einer Fähigkeit. */
export function eraWeight(k: MgrSkill, year: number): number {
  if (k === 'marketing') return year < 1990 ? 0.5 : 1;
  if (k === 'verhandlung') return year >= 1996 ? 1.25 : 1;
  return 1;
}

/** Anteil der vollen Wirkung (−0,4 … +1, mit Epochengewicht); ohne Zustand 0. */
export function mgrShare(g: Game, k: MgrSkill): number {
  const st = mgrSkillsPeek(g);
  if (!st) return 0;
  return shareOf(st.lv[k]) * eraWeight(k, yearOf(g));
}

const TRAIN_SKILL: Partial<Record<TrainingBlockCategory, MgrSkill>> = {
  technique: 'angriff', passing: 'angriff', shooting: 'angriff', setpieces: 'angriff',
  defending: 'abwehr', heading: 'abwehr',
  conditioning: 'athletik', speed: 'athletik', strength: 'athletik', athletics: 'athletik',
};

/** Fähigkeit, die einen Trainingsbaustein anleitet (null = keine). */
export function mgrSkillForBlock(cat: TrainingBlockCategory): MgrSkill | null {
  return TRAIN_SKILL[cat] ?? null;
}

/** Faktor auf den Trainingsreiz eines Bausteins (0,94 … 1,15). */
export function mgrTrainFactor(g: Game, cat: TrainingBlockCategory): number {
  const k = TRAIN_SKILL[cat];
  return k ? 1 + FULL[k] * mgrShare(g, k) : 1;
}

/** Zusätzliche Senkung des Trainings-Verletzungsrisikos (−0,05 … +0,12). */
export function mgrInjuryReduction(g: Game): number {
  return 0.12 * mgrShare(g, 'athletik');
}

/** Faktor auf das Tempo der Eingespieltheit (0,76 … 1,6). */
export function mgrCohesionFactor(g: Game): number {
  return 1 + FULL.taktik * mgrShare(g, 'taktik');
}

/** Zuschlag auf die Erfolgsaussicht in Spielergesprächen (−0,06 … +0,15). */
export function mgrTalkBonus(g: Game): number {
  return FULL.fuehrung * mgrShare(g, 'fuehrung');
}

/** Faktor auf Moralverluste nach Niederlagen (1,14 … 0,65). */
export function mgrMoraleLossFactor(g: Game): number {
  return 1 - 0.35 * mgrShare(g, 'fuehrung');
}

/** Potenzial-Zuschlag je neuem Jugendspieler (−2 … +5). */
export function mgrYouthPotBonus(g: Game): number {
  return Math.round(FULL.jugend * mgrShare(g, 'jugend'));
}

/** Faktor auf die Ablöseforderung beim Kauf (1,05 … 0,85). */
export function mgrFeeFactor(g: Game): number {
  return 1 - FULL.verhandlung * mgrShare(g, 'verhandlung');
}

// Übertragene Aufgaben (game/delegation.ts): Verhandelt der Stab, zählt dessen Können, nicht deins.
let staffActing = 0;
/** `fn` als Aufgabe des Stabs ausführen (Manager-Fähigkeiten wirken darin nicht). */
export function asStaff<T>(fn: () => T): T {
  staffActing++;
  try { return fn(); } finally { staffActing--; }
}

/** Faktor auf Gehaltsforderungen (1,03 … 0,9); verhandelt der Stab, 1. */
export function mgrWageFactor(g: Game): number {
  return staffActing ? 1 : 1 - 0.08 * mgrShare(g, 'verhandlung');
}

const MARKETING: ReadonlySet<FinanceCategory> = new Set<FinanceCategory>(['sponsorship', 'advertising', 'merchandise', 'commercial']);

/** Faktor auf Marketing-Erlöse (0,97 … 1,15). */
export function mgrIncomeFactor(g: Game): number {
  return 1 + FULL.marketing * mgrShare(g, 'marketing');
}

/** Buchungs-Haken binden (bei jedem Binden des Spielstands, game/resetModuleState.ts bindGameIds). */
export function bindManagerSkills(g: Game): void {
  setBookHook((fin, category, amount) => {
    if (amount <= 0 || !MARKETING.has(category)) return amount;
    if (fin !== g.clubs[g.managedClubId]?.finances) return amount;
    const f = mgrIncomeFactor(g);
    return f === 1 ? amount : Math.round(amount * f);
  });
}
