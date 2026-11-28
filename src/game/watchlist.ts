// =============================================================================
// Beobachtungsliste (Wunsch Pascal: Knopf „Beobachten“ in der Spielerinfo-Box des
// Transfermarkts). Nur eine Liste von Spieler-IDs im optionalen `game.watchlist`
// (fehlt = leer, keine Migration). Angezeigt unter Transfermarkt › Beobachtung,
// Reiter „Beobachtet“. Ehemalige oder verschwundene Spieler fallen beim Lesen weg.
// =============================================================================
import type { Game } from './state';

/** Höchstzahl, damit der Spielstand nicht wächst. */
export const WATCH_MAX = 60;

export function isWatched(g: Game, id: string): boolean {
  return !!g.watchlist?.includes(id);
}

/** Aufnehmen bzw. entfernen; Rückgabe: jetzt auf der Liste? */
export function toggleWatch(g: Game, id: string): boolean {
  const xs = (g.watchlist ??= []);
  const i = xs.indexOf(id);
  if (i >= 0) { xs.splice(i, 1); return false; }
  if (xs.length >= WATCH_MAX) xs.shift();
  xs.push(id);
  return true;
}

/** IDs der Liste ohne eigene Spieler (neueste zuerst). */
export function watchIds(g: Game): string[] {
  return [...(g.watchlist ?? [])].reverse().filter((id) => g.players[id]?.clubId !== g.managedClubId);
}
