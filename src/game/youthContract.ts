// =============================================================================
// JUGEND- ODER PROFIVERTRAG (Wunsch Pascal: „Es soll ausgewählt werden können,
// ob der Spieler für die Jugend oder den Profikader verpflichtet wird, indem ihm
// ein Jugendvertrag oder Profivertrag angeboten wird. Der Spieler soll auch
// realistische Forderungen haben, seiner Stärke im Verhältnis zum Verein
// angemessen.“)
// -----------------------------------------------------------------------------
//   • `youthOptionFor`: Wahl am Verhandlungstisch für Spieler von 16 bis 18
//     (unter 16 kein Vertrag, game/talentTransfer.ts `minorBlocker`). Was er will,
//     folgt aus seiner Lage in deinem Profikader (engine/squadRoles.ts): Wer dort
//     mitspielen könnte oder ein großes Talent mit Ehrgeiz ist, will Profi werden;
//     wer bei den Profis nur auf der Tribüne säße, freut sich über die Jugend.
//     Jugendgehalt wie im eigenen Nachwuchs (engine/youth.ts: ≈ Stärke × 8,
//     1975-Basis), je nach Verein etwas mehr; Laufzeit bis zum Ende der A-Jugend.
//   • `signAsYouth`: Nach dem Wechsel in die eigene Jugend (A-/B-Jugend nach
//     Alter, game/youthTeams.ts), zählt nicht zum Gehaltsbudget der Profis.
// =============================================================================
import type { YouthOption } from '../engine/contractNegotiation';
import { personaOf } from '../engine/persona';
import { deriveRole, roleIdx, roleLabel, squadSpot } from '../engine/squadRoles';
import { MIN_SIGN_AGE } from '../data/worldYouthRules';
import type { Club, Player } from '../types';
import type { Game } from './state';
import { startersOf } from './squadRolesGame';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Höchstalter für einen Jugendvertrag (danach nur Profivertrag). */
export const YOUTH_CONTRACT_MAX_AGE = 18;

/**
 * Faires Jugendgehalt (Wochengehalt, 1975-Basis): Ausbildungsvertrag ≈ 30–45 % seiner
 * Profiforderung (`proFair`), große Talente etwas mehr, nie über dem Jugendgehalt des
 * eigenen Nachwuchses (engine/youth.ts: ≈ Stärke × 8).
 */
export function youthWageFor(p: Player, club: Club, proFair: number): number {
  const pot = Math.max(p.overall, p.development?.basePotential ?? p.development?.potentialAbility ?? p.overall);
  const talent = clamp((pot - 70) / 80, 0, 0.15);
  const own = (p.overall * 8 + 30) * (0.8 + (club.reputation ?? 60) / 250);
  return Math.max(10, Math.round(Math.min(own, proFair * (0.3 + talent)) / 10) * 10);
}

/** Wahl Jugend-/Profivertrag für diesen Spieler bei `club` (undefined = nur Profivertrag). */
export function youthOptionFor(g: Game, p: Player, club: Club, proFair = Infinity): YouthOption | undefined {
  if (p.age < MIN_SIGN_AGE || p.age > YOUTH_CONTRACT_MAX_AGE) return undefined;
  const squad = club.playerIds.map((id) => g.players[id]).filter((x): x is Player => !!x && !x.isYouth && x.id !== p.id);
  const pot = Math.max(p.overall, p.development?.basePotential ?? p.development?.potentialAbility ?? p.overall);
  const spot = squadSpot(p, squad, startersOf(club));
  const base = deriveRole({ age: p.age, overall: p.overall, pot }, spot);
  const pe = personaOf(p);
  const reasons: string[] = [];
  let want: YouthOption['want'] = 'either';
  const gap = Math.round(p.overall - spot.xiAvg);
  if (roleIdx(base) >= roleIdx('rotation')) { want = 'pro'; reasons.push(`Er könnte bei deinen Profis schon mitspielen (${roleLabel(base)}) – er will einen Profivertrag.`); }
  else if (pot >= spot.xiAvg + 10 && p.age >= 17 && pe.ehrgeiz >= 60) { want = 'pro'; reasons.push('Großes Talent mit Ehrgeiz – die Jugend ist ihm zu klein, er will zu den Profis.'); }
  else if (gap <= -10 && p.age <= 17) { want = 'youth'; reasons.push(`Bei deinen Profis säße er auf der Tribüne (${gap} zur ersten Elf) – in der Jugend bekommt er Spielpraxis.`); }
  else reasons.push(`Bei deinen Profis wäre er ${roleLabel(base)} – Jugend- oder Profivertrag ist ihm beides recht.`);
  if (pe.geld >= 70 && want !== 'pro') reasons.push('Ein Profigehalt würde er natürlich gern nehmen.');
  const maxYears = clamp(19 - p.age, 1, 3);
  return { fair: youthWageFor(p, club, proFair), want, maxYears, reasons };
}

/** Nach dem Wechsel: in die eigene Jugend statt in den Profikader. */
export function signAsYouth(g: Game, p: Player, club: Club, date: string): void {
  club.playerIds = club.playerIds.filter((id) => id !== p.id);
  delete g.players[p.id];
  p.isYouth = true;
  p.youthJoined = date;
  p.transferListed = false;
  p.role = undefined;
  g.youthPlayers[p.id] = p;
  if (!club.youthPlayerIds.includes(p.id)) club.youthPlayerIds.push(p.id);
  if (club.tactics) club.tactics.substitutes = (club.tactics.substitutes ?? []).filter((id) => id !== p.id);
  if (club.tactics?.lineupMap) for (const [slot, id] of Object.entries(club.tactics.lineupMap)) if (id === p.id) delete club.tactics.lineupMap[slot];
}
