# Übersee-Ligen, Investoren & Kaufkraft (Wunsch Pascal 11/2026)

Code: `game/overseasLeagues.ts`, `game/worldInvestors.ts`, Daten `data/worldInvestors.ts`,
`data/world/continents/overseasClubs.ts`, Ansehen `data/leagueReputation.ts`,
Anzeige `views/stats/LeagueRepPage.tsx` (Statistiken › Ligensystem › Ligaansehen).

## Auswahl der Länder (und warum)

| Land | Warum | Wann wichtig |
|---|---|---|
| Brasilien | Weltpokal-Gegner seit jeher, größter Talentexporteur, Klub-WM-Teilnehmer | sportlich ab 1975, finanziell schwach (Kaufkraft 0,45–0,65) |
| Argentinien | Weltpokal-Gegner, Talentexporteur | sportlich stark bis ~1995, danach Abstand |
| Mexiko | reichste Liga Nord-/Mittelamerikas, Kontinentalpokal | konstant mittel |
| USA | NASL 1975–1984 (Weltstars am Karriereende, New Yorker Verein mit Medienkonzern), Pause 1985–1995, MLS ab 1996, Designated-Player-Regel 2007, Messi-artiger Wechsel 2023 | 1975–1984, wieder ab ~2007 |
| Japan | J.League ab 1993 mit Konzerngeld (Weltstars am Karriereende), Asiens Meister | ab 1993 |
| China | Konzern-/Staatsgeld 2015–2020 (Rekordablösen, auch Spieler im besten Alter), danach Gehaltsdeckel, Auflösung des Meisters 2021 | 2015–2020 |
| Saudi-Arabien | Staatsfonds übernimmt 2023 die vier größten Vereine, Stars aus Europa, Klub-WM 2025 | ab 2023 |

Nicht genommen (Speicher, Rechenzeit): Katar/VAE (kleine Ligen, Geld eher über Vereinskäufe in
Europa – Paris 2011 ist als Investor abgebildet), Südkorea, Australien, Afrika – sie bleiben in der
leichten Kontinent-Simulation (`game/continents.ts`).

## Zeitpunkte (Recherche, abgerufen 11/2026)

- NASL 1968–1984, New Yorker Verein mit Weltstars ab 1975 (en.wikipedia.org „North American Soccer League (1968–84)“).
- MLS ab 1996, Designated Player Rule 2007 (en.wikipedia.org „Designated Player Rule“; mlssoccer.com „What worked and didn't: inaugural MLS designated player class“).
- J.League ab 1993 (en.wikipedia.org „J.League“).
- Chinas Liga: Ausgaben-Höhepunkt Winter 2016/17, Transfersteuer 2017, Gehaltsdeckel und Auflösung des Meisters 2021 (espn.com „How the Chinese Super League bubble burst“; axios.com 30.03.2021 „Burst bubble: Chinese Super League in financial turmoil“).
- Saudi-Arabien: Staatsfonds übernimmt am 05.06.2023 75 % von vier Vereinen (aljazeera.com 08.06.2023 „Why has Saudi sovereign fund taken over kingdom’s football clubs?“; thenationalnews.com 05.06.2023; espn.com „Saudi Pro League transfer spending summer PIF gamble“).
- Europa: Premier League 1992; Londoner Verein 2003–2022 (Milliardär), Manchester 2008 (Golf-Investoren), Paris 2011 (Staatsfonds), Newcastle Okt. 2021 (Staatsfonds), Mailand 1986–2017 (Medienunternehmer).

## Wie es im Spiel läuft

- **Übersee-Liga = schlankes Land der Hintergrund-Welt** (`WorldCountry.ovs`): nur 1. Liga, Vereine =
  Kontinentalvereine `w_ct_…` (gleiche IDs wie Kontinentalpokal/Weltpokal/Klub-WM), Spieltage, Pokal,
  Bestenlisten, Weltspieler-Kader, Transfers – wie jedes Auslandsland. Keine 2. Liga, kein Auf-/Abstieg,
  kein Europapokal, nicht in Fünfjahreswertung/Tiefe der Auslandsligen/Reihung des Ligarufs.
- **Stärke** folgt den Stützwerten der Kontinentaldaten (1975/1990/2005/2025 + Zusatzpunkte) plus
  Investor-Zuschlag (bis ≈ +3,5 je Kaufkraftpunkt über 1); **Ansehen** = Zielkurve + Ligaprogramm.
- **Meister** der Übersee-Ligen kommen jetzt aus der gespielten Tabelle (statt Ziehung) in den
  Kontinentalpokal (`overseasNational` in `game/continents.ts`).
- **Ruhende Liga** (USA 1985–1995): Land inaktiv, Profis bis 33 wechseln zu Vereinen der Welt ihrer Stärke.
- **Transfers:** Übersee-Vereine kaufen im freien Weltmarkt nur im eigenen Land; Stars aus aller Welt
  kommen über `overseasMarket` (Alter je Liga: NASL/Japan/MLS/Saudi eher am Karriereende, China auch im
  besten Alter; Anzahl nach Kaufkraft der Liga über 0,6). Verkaufen dürfen sie überallhin (Talente nach Europa).
- **Kaufkraft** `clubPower` = Liga × (0,35 + Größe) × Investor: reiche Vereine werden als Ziel bevorzugt
  (Gewicht Kaufkraft^1,3), arme verkaufen eher, Platz für gleich starke Spieler je Verein = 2 + 3 × Kaufkraft
  (darüber Gewicht × 0,08). Topvereine im Ausland kaufen Leistungsträger deiner Liga nach Kaufkraft gewichtet,
  Übersee-Käufer auch bis 34 Jahre. KI-Angebote für deine Spieler kommen auch aus reichen Übersee-Ligen.
- **Investoren:** Historisch/Streng → historischer Verein; Frei → attraktivster Verein der Welt zum Zeitpunkt
  (Ansehen² × Kaufkraft × Größe, die zwei Größten eines Landes seltener, Zufall), Ligaprogramme bleiben mit
  70–90 % im Land. Wirkung: Weltverein Größe/Stärke steigen, KI-Verein deiner Liga Geld (0,6 × Medianumsatz je
  Kaufkraftpunkt) + Ruf, nie dein eigener Verein.

## Spielstände

Neue Spiele legen die Übersee-Ligen beim Start an. **Ältere Spielstände bekommen sie beim nächsten
Saisonwechsel** (keine halben Ligen mitten in einer Saison, kein Eingriff in laufende Spieltage);
Investoren, deren Einstieg vor diesem Saisonwechsel lag und die noch aktiv sind, werden dann wie in
echt gesetzt. Alle neuen Felder sind optional (`WorldCountry.ovs`, `game.worldInvest`).

## Speicher

Neues Spiel 1975: Weltpool 24 970 statt 23 386 Spieler (+1 584 bei 78 Übersee-Vereinen, +6,8 %).

## Messung

Siehe Abschnitt unten (Messtreiber außerhalb des Repos, 45 Saisons ab 1975 Historisch und Frei,
20 Saisons ab 2010; vorher = origin/main).
