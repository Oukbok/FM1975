// =============================================================================
// Wiki-Artikel „Aufgaben an Mitarbeiter übertragen“ (game/delegation.ts,
// game/delegationWork.ts, Trainerteam › Aufgaben).
// =============================================================================
import type { WikiArticle } from './wiki';

export const DELEGATION_WIKI: WikiArticle = {
  id: 'staff-delegation',
  category: 'staff',
  title: 'Aufgaben an Mitarbeiter übertragen',
  keywords: ['aufgaben', 'übertragen', 'delegieren', 'zuständigkeit', 'co-trainer', 'sportdirektor', 'schatzmeister', 'jugendleiter', 'freundschaftsspiel', 'testspiel', 'vertragsverlängerung', 'folgevertrag', 'pressekonferenz', 'pressetermin'],
  body: `## Routine abgeben
Du bist Trainer und Sportlicher Leiter in einer Person. Unter **Training › Trainerteam** (oder **Verein › Mitarbeiter**) findest du links den Umschalter **Aufgaben**. Dort stellst du je Aufgabe ein, ob du sie **selbst** erledigst oder an deinen Stab **überträgst**. Wer sie übernimmt, steht daneben, mit seiner **Eignung** für genau diese Aufgabe. Ohne passende Person im Stab bleibt die Aufgabe bei dir.

Nach jeder Runde schickt dir die Person einen **Bericht** ins Newscenter. Du kannst jederzeit selbst eingreifen: Testspiele im Kalender absagen, Verträge am Verhandlungstisch selbst aushandeln.

| Aufgabe | Wer | Wann | Was er tut |
| --- | --- | --- | --- |
| **Freundschaftsspiele** | Co-Trainer | montags, in den fünf Wochen vor dem ersten Spiel nach einer Pause von mindestens 20 Tagen (Sommer, Winter) | plant bis zu drei Testspiele, erst gegen leichtere Gegner, zum Schluss gegen einen starken |
| **Vertragsverlängerungen** | Sportdirektor, davor Sportlicher Leiter, Vertragsmanager oder 1975 der Schatzmeister | 2. Januar, 1. März, 1. April | verlängert auslaufende Verträge der Spieler, die er halten würde |
| **Folgeverträge der A-Jugend** | Nachwuchskoordinator oder Jugendtrainer | 1. Oktober, 1. Februar, 15. April, dazu bei jedem Angebot eines anderen Vereins | bietet den Besten des letzten Jahrgangs einen Profivertrag an, die übrigen lässt er ziehen |
| **Unwichtige Pressetermine** | Co-Trainer | bei jeder kleinen Pressekonferenz | geht für dich hin; Saisonstart, Derby, Spitzenspiel und Endspiel bleiben bei dir |

### Wie gut es läuft
- **Verträge:** Er verhandelt am Verhandlungstisch wie du, aber **ohne Zusagen** und im Rahmen des Gehaltsbudgets. Halten will er die Stammkräfte (bis 33 Jahre), den erweiterten Kader (bis 30) und junge Spieler mit großem Potenzial. Ein guter Verhandler (Wirtschaft, Spielerkenntnis) steigt niedriger ein und zahlt weniger drauf; wird die Forderung zu hoch, hört er auf und überlässt dir den Spieler. Auf die Erinnerung „Verträge laufen im Sommer aus“ verzichtet er, sein Bericht sagt dir, was offen ist.
- **A-Jugend:** Ein Talent bekommt einen Vertrag, wenn es großes Potenzial hat oder schon fast mit dem Profikader mithalten kann. Angebote anderer Vereine beantwortet er sofort, sie bremsen dich also nicht mehr.
- **Testspiele:** Er wählt aus denselben Angeboten wie du im Kalender und nimmt den Deal mit dem besten Erlös. Ein schwacher Co-Trainer (Organisation, Taktik) greift bei den Gegnern öfter daneben.
- **Presse:** Wie gut er dich vertritt, hängt von seiner Öffentlichkeitsarbeit ab. Ist er gut, merkt die Presse kaum etwas; ist er schwach, steigt der Mediendruck etwas.
`,
};
