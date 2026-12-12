// =============================================================================
// WIE GUT KENNT DER EIGENE VEREIN DAS POTENZIAL SEINER SPIELER? (Wunsch Pascal)
// -----------------------------------------------------------------------------
// Fremde Spieler schätzen die Scouts (Scouting-Stab + Datenzentrum). Beim eigenen
// Kader sehen die Trainer den Spieler täglich: es zählt das Bessere aus Scouts und
// Trainerteam (Torhüter: Torwarttrainer-Niveau), dazu die Jahre im Verein – jede
// volle Saison macht die Spanne schmaler, nach drei vollen Saisons (Jugend zählt mit)
// ist das Potenzial genau bekannt (engine/scouting.ts `updateScoutEstimate`).
// Zugehörigkeit wie bei der Harmonie (`joinedDay` in engine/harmony.ts): letzter
// fester Wechsel, sonst Eintritt in die Jugend, sonst die feste Vorgeschichte.
// Neu gerechnet bei Winter-/Großer Bewertung, beim Saisonwechsel, beim Laden und
// beim Spielstart. Nur Anzeige: Engine und KI lesen die Spanne des eigenen Kaders nicht.
// Ausnahme (Wunsch Pascal 12/2026): Der Kader beim Spielstart ist sofort voll bekannt – als
// kenne der Manager den Verein schon länger –, ebenso jeder Neuzugang (Transfer, Leihe,
// gekaufter Jugendspieler: vorher gescoutet). Merkliste je Mensch `humans[id].known`.
// Nur Eigengewächse, die nach dem Spielstart aus der Jugend kommen, lernt man über die Jahre kennen.
// =============================================================================
import type { Player } from '../types';
import { dataScoutingBonus } from '../engine/infrastructure';
import { dayNo, isoOfDay, joinedDay } from '../engine/harmony';
import { KNOWN_AFTER_SEASONS, fullSeasonsSince, updateScoutEstimate } from '../engine/scouting';
import { humanData, humanDataPeek } from './humanData';
import { ownCoaching } from './coachingGame';
import { staffEffectsOf } from './staffGame';
import type { Game } from './state';
import { clubMgmt } from './clubMgmt';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Qualität des Scoutings (0,3–1): Scouting-Stab und Datenzentrum. */
export function ownScoutQuality(g: Game): number {
  const club = g.clubs[g.managedClubId];
  const fx = staffEffectsOf(g);
  return Math.min(1, 0.3 + (fx.scouting ?? 0) * 2 + dataScoutingBonus(club?.infrastructure?.dataCenter ?? 1) * 2);
}

/** Trainer-Niveau → Genauigkeit 0–1 (Niveau 50 = nichts, Ligaschnitt ~78 ≈ 0,7, ab 90 = 1). */
export const coachKnowledge = (level: number): number => clamp((level - 50) / 40, 0, 1);

/** Stichtag für die angenommene Vorgeschichte (wie die Harmonie des Vereins). */
function joinT0(g: Game, clubId: string): number {
  const t0 = g.clubs[clubId]?.harmony?.t0;
  return typeof t0 === 'number' && Number.isFinite(t0) ? t0 : dayNo(`${g.startYear ?? 1975}-07-01`);
}

/** Spieler beim Verein `clubId` als voll bekannt merken (Spielstart-Kader, Neuzugänge). */
export function markKnown(g: Game, ids: Iterable<string>, clubId: string = g.managedClubId): void {
  const known = (humanData(g).known ??= {});
  for (const id of ids) known[id] = clubId;
}

/** Kennt der Mensch diesen Spieler voll (Spielstart-Kader oder Neuzugang, noch beim selben Verein)? */
export function isFullyKnown(g: Game, p: Player): boolean {
  return humanDataPeek(g)?.known?.[p.id] === p.clubId;
}

/** Ein Wechsel (engine/history.ts `recordTransfer`): Neuzugang des eigenen Vereins ist voll bekannt. */
export function noteOwnArrival(g: Game, p: Player, toClubId: string | undefined, kind?: 'loan' | 'back'): void {
  if (!toClubId || toClubId !== g.managedClubId || kind === 'back') return;
  markKnown(g, [p.id], toClubId);
}

/**
 * Ältere Spielstände (idempotent, nur einmal): Kader des eigenen Vereins als bekannt nachtragen –
 * alle Spieler, die schon vor dem Spielstart da waren oder per Wechsel kamen; Eigengewächse danach nicht.
 */
export function migrateKnownSquad(g: Game): void {
  const club = g.clubs[g.managedClubId];
  if (!club || humanDataPeek(g)?.known) return;
  const t0 = joinT0(g, club.id);
  const ids: string[] = [];
  for (const id of club.playerIds) {
    const p = g.players[id];
    if (!p) continue;
    const viaTransfer = (p.history?.transfers ?? []).some((t) => t.kind !== 'back' && t.toClub === club.name);
    if (viaTransfer || joinedDay(p, t0) <= t0) ids.push(id);
  }
  markKnown(g, ids, club.id);
}

/** Volle Saisons, die der Spieler beim jetzigen Verein ist (Jugendjahre zählen mit; voll bekannt = genau). */
export function seasonsAtClub(g: Game, p: Player): number {
  const join = isoOfDay(joinedDay(p, joinT0(g, p.clubId)));
  const n = fullSeasonsSince(join, Number(g.season.slice(0, 4)));
  return isFullyKnown(g, p) ? Math.max(n, KNOWN_AFTER_SEASONS) : n;
}

/** Genauigkeit 0–1 für einen Spieler des eigenen Kaders: das Bessere aus Scouts und Trainerteam. */
function ownQuality(g: Game, p: Player, scout: number, team: ReturnType<typeof ownCoaching> | null): number {
  const coach = team ? coachKnowledge(p.naturalPosition === 'TW' ? team.gkLevel : team.level) : 0;
  return Math.max(scout, coach);
}

/** Genauigkeit 0–1 deines Stabs für einen eigenen Spieler (Scouts bzw. Trainerteam; auch für verdeckte Werte). */
export function ownKnowQuality(g: Game, p: Player): number {
  return ownQuality(g, p, ownScoutQuality(g), clubMgmt(g).staff ? ownCoaching(g) : null);
}

/** Spannen des eigenen Kaders neu rechnen (Profis; die Jugend nähert sich wöchentlich an). */
export function refreshOwnEstimates(g: Game, only?: Player): void {
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const scout = ownScoutQuality(g);
  const team = clubMgmt(g).staff ? ownCoaching(g) : null;
  for (const id of only ? [only.id] : club.playerIds) {
    const p = g.players[id];
    if (!p || p.isYouth || p.clubId !== club.id || !club.playerIds.includes(id)) continue;
    updateScoutEstimate(p, ownQuality(g, p, scout, team), true, seasonsAtClub(g, p));
  }
}
