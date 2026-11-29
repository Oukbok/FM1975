// =============================================================================
// STARSPIELER – Kennungen nachführen (ohne Abhängigkeiten, damit Weltpool,
// Kaderwechsel und Verkäufe ins Ausland sie aufrufen können, ohne Zyklen).
// Ein Starspieler behält seinen Eintrag in `game.legends2.done`, auch wenn er
// eine neue Spieler-ID bekommt (Verkauf ins Ausland → Weltspieler, Abstieg seines
// Vereins → Weltkader, Jugend → Weltjugend und zurück).
// =============================================================================
import type { Game } from './state';

// Änderungszähler je Spielstand (Schlüssel für den ID-Zwischenspeicher in legendsGame.ts; WeakMap = kein Modul-Zustand).
const revs = new WeakMap<object, number>();
export const starRev = (g: Game): number => revs.get(g) ?? 0;
export const bumpStars = (g: Game): void => { revs.set(g, starRev(g) + 1); };

/** Spieler `from` heißt jetzt `to` (nur Starspieler werden nachgeführt; sonst nichts). */
export function renameStar(g: Game, from: string, to: string): void {
  const d = g.legends2?.done;
  if (!d || from === to) return;
  for (const k in d) if (d[k] === from) { d[k] = to; bumpStars(g); return; }
}
