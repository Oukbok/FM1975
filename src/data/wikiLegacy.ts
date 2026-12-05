// =============================================================================
// Wiki-Artikel zu den Systemen über Jahrzehnte (Wunsch Pascal 12/2026):
// Spielerfamilien (game/families.ts). Zahlen direkt aus dem Code.
// =============================================================================
import type { WikiArticle } from './wiki';
import { LEGEND_APPS, LEGEND_APPS_STAR } from './legacyRules';

export const FAMILIES_WIKI: WikiArticle = {
  id: 'player-families',
  category: 'youth',
  title: 'Spielerfamilien: Söhne von Vereinslegenden',
  keywords: ['familie', 'sohn', 'vater', 'legende', 'vereinslegende', 'jugend', 'name', 'erbe', 'generation'],
  body: `Wer lange für deinen Verein gespielt hat, kann Jahre nach dem Karriereende wieder auftauchen – als Vater eines Jugendspielers.

## Wer ist eine Vereinslegende?
- Beim Karriereende mindestens **${LEGEND_APPS} Pflichtspiele** für deinen Verein, oder **${LEGEND_APPS_STAR}** Pflichtspiele bei einer Spitzenstärke von mindestens 80.
- Gezählt werden alle Spielzeiten bei deinem Verein, auch wenn er zuletzt woanders gespielt hat.

## Kommt ein Sohn?
- Beim Abschied steht fest, ob es einen fußballverrückten Sohn gibt: etwa **4 von 10** Legenden haben einen, mit 300 Spielen oder Weltklasse etwas mehr. Die Abschiedsnachricht verrät es.
- Der Sohn kommt zum **1. Juli** mit **7 Jahren** in deine Jugend (spätestens mit 15), meist Jahre nach dem Abschied des Vaters.
- Er trägt den Nachnamen und spielt meist die Position des Vaters (sonst eine benachbarte), hat ähnliche Größe, denselben Fuß und einen ähnlichen Charakter. Heimatliebe und Treue zum Verein sind oft noch etwas stärker.
- Das Talent erbt er nur ein wenig: Die Spitzenstärke des Vaters schiebt das Potenzial leicht nach oben, ein Versprechen ist das nicht.
- Mit **15** schickt dir der Jugendleiter eine Einschätzung. Im Profil zeigt ein Haus-Zeichen hinter dem Namen, wessen Sohn er ist.`,
};
