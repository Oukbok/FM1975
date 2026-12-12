// =============================================================================
// MEDIZINCHECK DER KI-VEREINE (Wunsch Pascal 12/2026: „Medizincheck auch für KI-Vereine, damit sie
// ebenfalls mal einen Fehlkauf erleben“)
// -----------------------------------------------------------------------------
// Dieselbe Untersuchung wie bei dir (game/medicalCheck.ts `examinePlayer`): Stufe je Epoche
// (Vereinsarzt → Röntgen → MRT → Komplettcheck), ohne Mannschaftsarzt eine Stufe weniger, Zuschlag aus
// dem Fachwissen Medizin des Arztes. Die KI-Vereine haben echte Stäbe (game/staffAi.ts) – reiche Vereine
// mit gutem Arzt finden mehr, kleine Vereine 1975 fast nichts.
// Entscheidung des Käufers:
//   • Risiko 3 (Karriereende droht): Abbruch.
//   • Risiko 2 (nicht ausgeheilt, lange Krankenakte, anfälliger Körper erkannt): Kauf → Ablöse nachverhandeln
//     (Verkäufer gibt 12 % nach oder nicht; dann verzichtet der Käufer meist), Leihe → Absage.
//   • sonst: Wechsel wie geplant.
// Was der Arzt übersieht, bleibt im Spieler: bricht ein verdeckter Rückfall beim neuen Verein innerhalb
// eines Jahres auf oder fällt ein übersehen anfälliger Spieler lange aus (ein übersehenes Karriereende
// beendet die Laufbahn im Sommer), meldet die Sportpresse den Fehlkauf (`Player.medMiss`,
// game/injuryDaily.ts). Kein Zufall (fester Schlüssel je Spieler/Käufer/Tag), keine Zufallsfolge wird
// verschoben. Zähler je Saison in `aiSquadLog` (medDrops/medCuts/medMissed).
// =============================================================================
import { yearOf } from '../engine/economy';
import { hash01 } from '../engine/transferMarket';
import { makeMessage } from '../engine/messages';
import type { StaffMember } from '../engine/staffPeople';
import type { Club, Player } from '../types';
import { noteSquad } from './aiSquadLog';
import { examinePlayer, FIND, medSkillBonus, medTierOf, type MedTier } from './medicalCheck';
import { pushWire } from './newsWire';
import { staffIndex } from './staffAi';
import type { Game } from './state';
import { teamSkill } from './trainerTeam';

export type AiMedAct = 'go' | 'cut' | 'drop';

/** Ab dieser wahren Anfälligkeit (0–100) gilt ein Körper als anfällig – etwa das anfälligste Zehntel der Spieler. */
export const PRONE = 45;

export interface AiMedResult {
  act: AiMedAct;
  /** Ablöse nach dem Befund (bei `cut` gesenkt). */
  fee: number;
  tier: MedTier;
  /** Gefundenes Risiko 0–3. */
  risk: number;
  /** Verdecktes Problem übersehen (Rückfall/Karriereende vorgemerkt oder sehr anfällig, aber nicht gefunden). */
  missed: boolean;
}

// Verein → Stab, einmal je Spiel und Tag (staffIndex läuft über alle Personen der Welt).
const cache = new WeakMap<Game, { d: string; idx: Map<string, StaffMember[]> }>();
function staffOf(g: Game, clubId: string): StaffMember[] | undefined {
  const d = g.calendar.currentDate;
  let c = cache.get(g);
  if (!c || c.d !== d) { c = { d, idx: staffIndex(g) }; cache.set(g, c); }
  return c.idx.get(clubId);
}

/** Stufe und Zuschlag des Käufers: echter Stab, sonst nach Ruf geschätzt (Weltvereine, alte Stände). */
export function aiMedSetup(g: Game, buyer: Club, year: number): { tier: MedTier; bonus: number } {
  const staff = staffOf(g, buyer.id);
  if (staff?.length) {
    const doc = staff.some((m) => m.roleId === 'mannschaftsarzt');
    return { tier: medTierOf(year, doc), bonus: medSkillBonus(teamSkill(staff, 'medizin', year)) };
  }
  const rep = buyer.reputation ?? 60;
  return { tier: medTierOf(year, rep >= 60), bonus: medSkillBonus(30 + rep * 0.45) };
}

/**
 * Medizincheck eines KI-Vereins vor Kauf (`fee` > 0 möglich) oder Leihe. Der Käufer ist ein KI-Verein,
 * der Verkäufer beliebig (auch du). Gibt zurück, ob und zu welcher Ablöse es weitergeht.
 */
export function aiMedical(g: Game, p: Player, buyer: Club, fee: number, kind: 'buy' | 'loan' = 'buy'): AiMedResult {
  const today = g.calendar.currentDate;
  const year = yearOf(today);
  const { tier, bonus } = aiMedSetup(g, buyer, year);
  const seed = `${buyer.id}|${p.id}|${today}|aimed`;
  let { risk } = examinePlayer(p, today, tier, bonus, seed);
  // Anfälliger Körper (wahrer Wert ≥ PRONE, etwa das anfälligste Zehntel): Der Arzt erkennt ihn mit der
  // Trefferquote für Anfälligkeit seiner Stufe – der Käufer behandelt das wie einen bedenklichen Befund.
  const prone = (p.development?.injuryProneness ?? 30) >= PRONE;
  if (prone && hash01(seed + 'prone') < Math.min(0.98, FIND[tier][2] + bonus)) risk = Math.max(risk, 2) as typeof risk;
  // Verdeckt: vorgemerkter Rückfall, drohendes Karriereende, anfälliger Körper.
  const hidden = !!(p.injuryRecur || p.injuryCareerEnd) || prone;
  const missed = hidden && risk < 2;
  let act: AiMedAct = 'go';
  let out = fee;
  if (risk >= 3) act = 'drop';
  else if (risk >= 2) {
    if (kind === 'loan' || fee <= 0) act = 'drop';
    // Verkäufer gibt nach (60 %) → 12 % weniger; sonst verzichtet der Käufer meist (70 %).
    else if (hash01(seed + 'cut') < 0.6) { act = 'cut'; out = Math.round((fee * 0.88) / 5000) * 5000; }
    else if (hash01(seed + 'walk') < 0.7) act = 'drop';
  }
  if (act === 'drop') noteSquad(g, 'medDrops');
  else if (act === 'cut') noteSquad(g, 'medCuts');
  return { act, fee: out, tier, risk, missed };
}

/** Nach dem Wechsel: übersehenes Problem merken, damit die Presse den Fehlkauf melden kann. */
export function noteAiMedMiss(g: Game, p: Player, r: AiMedResult): void {
  if (!r.missed) return;
  p.medMiss = { c: p.clubId, d: g.calendar.currentDate };
  noteSquad(g, 'medMissed');
}

/** Kurzer Satz für die KI-Transfernachrichten. */
export function aiMedNews(buyer: Club, p: Player, r: AiMedResult): string {
  return r.act === 'drop'
    ? `${buyer.name} lässt den Wechsel von ${p.fullName} nach dem Medizincheck platzen`
    : `${buyer.name} drückt nach dem Medizincheck die Ablöse für ${p.fullName}`;
}

/**
 * Ein vorgemerkter Rückfall bricht auf bzw. ein übersehen anfälliger Neuzugang fällt ≥ 4 Wochen aus
 * (game/injuryDaily.ts, Trainingsverletzungen und Rückfälle): War es ein übersehenes Problem eines
 * KI-Neuzugangs (≤ 1 Jahr beim selben Verein), meldet die Sportpresse den Fehlkauf. Einmal je Spieler.
 */
export function aiMedMissStrikes(g: Game, p: Player, recur: boolean): void {
  const m = p.medMiss;
  if (!m) return;
  delete p.medMiss;
  const club = g.clubs[p.clubId];
  const today = g.calendar.currentDate;
  if (!club || club.id !== m.c || club.id === g.managedClubId) return;
  if (Date.parse(today) - Date.parse(m.d) > 365 * 86_400_000) return;
  const subject = `Fehlkauf? ${p.fullName} fällt bei ${club.shortName ?? club.name} ${recur ? 'erneut' : 'lange'} aus`;
  pushWire(g, makeMessage({
    date: today, category: 'transfer', from: 'Sportpresse', relatedId: p.id, subject,
    shortText: recur
      ? 'Die alte Verletzung war offenbar nie ausgeheilt – der Medizincheck hat sie nicht gefunden.'
      : 'Der Neuzugang gilt als anfällig – beim Medizincheck war das niemandem aufgefallen.',
    bodyText: `${club.name} hatte ${p.fullName} erst vor wenigen Monaten verpflichtet. `
      + (recur ? 'Jetzt ist die alte Verletzung wieder aufgebrochen.' : 'Jetzt fällt er mit der nächsten langen Verletzung aus, Insider sprechen von einem anfälligen Körper.')
      + ' Beim Medizincheck vor dem Wechsel war davon nichts aufgefallen.',
  }));
}
