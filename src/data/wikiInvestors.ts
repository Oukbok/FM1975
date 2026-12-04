// =============================================================================
// Wiki-Artikel „Übersee-Ligen, Investoren & Kaufkraft“ (Wunsch Pascal 11/2026).
// Ablauf: game/overseasLeagues.ts, game/worldInvestors.ts; Daten: data/worldInvestors.ts.
// =============================================================================
import type { WikiArticle } from './wiki';

export const INVESTORS_WIKI: WikiArticle = {
  id: 'world-investors',
  category: 'leagues',
  title: 'Übersee-Ligen, Investoren & Kaufkraft',
  keywords: ['investor', 'investoren', 'staatsfonds', 'milliardär', 'kaufkraft', 'übersee', 'brasilien', 'argentinien', 'mexiko', 'usa', 'japan', 'china', 'saudi-arabien', 'erste liga', 'alle länder', 'uruguay', 'kolumbien', 'chile', 'ägypten', 'marokko', 'nigeria', 'ghana', 'südkorea', 'iran', 'australien', 'ligaansehen', 'ansehen', 'stars', 'starspieler', 'gehalt'],
  body: `## Große Ligen außerhalb Europas
Neben Europa laufen sieben große Ligen mit echten Kadern, Spieltagen, Pokal und Statistik: **Brasilien, Argentinien, Mexiko, USA, Japan, China und Saudi-Arabien**. Ihre Meister spielen im Kontinentalpokal und damit um den Transatlantik-Pokal bzw. das Klub-Weltturnier. Spielen kannst du dort nicht, aber du siehst sie unter Wettbewerbe › Liga (Länderwahl) und im Länderprofil (Klick auf die Flagge, Reiter Ligensystem).

## Erste Ligen aller übrigen Länder
Auch die übrigen Länder der Welt spielen ihre **1. Liga** im Hintergrund mit – Spieltag für Spieltag, mit Pokal, Statistik und echten Kadern. Bisher dabei: Uruguay, Kolumbien, Chile, Paraguay, Ecuador, Peru, Costa Rica, Ägypten, Marokko, Tunesien, Algerien, Nigeria, Ghana, Kamerun, Südafrika, DR Kongo, Elfenbeinküste, Südkorea (ab 1983), Iran, Katar, VAE, Australien (ab 1977) und Neuseeland – dazu fast alle übrigen Länder der Welt (Europa von Slowenien bis Gibraltar, Mittel- und Südamerika samt Karibik, ganz Afrika, Asien und Ozeanien), jeweils ab dem Jahr, in dem es dort eine landesweite Liga gab. Ihre Spieler tragen die Nationalität des Landes und spielen für dessen Nationalmannschaft. Vereinfacht:
- **Nur die 1. Liga.** Wer absteigt, verschwindet in den Unterbau des Landes, die besten Vereine von dort steigen auf (1 Absteiger bis 10 Vereine, 2 bis 16, sonst 3). Südkorea und Australien kennen wie die USA keinen Abstieg.
- **Ligagröße wie in echt:** Die Zahl der Vereine ändert sich mit den Reformen des Landes (z. B. Kolumbien 14 → 20, Ägypten 16 → 20 → 18). Ruht eine Liga (Iran 1979–1988), wechseln ihre Profis ins Ausland.
- **Vereine:** Die bekannten Spitzenvereine sind dieselben wie im Kontinentalpokal; die übrigen tragen den Namen ihrer Stadt und ihre Farbe. Jeder Verein hat gute und schlechte Jahrzehnte, deshalb wechseln die Meister.
- **Kalenderjahr:** Viele Länder spielen von Februar bis November (Brasilien, USA, China, Südkorea, große Teile Südamerikas und Afrikas, Japan ab 1993). Ihre Saison läuft über den europäischen Sommer weiter, gewechselt wird zwischen Anfang Dezember und Anfang Januar. Apertura und Clausura zählen vereinfacht als eine Saison mit einer Tabelle.
- **Zerfall von Staaten:** Als Sowjetunion und Jugoslawien zerfallen, ziehen die Spieler eines Vereins zum Verein derselben Stadt im neuen Land – aus Minsk wird ein Verein der Liga von Belarus, aus Ljubljana einer der slowenischen Liga. Hat das neue Land noch keine Liga (Bosnien bis 1995), wechseln sie zu anderen Vereinen der Nachfolgestaaten.
- **Europapokal:** Die neuen Länder Europas (Slowenien, Baltikum, Belarus, Kaukasus, Kasachstan, Färöer, San Marino, Andorra, Gibraltar …) zählen ab ihrer Aufnahme in den Europaverband zur Fünfjahreswertung und bekommen Startplätze. Ihre Vereine beginnen in der Qualifikation, die nicht ausgespielt wird: Ins Hauptfeld kommt nur, wer sie übersteht, und das gelingt starken Vereinen öfter. Die Ligen der anderen Kontinente zählen nicht zur Fünfjahreswertung.

Sie werden zu ihrer Zeit wichtig:
- **Südamerika** ist sportlich von Anfang an stark (Transatlantik-Pokal), zahlt aber wenig – die Besten wechseln mit der Zeit nach Europa.
- **USA:** die nordamerikanische Profiliga lockt 1975–1984 Weltstars am Karriereende, danach ruht der Profibetrieb; ab 1996 neue Liga, ab 2007 mit Sonderplätzen für Stars wieder attraktiv.
- **Japan:** ab 1993 Profiliga mit Konzerngeld, in den 90ern kommen bekannte Spieler.
- **China:** 2015–2020 pumpen Konzerne Milliarden in die Liga, danach bricht das Geld weg.
- **Saudi-Arabien:** ab 2023 übernimmt ein Staatsfonds die vier größten Vereine.

## Kaufkraft
Jede Liga hat eine **Kaufkraft** (Ablösen und Gehälter im Weltvergleich) – England ab 1992 immer mehr, Italien in den 80ern und 90ern, die Niederlande und Belgien nach 1995 weniger. Die Kaufkraft eines Vereins = Liga × Größe × Investor. Bei den Wechseln der Welt ziehen reiche Vereine die Stars an, arme verkaufen eher. Jeder Verein hat nur so viel Platz für Spitzenkräfte, wie sein Geld trägt – Topvereine sammeln nicht beliebig viele Stars.

## Investoren
Fast jeder große Verein hat heute einen Eigentümer von außen: In der englischen Liga hatten 2023/24 drei von vier Vereinen einen ausländischen Anteilseigner, viele davon US-Sportgruppen, Finanzinvestoren oder Gruppen mit mehreren Vereinen. Das Spiel kennt deshalb **rund 80 Übernahmen** unterschiedlicher Größe:
- **Kaum frisches Geld** (fremdfinanzierte Käufe, die der Verein selbst abbezahlt; viele US-Gruppen): die Kaufkraft steigt kaum oder sinkt sogar leicht.
- **Etwas frisches Geld** (Finanzinvestoren, Mehrvereins-Gruppen): +5 bis +25 %.
- **Viel frisches Geld** (Mäzene, Unternehmer, Tycoons): +30 bis +80 %.
- **Sehr viel** (Staatsfonds, Rohstoff-Milliardäre): bis zum Zweieinhalbfachen – nur wenige.

In Deutschland gibt es wegen der 50+1-Regel nur die echten Ausnahmen (Werksvereine, langjährige Förderer, Getränkekonzern); in Spanien bleiben die großen Mitgliedervereine ohne Investor. Ab 2026 kommen jedes Jahr neue Übernahmen dazu – die meisten in England, dann Italien und Frankreich – und alte Eigentümer steigen nach einigen Jahren wieder aus.

Die großen Geldschübe:

| Jahr | Was passiert |
|---|---|
| 1975 | Ein Medienkonzern finanziert Weltstars in New York (bis 1984) |
| 1986 | Ein Medienunternehmer übernimmt einen Mailänder Verein |
| 1993 | Japans Profiliga startet mit Konzerngeld |
| 2003 | Ein Rohstoff-Milliardär kauft einen Londoner Verein |
| 2008 | Investoren vom Golf übernehmen einen Verein aus Manchester |
| 2011 | Ein Staatsfonds übernimmt den Hauptstadtverein in Paris |
| 2015 | Chinas Konzerne investieren in die eigene Liga (bis 2020) |
| 2021 | Ein Staatsfonds übernimmt einen Verein aus dem Nordosten Englands |
| 2023 | Ein Staatsfonds übernimmt die vier größten Vereine Saudi-Arabiens |

Je nach **Realismus** beim Spielstart:
- **Historisch:** Jede Übernahme kommt wie in echt zu ihrem Verein; die neuen ab 2026 in den Ligen, in denen es heute die meisten gibt.
- **Standard:** überwiegend wie in echt – jede vierte Übernahme trifft einen anderen Verein derselben Liga, jede fünfte neue Übernahme eine Liga, die gerade gefragt ist.
- **Frei:** Jeder Investor sucht sich zur selben Zeit den Verein, der dann am attraktivsten ist (Ansehen und Kaufkraft der Liga, Größe des Vereins) – das kann ein anderes Land sein oder ein KI-Verein deiner Liga, nie dein eigener. Neue Übernahmen gehen in die Ligen, die für Investoren gerade interessant sind; welche das sind, wechselt alle paar Jahre.

Staatliche Ligaprogramme bleiben meist im eigenen Land. Investoren, die vor deinem Startjahr kamen, sind wie in echt schon da.

Ein Investor macht den Verein über zwei, drei Jahre stärker – je mehr frisches Geld, desto mehr; KI-Vereine deiner Liga bekommen Geld vor ihrem Haushalt.

## Wo du es siehst
Wettbewerbe › Liga › **Ligaansehen**: alle Ligen nach Ansehen mit Vorsaison, Trend über fünf Jahre und Kaufkraft, daneben die aktiven Investoren. Neue Investoren meldet die Fußball-Chronik in den Nachrichten.`,
};

/** Wiki-Artikel „Fehler der KI-Vereine“ (Wunsch Pascal 11/2026; game/aiJudgement.ts). */
export const AI_JUDGEMENT_WIKI: WikiArticle = {
  id: 'ai-judgement',
  category: 'ai',
  title: 'Gut und schlecht geführte KI-Vereine',
  keywords: ['ki', 'fehler', 'fehleinkauf', 'fehlentscheidung', 'management', 'sportdirektor', 'trainerteam', 'aufstellung', 'transfers', 'verträge', 'vorstand'],
  body: `## Auch die Konkurrenz macht Fehler
KI-Vereine entscheiden nicht perfekt. Wie oft sie danebenliegen, hängt an ihren Leuten: **Sportdirektor und Sportlicher Leiter** (Kaderplanung, Transfers, Verträge), **Cheftrainer mit Co-Trainer und Analysten** (Aufstellung) und **Kaufmännischer Leiter und Verwaltung** (Vorstand, Finanzen). Jeder KI-Verein stellt Mitarbeiter ein, die zu seinem Anspruch passen – große Vereine bessere, kleine schlechtere. Gemessen wird gegen den Schnitt der Liga: Es zählt, wer **besser geführt** ist als die Konkurrenz.

### Was schiefgehen kann
- **Aufstellung:** Ein schwaches Trainerteam schätzt die Form seiner Spieler falsch ein und stellt öfter den Zweitbesten auf (bis 8 % Fehleinschätzung, je Woche fest).
- **Transfers:** Die Stärke von Kandidaten wird verschätzt (bis ±5), Ablösen werden überzahlt, Zugänge aus dem Ausland sind öfter schwächer als gedacht.
- **Verträge:** Verlängerungen von Leistungsträgern werden verschlafen (dann gehen sie womöglich ablösefrei), Gehälter fallen zu hoch aus.
- **Trainerwahl:** Ein schwach geführter Vorstand greift bei der Suche nach einem neuen Trainer öfter daneben.

Gut geführte Vereine schneiden deshalb im Schnitt etwas besser ab, als ihr Kader erwarten lässt – schlecht geführte etwas schlechter. Die Ligen bleiben dabei stabil: Fehler kosten ein paar Punkte, keinen Abstieg aus heiterem Himmel. Dein eigener Verein ist nie betroffen – deine Fehler machst du selbst.`,
};
