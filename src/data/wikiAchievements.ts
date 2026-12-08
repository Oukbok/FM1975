// =============================================================================
// Wiki-Artikel „Erfolge & Steam-Workshop“ – Liste direkt aus
// game/achievements/list.ts (keine zweite Wahrheit).
// =============================================================================
import type { WikiArticle } from './wiki';
import { ACH_GROUPS, ACHIEVEMENTS } from '../game/achievements/list';

const groups = ACH_GROUPS.map((g) => `### ${g.label}\n` + ACHIEVEMENTS.filter((a) => a.group === g.key)
  .map((a) => `- **${a.name}**${a.hidden ? ' (verdeckt)' : ''} – ${a.hidden ? 'wird erst nach dem Freischalten beschrieben.' : a.desc}`).join('\n')).join('\n\n');

export const ACHIEVEMENTS_WIKI: WikiArticle = {
  id: 'core-achievements',
  category: 'core',
  title: 'Erfolge & Steam-Workshop',
  keywords: ['erfolge', 'erfolg', 'achievement', 'steam', 'workshop', 'abonnieren', 'veröffentlichen', 'datensatz teilen', 'freischalten'],
  body: `## Erfolge
Für besondere Leistungen schaltest du **Erfolge** frei. Die Liste öffnest du im Hauptmenü mit **Erfolge** oder im Spiel über das Zahnrad › **Erfolge**. Wird ein Erfolg freigeschaltet, erscheint unten rechts ein Hinweis; ein Klick darauf öffnet die Liste.
- Erfolge gehören dir, nicht einem Spielstand: Einmal freigeschaltet bleiben sie, auch wenn du ein neues Spiel beginnst.
- Es zählt nur, was in **deiner Amtszeit** geschah. Titel, die dein Verein vor dir gewonnen hat, zählen nicht.
- Erfolge mit Ziel (z. B. Saisons im Amt) zeigen im laufenden Spiel einen Fortschrittsbalken.
- In der **Steam-Fassung** werden Erfolge zugleich bei Steam freigeschaltet. Was du vorher (ohne Steam) erreicht hast, trägt das Spiel beim nächsten Start mit Steam nach.

${groups}

## Steam-Workshop (Datensätze teilen)
In der Steam-Fassung kannst du eigene **Datensätze** im Workshop teilen: Editor › **Datensätze** › **Im Workshop veröffentlichen …**. Du gibst Titel, Beschreibung und Sichtbarkeit an (öffentlich, nur Freunde, nicht gelistet, privat); hochgeladen wird dieselbe Datei wie beim Exportieren, mit allen Bildern. Ein zweites Veröffentlichen **aktualisiert** denselben Eintrag.

Datensätze anderer abonnierst du im Steam-Workshop. Beim Start holt das Spiel abonnierte Datensätze in deine **Bibliothek** (neue und geänderte); im Editor geht das auch mit **Abonnierte holen**. Hat ein abonnierter Datensatz dieselbe ID wie einer deiner eigenen, bekommt er eine eigene ID – nichts wird überschrieben.`,
};
