// =============================================================================
// IRONMAN – Wahl beim Spielstart (Wunsch Pascal 8.12.2026): ein einziger Spielstand,
// kein Neuladen. Jede Entscheidung bleibt, wie sie gefallen ist.
//  • Der Spielstand hat einen festen Platz (`iron-…`), das Spiel speichert dorthin
//    selbst: gleich nach dem Start, jede Woche (Montag), nach jedem eigenen Spiel,
//    am Saisonende und beim Verlassen. „Speichern“ im Menü schreibt ohne Fenster an
//    denselben Platz, „Laden“ gibt es im laufenden Spiel nicht.
//  • Anpfiff im Textmodus: Vor dem Anstoß wird gespeichert und das Spiel als „läuft“
//    vermerkt (`matchOpen`). Wer mitten im Spiel das Fenster schließt, findet es beim
//    nächsten Laden fertig simuliert vor – kein zweiter Versuch.
//  • Spielende (Abstieg aus der untersten Liga): kein „Letzten Spielstand laden“.
//  • Fremde Spiele dürfen einen Ironman-Stand nicht überschreiben (SaveBrowser).
// Spielstand: optionales `game.ironman` (fehlt = normales Spiel), Meta `SaveMeta.ironman`.
// Gilt fürs ganze Spiel (nicht je Manager): eine Regel der Partie wie die Hallenwahl.
// =============================================================================
import { makeMessage, pushMessage } from '../engine/messages';
import type { Game } from './state';
import { personOf } from './person';

export interface IronmanState {
  /** Fester Platz des einzigen Spielstands. */
  slot: string;
  /** Spieltag (ISO) beim Start der Ironman-Partie. */
  since: string;
  /** Laufendes eigenes Spiel (Match-ID), seit dem Anpfiff im Textmodus gespeichert. */
  matchOpen?: string;
}

export const IRONMAN_SLOT_PREFIX = 'iron-';
export const isIronmanSlot = (slot: string) => slot.startsWith(IRONMAN_SLOT_PREFIX);

/** Texte für die Wahl im Spielstart (Assistent) und das Wiki. */
export const IRONMAN_TEXT = {
  off: 'Speichern und Laden wie gewohnt – beliebig viele Spielstände.',
  on: 'Ein einziger Spielstand, den das Spiel selbst speichert. Kein Neuladen: Jede Entscheidung und jedes Ergebnis bleibt.',
};

/** Neue Ironman-Partie: Platz festlegen (beim Spielstart, newGame.ts). */
export function initIronman(g: Game, on: boolean | undefined, now = Date.now()): void {
  if (!on) return;
  g.ironman = { slot: `${IRONMAN_SLOT_PREFIX}${now.toString(36)}`, since: g.calendar.currentDate };
}

export const ironmanOf = (g: Game | null | undefined): IronmanState | null => g?.ironman ?? null;
export const isIronman = (g: Game | null | undefined): boolean => !!g?.ironman;

/** Wochentag-Regel: Ironman speichert jeden Montag (Spieldatum UTC). */
export function ironmanWeeklyDue(g: Game): boolean {
  if (!g.ironman) return false;
  const d = new Date(`${g.calendar.currentDate.slice(0, 10)}T00:00:00Z`);
  return d.getUTCDay() === 1;
}

/** Anpfiff im Textmodus vermerken (danach speichern). */
export function markMatchOpen(g: Game, matchId: string): void {
  if (g.ironman) g.ironman.matchOpen = matchId;
}

/** Eigenes Spiel ist fertig (nach `processDay`). */
export function clearMatchOpen(g: Game): void {
  if (g.ironman) delete g.ironman.matchOpen;
}

/**
 * Beim Laden: Wurde ein eigenes Spiel angepfiffen und das Fenster vor dem Abpfiff geschlossen?
 * Liefert die Match-ID, wenn genau dieses Spiel heute noch offen ansteht.
 */
export function openMatchOnLoad(g: Game, dueMatchId: string | null | undefined): string | null {
  const id = g.ironman?.matchOpen;
  if (!id) return null;
  if (dueMatchId !== id) { delete g.ironman!.matchOpen; return null; }
  return id;
}

/** Nachricht nach dem Nachsimulieren eines abgebrochenen Spiels. */
export function noteMatchFinishedOnLoad(g: Game, label: string): void {
  pushMessage(personOf(g).messages, makeMessage({
    date: g.calendar.currentDate, category: 'match', from: 'Ironman',
    subject: 'Abgebrochenes Spiel wurde zu Ende gespielt',
    shortText: `${label}: Das Spiel lief beim Verlassen noch und wurde zu Ende simuliert.`,
    bodyText: `${label}: Du hattest das Spiel angepfiffen und das Spiel vor dem Abpfiff verlassen. `
      + 'Im Ironman-Modus gibt es keinen zweiten Versuch – das Spiel wurde beim Laden zu Ende simuliert. '
      + 'Das Ergebnis steht im Spielbericht.',
  }));
}
