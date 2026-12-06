// Kadergröße eines Vereins im laufenden Spiel (engine/squadSize.ts): Epoche aus dem Spieldatum,
// Liga-Ebene aus der Tabelle bzw. der Sim-Liga, Ansehen des Vereins.
import type { Club, Player } from '../types';
import { GROUP_OF } from '../engine/aiManager';
import { autoFillLineup } from '../engine/lineupAI';
import { legendIds } from './legendsGame';
import type { Game } from './state';
import { squadSizeFor, type SquadSize } from '../engine/squadSize';
import { tierOf } from './careerState';

export function clubSquadSize(g: Game, club: Club, date = g.calendar.currentDate): SquadSize {
  return squadSizeFor(club.id, Number(date.slice(0, 4)), tierOf(g, club.id) ?? 1, club.reputation ?? 65);
}

/** Mindestzahl je Mannschaftsteil, die beim Kürzen bleibt. */
const KEEP_GROUP: Record<string, number> = { TW: 2, IV: 3, RV: 1, LV: 1, ZM: 3, RF: 1, LF: 1, ST: 2 };

/**
 * Spielstart: Kader auf die Größe der Epoche bringen. Starspieler und Kaderspieler der echten
 * Kader (game/legendsGame.ts) ersetzen erzeugte Spieler ihres Mannschaftsteils; wo sie mehr sind,
 * gehen die schwächsten erzeugten Spieler, bis das Ziel des Vereins erreicht ist. Echte Spieler
 * bleiben immer – ein Verein mit 30 echten Spielern behält alle 30.
 */
export function trimStartSquads(g: Game): void {
  const stars = legendIds(g);
  for (const club of Object.values(g.clubs)) {
    if (club.guest || /^(am\d|res-)/.test(club.id)) continue;
    const { target } = clubSquadSize(g, club);
    let cut = false;
    const groupOf = (id: string) => GROUP_OF[g.players[id]?.naturalPosition ?? 'ZM'] ?? 'ZM';
    while (club.playerIds.length > target) {
      const count: Record<string, number> = {};
      for (const id of club.playerIds) count[groupOf(id)] = (count[groupOf(id)] ?? 0) + 1;
      const cand = club.playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !stars.has(p.id)
        && count[groupOf(p.id)] > (KEEP_GROUP[groupOf(p.id)] ?? 3)).sort((a, b) => a.overall - b.overall)[0];
      if (!cand) break;
      club.playerIds = club.playerIds.filter((x) => x !== cand.id);
      delete g.players[cand.id];
      cut = true;
    }
    if (cut && club.tactics) club.tactics = autoFillLineup(club, g.players, club.tactics);
  }
}
