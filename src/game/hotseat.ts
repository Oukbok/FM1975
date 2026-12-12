// =============================================================================
// HOT SEAT (Mehrspieler an einem Rechner, Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Weitere Menschen beim Spielstart anlegen (`registerHumans` gleich nach dem Aufbau des
// Spielstands, damit die KI ihre Vereine von Anfang an auslässt; `startHumans` am Ende
// von createNewGame: Stab, Budget, Kenntnis des Kaders, Begrüßung … aus ihrer Sicht).
// Im Spiel: `humanDueToAct` – wer außer dem Menschen am Zug muss jetzt handeln
// (eigenes Spiel fällig oder offene Entscheidung)? Dann hält die Zeit für alle an
// (Entscheidung Pascal 12.12.2026) und die Oberfläche übergibt den Zug.
// =============================================================================
import { makeMessage, pendingDecisions, pushMessage } from '../engine/messages';
import type { ManagerProfile } from '../types';
import { recordBudgetPlan } from './budgetPlan';
import { cateringSeasonStart } from './cateringGame';
import { clubMgmt } from './clubMgmt';
import { createDefaultWeeklyPlan } from '../engine/weeklyTraining';
import type { Game } from './state';
import { activeHumanId, humanData, humanIds, withHuman } from './humanData';
import { findOwnMatchDue, isPrepared } from './ownMatch';
import { personOf } from './person';
import { markKnown, refreshOwnEstimates } from './potentialKnowledge';
import { startPrivateLife } from './private/privateStart';
import { ensureRoles } from './squadRolesGame';
import { ensureStadiumBlocks } from './stadiumGame';
import { startingStaff } from './trainerTeam';
import { fillYouthTeams } from './youthTeams';

/** Weiterer Mensch beim Spielstart (Assistent „Multiplayer“). */
export interface ExtraHuman {
  clubId: string;
  manager: ManagerProfile;
  privateLife?: boolean;
}

/** Kennungen der weiteren Menschen: h2, h3, h4. */
export const extraHumanId = (i: number) => `h${i + 2}`;

/** Weitere Menschen mit Verein eintragen (vor dem übrigen Aufbau, damit KI-Abfragen sie kennen). */
export function registerHumans(g: Game, extras: ExtraHuman[] | undefined): void {
  (extras ?? []).forEach((x, i) => {
    if (!x.clubId || x.clubId === g.managedClubId) return;
    const h = humanData(g, extraHumanId(i));
    h.clubId = x.clubId;
    h.manager = x.manager;
    h.messages = [];
    (g.mgmt ??= {})[x.clubId] = { hiredStaff: [], trainingPlan: createDefaultWeeklyPlan(), marketing: {}, activities: [] };
  });
}

/** Start der weiteren Menschen aus ihrer Sicht (am Ende von createNewGame). */
export function startHumans(g: Game, extras: ExtraHuman[] | undefined): void {
  (extras ?? []).forEach((x, i) => {
    const id = extraHumanId(i);
    if (!humanIds(g).includes(id)) return;
    withHuman(g, id, () => {
      const club = g.clubs[g.managedClubId];
      if (!club) return;
      clubMgmt(g).staff = startingStaff(g);
      clubMgmt(g).hiredStaff = (clubMgmt(g).staff ?? []).map((m) => m.roleId);
      fillYouthTeams(g, g.calendar.currentDate);
      ensureStadiumBlocks(g);
      cateringSeasonStart(g);
      recordBudgetPlan(g, { pending: true });
      ensureRoles(g);
      if (x.privateLife === false) personOf(g).privateOff = true;
      else startPrivateLife(g);
      markKnown(g, club.playerIds);
      refreshOwnEstimates(g);
      pushMessage(personOf(g).messages, makeMessage({
        date: g.calendar.currentDate, category: 'board', from: 'Vereinsvorstand',
        subject: `Willkommen bei ${club.name}, ${x.manager.name}!`,
        shortText: 'Der Vorstand heißt dich willkommen und nennt das Saisonziel.',
        bodyText: `Sehr geehrte(r) ${x.manager.name},\n\nherzlich willkommen als neue(r) Manager(in) von ${club.name}! Wir freuen uns auf die Zusammenarbeit in der Saison ${g.season}.\n\nUnser Ziel: ${club.boardExpectation}\n\nDie Mannschaft steht bereit, der Kader ist einsatzfähig. Nutze Training, Trainerteam und Transfermarkt klug – einen Cheftrainer stellst du unter Training › Trainerteam ein. Wir vertrauen auf dein Geschick.\n\nSportliche Grüße\nDer Vorstand von ${club.name}`,
        actionRequired: false,
      }));
    });
  });
}

/** Spielen mehrere Menschen? */
export function isHotSeat(g: Game): boolean {
  return humanIds(g).length > 1;
}

/** Grund, warum ein anderer Mensch jetzt dran ist. */
export type HumanDueReason = 'match' | 'decision';

/**
 * Muss ein anderer Mensch als der am Zug jetzt handeln? Eigenes Spiel heute (noch nicht gespielt)
 * oder eine offene Entscheidung im Postfach – beides hält auch im Einzelspiel an.
 */
export function humanDueToAct(g: Game): { id: string; reason: HumanDueReason } | null {
  const me = activeHumanId(g);
  for (const id of humanIds(g)) {
    if (id === me) continue;
    const hit = withHuman(g, id, (): HumanDueReason | null => {
      if (!g.clubs[g.managedClubId]) return null;
      const due = findOwnMatchDue(g);
      if (due && !isPrepared(due)) return 'match';
      if (pendingDecisions(personOf(g).messages ?? []).length > 0) return 'decision';
      return null;
    });
    if (hit) return { id, reason: hit };
  }
  return null;
}

/** Anzeige-Liste aller Menschen: Kennung, Name, Verein (der am Zug zuerst markiert). */
export function humanRoster(g: Game): { id: string; name: string; clubId: string; active: boolean }[] {
  const me = activeHumanId(g);
  return humanIds(g).map((id) => {
    const clubId = id === me ? g.managedClubId : humanData(g, id).clubId ?? '';
    const name = id === me ? personOf(g).manager?.name ?? '' : humanData(g, id).manager?.name ?? '';
    return { id, name, clubId, active: id === me };
  });
}

/**
 * Saisonwechsel im Hot Seat: Nur die Spielerliga hat volle Kader – alle Menschen müssen darin bleiben.
 * Steigt ein weiterer Mensch allein auf oder ab, bleibt er bei den anderen; dafür wechselt ein anderer
 * Verein der Spielerliga an seiner Stelle (vorerst, bis mehrere volle Ligen gehen).
 * Gibt die getauschten Paare zurück (für Meldungen/Tests).
 */
export function keepHumansTogether(g: Game, membership: Record<string, { ids: string[] }>): [string, string][] {
  const keyOf = (id: string) => Object.keys(membership).find((k) => membership[k].ids.includes(id));
  const home = keyOf(g.managedClubId);
  if (!home) return [];
  const swaps: [string, string][] = [];
  for (const id of humanIds(g)) {
    if (id === activeHumanId(g)) continue;
    const club = humanData(g, id).clubId;
    if (!club) continue;
    const away = keyOf(club);
    if (!away || away === home) continue;
    const homeIds = membership[home].ids;
    // Kandidat: letzter Nicht-Mensch der Spielerliga, der nicht schon aus der Liga des Menschen kam.
    const humans = new Set(humanIds(g).map((h) => (h === activeHumanId(g) ? g.managedClubId : humanData(g, h).clubId)));
    const swap = [...homeIds].reverse().find((c) => !humans.has(c));
    if (!swap) continue;
    homeIds[homeIds.indexOf(swap)] = club;
    const awayIds = membership[away].ids;
    awayIds[awayIds.indexOf(club)] = swap;
    swaps.push([club, swap]);
  }
  return swaps;
}
