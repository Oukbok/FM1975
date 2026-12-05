// Zuschlag der Erinnerungsstücke auf die Museumseinnahmen (game/legacy/museum.ts).
// Eigene Datei ohne Spielablauf-Abhängigkeiten, damit engine/grounds.ts sie nutzen kann.
import type { Club } from '../types';

/** Höchster Zuschlag der Sammlung auf die Museumseinnahmen (+100 %). */
export const MUSEUM_PULL_MAX = 1;
/** Wertpunkte für den vollen Zuschlag. */
export const MUSEUM_PULL_POINTS = 200;

/** Summe der Werte aller Erinnerungsstücke. */
export function collectionPoints(club: Club | undefined): number {
  return (club?.memorabilia?.items ?? []).reduce((s, x) => s + x.v, 0);
}

/** Zuschlag der Sammlung auf Museums-Einnahmen (0 … MUSEUM_PULL_MAX). */
export function museumPullOf(club: Club | undefined): number {
  return Math.min(MUSEUM_PULL_MAX, collectionPoints(club) / MUSEUM_PULL_POINTS);
}
