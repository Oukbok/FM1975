// =============================================================================
// BRIEFING-ARTIKEL — ausführliche Texte (Wunsch Pascal 12/2026: „deutlich länger“)
// -----------------------------------------------------------------------------
// Je Ereignis der Briefing-Seite (Aufmacher + Nebenthemen, Schlüssel
// „<Startjahr>|<Titel>“) und je Karte „Neu im Spiel“ (Schlüssel = Titel bzw.
// Muster für ganze Familien wie Trainingslager-Ziele oder Ausbaustufen) eigene
// Absätze. Ein Absatz ist ein Text oder [Zwischentitel, Text].
// Regeln: gutes Deutsch, historisch belegbar, keine echten Vereins-/Personen-/
// Marken-/Verbandsnamen (Vereine = Stadt + Farbe, Verbände neutral), Beträge in
// DM/€ nur mit Jahreszahl im Satz (Umrechnung über engine/moneyText.ts).
// Kein Frauenfußball (Pascal 12/2026, dauerhaft).
// Verwendet in game/briefingArticle.ts; Prüfung `npm run test:briefing`.
// =============================================================================
import { STORIES_1975 } from './stories1975';
import { STORIES_1985 } from './stories1985';
import { STORIES_1995 } from './stories1995';
import { STORIES_2005 } from './stories2005';
import { STORIES_2015 } from './stories2015';
import { STORIES_2025 } from './stories2025';
import { CARD_TEXTS, CARD_PATTERNS } from './cards';

export type BodyPara = string | [head: string, text: string];

let stories: Map<string, BodyPara[]> | null = null;
function storyIndex(): Map<string, BodyPara[]> {
  if (!stories) {
    stories = new Map();
    for (const part of [STORIES_1975, STORIES_1985, STORIES_1995, STORIES_2005, STORIES_2015, STORIES_2025])
      for (const [k, v] of Object.entries(part)) stories.set(k, v);
  }
  return stories;
}

/** Ausführlicher Text zu einem Ereignis der Saison (Startjahr + Titel wie in data/briefings). */
export function storyBody(startYear: number, title: string): BodyPara[] | undefined {
  return storyIndex().get(`${startYear}|${title}`);
}

/** Ausführlicher Text zu einer Karte „Neu im Spiel“: genauer Titel zuerst, sonst das erste passende Muster. */
export function cardBody(title: string, text = ''): BodyPara[] | undefined {
  const exact = CARD_TEXTS[title] ?? CARD_TEXTS[title.replace(/^Vorbei: /, '')];
  if (exact) return exact;
  const hay = `${title} ${text}`;
  return CARD_PATTERNS.find(([re]) => re.test(hay))?.[1];
}

/** Alle Schlüssel (Test: jedes Ereignis hat einen Text, kein Text ist verwaist). */
export function storyKeys(): string[] { return [...storyIndex().keys()]; }
