// =============================================================================
// Wiki-Artikel „Pressekonferenzen“ (game/pressConf/, Wunsch Pascal 12/2026).
// Zahlen kommen direkt aus der Mechanik (Takt, Risiko-Faktoren).
// =============================================================================
import type { WikiArticle } from './wiki';
import { PRESS_PACE } from '../game/pressConf/freq';

const O = PRESS_PACE.occasional, F = PRESS_PACE.frequent;
import { RISK_MULT } from '../game/pressConf/apply';

export const PRESSCONF_WIKI: WikiArticle = {
  id: 'env-pressconf',
  category: 'environment',
  title: 'Pressekonferenzen',
  keywords: ['pressekonferenz', 'presse', 'reporter', 'interview', 'kampfansage', 'schlagzeile', 'medien', 'mediendruck', 'co-trainer schicken', 'risiko', 'alltag', 'fragen', 'editor', 'häufigkeit', 'gelegentlich', 'häufig', 'einstellungen'],
  body: `Vor besonderen Spielen und nach besonderen Ergebnissen stellen dir die Reporter **drei kurze Fragen**. Du wählst je Frage eine von drei Antworten (Klick oder Tasten **1–3**). **Co-Trainer schicken** (oder **Esc**) überspringt die Runde: keine Wirkung, keine Schlagzeile, nur der Mediendruck steigt ein wenig.

## Wann es eine Pressekonferenz gibt
- **Große Anlässe:** Saisonstart, Derby gegen den Hauptrivalen oder einen Verein aus derselben Stadt, Spitzenspiel der ersten beiden, späte Pokal- und Europapokalrunden, Endspiel – und danach Titelgewinn, Pokal-Blamage, Derbysieg oder -niederlage.
- **Kleine Anlässe:** Krise (mehrere Spiele ohne Sieg), Siegesserie, Abstiegsplatz, frühe Pokal- und Europapokalrunden, Kantersieg, Klatsche.
- **Alltag:** Auch vor und nach ganz normalen Ligaspielen fragen die Reporter ab und zu nach – nach der Form, dem Gegner, dem Kader, der Tabelle, dem Wetter oder dir selbst. Diese Runden kommen (Stufe „Gelegentlich“) bei etwa jedem zweiten Ligaspiel infrage, frühestens **${O.normalGap} Tage** nach der letzten und höchstens **${O.normalCap}-mal je Saison**; nach dem Spiel heißt die Runde einfach „Nach dem Spiel“.
- Gegen Wiederholung: kleine Anlässe frühestens **${O.minorGap} Tage** nach der letzten Runde und höchstens **${O.minorCap} je Saison**; große frühestens **${O.majorGap} Tage** danach und höchstens **${O.majorCap} je Saison** (Saisonstart, Endspiel, Titel und Blamage immer). Fragen, die du kürzlich gehört hast, kommen lange nicht wieder, und jede Frage und Antwort gibt es in mehreren Fassungen.
- Die Fragen kommen aus der echten Lage: Torflaute deines Stürmers, Serie des Gegners, Tabellenplatz, verletzter Leistungsträger, Unruhe im Vorstand, dazu Themen der Zeit (Libero, Fernsehgeld, Videobeweis …).
- **Nach dem Spiel passt jede Frage zum Ergebnis:** Nach einem Sieg fragt niemand, was trotz allem Mut macht, und nach einer Niederlage niemand nach dem Jubel in der Kabine. Ein Elfmeterschießen zählt als Sieg oder Niederlage. Auch der Spielverlauf zählt: Nach einem gedrehten Rückstand, einer verspielten Führung, einem späten Tor, einem Joker-Tor oder einer Verletzung im Spiel kommen die passenden Fragen – aber nur, wenn es das im Spiel wirklich gab. Fragen zum Wetter kommen nur bei Regen, Schnee oder Hitze, Fragen zur Tabelle erst nach drei Spieltagen. Die Runde nach dem Spiel gehört zu genau diesem Spiel; wird sie übersprungen, kommt sie nicht später nach.
- Rund **400 Fragen** mit jeweils mehreren Fassungen und vier möglichen Antworten stehen bereit; du siehst je Frage drei davon, immer mindestens eine sichere und eine mutige. Viele Fragen gibt es nur in ihrer Zeit: Libero und Stehplätze in den Siebzigern, Privatfernsehen und Freizügigkeit in den Neunzigern, Datenanalyse und Videobeweis heute.
- Die Medien wandeln sich: bis 1989 Zeitung und Radio, bis 2009 das Fernsehen, danach Livestream und Netz. Das Foto stammt immer aus dem passenden Jahrzehnt.
- **Wie oft** stellst du in den **Einstellungen › Fenster & Shows** unter „Interviews & Pressekonferenzen“ ein. Die Wahl gilt für deinen Spielstand (auf dem Startbildschirm: Vorgabe für neue Spiele):
  - **Aus:** keine Pressekonferenzen.
  - **Gelegentlich** (Standard, auch für ältere Spielstände): der Takt oben.
  - **Häufig:** kleine Anlässe ab **${F.minorGap} Tagen** Abstand (bis ${F.minorCap} je Saison), große ab **${F.majorGap} Tagen** (bis ${F.majorCap}), Alltagsrunden bei etwa **${F.everydayPct} %** der Ligaspiele ab **${F.normalGap} Tagen** (bis ${F.normalCap} je Saison).

## Sicher oder mutig
Der Bildschirm zeigt bewusst keine Zahlen. Der **Ton** jeder Antwort verrät das Risiko:
- **Sicher** (Ruhig, Bescheiden, Ausweichen, Mahnung, Für die Fans): eine kleine Wirkung sofort und ohne Risiko.
- **Mittleres Risiko** (Selbstbewusst, Klartext, Rückendeckung für einen Spieler, Sticheleien gegen den Gegner): sofort nur ein kleiner Teil, der Rest wird nach dem nächsten eigenen Spiel abgerechnet (Faktor ${RISK_MULT[1]}).
- **Hohes Risiko** (Kampfansage, Sieg versprechen): Faktor ${RISK_MULT[2]}.

Abgerechnet wird **gegen die Erwartung**: Ein Sieg als Außenseiter oder eine knappe Niederlage gegen einen klaren Favoriten („Paroli geboten“) zahlt sich aus, eine Niederlage gegen einen Schwächeren kostet viel. Wer einen Sieg verspricht und nicht gewinnt, verliert immer. Hast du einen Spieler stark geredet, zählt, was er selbst zeigt (Tor oder gute Note). Gewinn und Verlust treffen Fans, Mannschaft, Vorstand und den Mediendruck; große Anlässe wirken stärker. Die Abrechnung kommt nach dem Spiel als Meldung der Presse ins Newscenter.

## Eigene Fragen
Im **Datensatz-Editor › Regeln & Welt › Pressekonferenzen** siehst du alle Fragen mit ihren Antworten. Du kannst eingebaute Fragen abschalten, ändern (die Änderung wird als eigene Fassung im Datensatz gespeichert) oder eigene Fragen anlegen. Wann eine Frage gestellt wird, steuern Bedingungen wie Jahre, Wettbewerb, Tabellenplatz, Serien, Ergebnis (**result**: Sieg, Remis, Niederlage – Pflicht für Fragen nach dem Spiel), Spielverlauf oder Wetter; Platzhalter wie {gegner} oder {trainer} werden im Spiel ersetzt.`,
};
