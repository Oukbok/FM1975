// =============================================================================
// Nachrichtenticker für die Zeitung (Paket 8, Wunsch Pascal 12/2026: deutlich weniger
// Nachrichten im Posteingang, die nur Stimmung machen).
// Meldungen ohne Bezug zum eigenen Verein (Spitzentransfers anderer Vereine, Trainer-
// entlassungen, Europapokalsieger, Gewinner/Verlierer der Bewertungsrunde, Relegation
// fremder Ligen) landen nicht mehr im Posteingang, sondern nur hier – die Zeitung
// (game/press/newsStories.ts › messageStories) liest beide Listen.
// =============================================================================
import type { InboxMessage } from '../types';
import type { Game } from './state';
import { personOf } from './person';

/** Höchstzahl gemerkter Meldungen (die Zeitung braucht nur die letzten Wochen). */
const MAX_WIRE = 60;

/** Meldung nur für die Zeitung (neueste zuerst, begrenzt). */
export function pushWire(g: Game, msg: InboxMessage): void {
  const list = (g.newsWire ??= []);
  list.unshift({ ...msg, read: true });
  if (list.length > MAX_WIRE) list.length = MAX_WIRE;
}

/** Alle Meldungen, aus denen die Zeitung schöpft: Posteingang + Ticker. */
export const pressSourceMessages = (g: Game): InboxMessage[] => (g.newsWire?.length ? [...personOf(g).messages, ...g.newsWire] : personOf(g).messages);
