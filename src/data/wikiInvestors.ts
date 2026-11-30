// =============================================================================
// Wiki-Artikel „Übersee-Ligen, Investoren & Kaufkraft“ (Wunsch Pascal 11/2026).
// Ablauf: game/overseasLeagues.ts, game/worldInvestors.ts; Daten: data/worldInvestors.ts.
// =============================================================================
import type { WikiArticle } from './wiki';

export const INVESTORS_WIKI: WikiArticle = {
  id: 'world-investors',
  category: 'leagues',
  title: 'Übersee-Ligen, Investoren & Kaufkraft',
  keywords: ['investor', 'investoren', 'staatsfonds', 'milliardär', 'kaufkraft', 'übersee', 'brasilien', 'argentinien', 'mexiko', 'usa', 'japan', 'china', 'saudi-arabien', 'ligaansehen', 'ansehen', 'stars', 'starspieler', 'gehalt'],
  body: `## Große Ligen außerhalb Europas
Neben Europa laufen sieben große Ligen mit echten Kadern, Spieltagen, Pokal und Statistik: **Brasilien, Argentinien, Mexiko, USA, Japan, China und Saudi-Arabien**. Ihre Meister spielen im Kontinentalpokal und damit um den Transatlantik-Pokal bzw. das Klub-Weltturnier. Spielen kannst du dort nicht, aber du siehst sie unter Statistiken › Liga (Länderwahl) und Statistiken › Ligensystem.

Sie werden zu ihrer Zeit wichtig:
- **Südamerika** ist sportlich von Anfang an stark (Transatlantik-Pokal), zahlt aber wenig – die Besten wechseln mit der Zeit nach Europa.
- **USA:** die nordamerikanische Profiliga lockt 1975–1984 Weltstars am Karriereende, danach ruht der Profibetrieb; ab 1996 neue Liga, ab 2007 mit Sonderplätzen für Stars wieder attraktiv.
- **Japan:** ab 1993 Profiliga mit Konzerngeld, in den 90ern kommen bekannte Spieler.
- **China:** 2015–2020 pumpen Konzerne Milliarden in die Liga, danach bricht das Geld weg.
- **Saudi-Arabien:** ab 2023 übernimmt ein Staatsfonds die vier größten Vereine.

## Kaufkraft
Jede Liga hat eine **Kaufkraft** (Ablösen und Gehälter im Weltvergleich) – England ab 1992 immer mehr, Italien in den 80ern und 90ern, die Niederlande und Belgien nach 1995 weniger. Die Kaufkraft eines Vereins = Liga × Größe × Investor. Bei den Wechseln der Welt ziehen reiche Vereine die Stars an, arme verkaufen eher. Jeder Verein hat nur so viel Platz für Spitzenkräfte, wie sein Geld trägt – Topvereine sammeln nicht beliebig viele Stars.

## Investoren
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

Mit **Historische Entwicklung der Vereine** auf Historisch oder Streng kommen die Investoren wie in echt zu ihrem Verein. Auf **Frei** kommen sie zur selben Zeit, suchen sich aber den Verein, der dann am attraktivsten ist (Ansehen und Kaufkraft der Liga, Größe des Vereins) – das kann ein anderes Land sein oder ein KI-Verein deiner Liga, nie dein eigener. Staatliche Ligaprogramme bleiben meist im eigenen Land. Investoren, die vor deinem Startjahr kamen, sind wie in echt schon da.

Ein Investor macht den Verein über zwei, drei Jahre stärker; KI-Vereine deiner Liga bekommen Geld vor ihrem Haushalt.

## Wo du es siehst
Statistiken › Ligensystem › **Ligaansehen**: alle Ligen nach Ansehen mit Vorsaison, Trend über fünf Jahre und Kaufkraft, daneben die aktiven Investoren. Neue Investoren meldet die Fußball-Chronik in den Nachrichten.`,
};
