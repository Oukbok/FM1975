// =============================================================================
// KI-VEREINE: TALENTE IM PROFITRAINING UND ALS AUSHILFE (Wunsch Pascal: „Computer-
// Vereine sollen das auch nutzen.“) – sonntags vor der Jugendentwicklung (day.ts),
// deterministisch aus dem Spielstand, nichts gespeichert außer `Player.youthCall`.
//
//  • Aushilfe (game/youthCall.ts `moveYouthToPros`, Modus 1 Woche, bis Sonntag):
//    Personalnot – weniger als 16 einsatzbereite Profis (Elf + Bank) bzw. kein
//    Torhüter – holt die besten spielberechtigten Jugendspieler (höchstens 2), dazu
//    höchstens ein großes Talent (≥ 4 Sterne, Stärke nahe am Kader). Nur Aug.–Mai.
//    Wer weiter gebraucht wird, bleibt eine Woche länger; sonst zurück (still).
//  • Mittraining (im Jugend-Topf, ohne Einsatz): die besten Talente ab 15 – 1, mit
//    Jugend-Philosophie des Trainers bzw. guter Ausbildung (Qualität ≥ 60) bis 3.
//  • Zusammen nie mehr als PRO_TRAINING_FREE → kein Abzug am Profitraining der KI.
// Weltvereine ohne vollen Kader: vereinfacht in game/worldYouth.ts (Jahresentwicklung).
// =============================================================================
import type { Club, Player } from '../types';
import type { Game } from './state';
import { addDaysISO } from '../engine/trainingPlan';
import { calledUpYouth, endYouthCall, moveYouthToPros, youthCallMinAge } from './youthCall';
import { PRO_TRAINING_FREE, PRO_TRAINING_MIN_AGE, proSquadLevel, proTrainingGrowth } from './youthProTraining';
import { isHumanClub } from './humanData';

/** Einsatzbereite Profis, unter denen die KI Jugendliche zur Aushilfe holt (Elf + Bank). */
export const AI_CALL_NEED = 16;
const AI_CALL_SHORT_MAX = 2;

const byTalent = (a: Player, b: Player) => b.potentialStars - a.potentialStars || b.overall - a.overall || (a.id < b.id ? -1 : 1);
const byStrength = (a: Player, b: Player) => b.overall - a.overall || b.potentialStars - a.potentialStars || (a.id < b.id ? -1 : 1);

/** Läuft für diesen Verein die KI (eigener Verein nur im Autopiloten der Simulation)? */
function aiRuns(g: Game, c: Club): boolean {
  if (c.guest) return false;
  if (!isHumanClub(g, c.id)) return true;
  return !!(g as Game & { simAutoManage?: boolean }).simAutoManage;
}

/** Spielzeit, in der die KI Jugendliche hochholt (keine Vorbereitung, nicht in den letzten Tagen). */
function inSeason(g: Game, today: string): boolean {
  const m = Number(today.slice(5, 7));
  return m !== 6 && m !== 7 && today < addDaysISO(g.calendar.seasonEndDate, -7);
}

/** Gewünschte Aushilfen eines KI-Vereins (IDs, Reihenfolge = Vorrang). */
export function aiWantedCalls(g: Game, club: Club, today: string): string[] {
  if (!inSeason(g, today)) return [];
  const min = youthCallMinAge(today);
  const pros = club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.youthCall);
  const ready = pros.filter((p) => !p.injury && !(p.suspensionMatches > 0));
  const called = calledUpYouth(g, club);
  // Kandidaten: Jugend im Topf + schon Abgestellte (die bleiben, wenn weiter gebraucht).
  const cands = [
    ...club.youthPlayerIds.map((id) => g.youthPlayers[id]),
    ...called,
  ].filter((p): p is Player => !!p && p.age >= min && !p.injury).sort(byStrength);
  const out: string[] = [];
  const take = (p: Player | undefined) => { if (p && !out.includes(p.id)) out.push(p.id); };
  if (!ready.some((p) => p.naturalPosition === 'TW')) take(cands.find((p) => p.naturalPosition === 'TW'));
  const short = Math.min(AI_CALL_SHORT_MAX, Math.max(0, AI_CALL_NEED - ready.length));
  for (const p of cands) { if (out.length >= short) break; take(p); }
  const level = proSquadLevel(g, club);
  take(cands.filter((p) => p.potentialStars >= 4 && p.overall >= level - 10).sort(byTalent)[0]);
  return out.slice(0, PRO_TRAINING_FREE);
}

/** Mittrainierende eines KI-Vereins (im Jugend-Topf), nach den Aushilfen. */
export function aiTrainees(g: Game, club: Club, calls: number): Player[] {
  const n = Math.min(PRO_TRAINING_FREE - calls, 1 + (club.coach?.philosophy === 'jugend' ? 1 : 0) + ((club.youthInvest?.quality ?? 0) >= 60 ? 1 : 0));
  if (n <= 0) return [];
  return club.youthPlayerIds.map((id) => g.youthPlayers[id])
    .filter((p): p is Player => !!p && p.age >= PRO_TRAINING_MIN_AGE && !p.injury && p.potentialStars >= 3)
    .sort(byTalent).slice(0, n);
}

/**
 * Sonntags vor der Jugendentwicklung: Aushilfen der KI verlängern/zurückschicken/neu
 * holen, danach die Mittrainierenden bestimmen. Rückgabe: Zuschlag je Verein für
 * developYouthWeekly (engine/youthWeekly.ts `playerBonus`).
 */
export function aiProTrainingWeekly(g: Game, today: string): Map<string, (p: Player) => number> {
  const bonus = new Map<string, (p: Player) => number>();
  for (const club of Object.values(g.clubs)) {
    if (!aiRuns(g, club)) continue;
    const want = aiWantedCalls(g, club, today);
    const keep = new Set(want);
    for (const p of calledUpYouth(g, club)) {
      if (keep.has(p.id)) { p.youthCall!.until = addDaysISO(today, 7); keep.delete(p.id); }
      else endYouthCall(g, p, today, '', true);
    }
    for (const id of keep) {
      const p = g.youthPlayers[id];
      if (p && club.youthPlayerIds.includes(id)) moveYouthToPros(g, club, p, 'w1', today);
    }
    const trainees = aiTrainees(g, club, calledUpYouth(g, club).length);
    if (!trainees.length) continue;
    const ids = new Set(trainees.map((p) => p.id));
    const avg = proSquadLevel(g, club);
    bonus.set(club.id, (p) => (ids.has(p.id) ? proTrainingGrowth(p, avg) : 0));
  }
  return bonus;
}
