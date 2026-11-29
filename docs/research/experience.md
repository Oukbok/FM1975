# Erfahrung: Wer kommt wann auf 90+? (Wunsch Pascal, Nov. 2026)

Frage: Kommen erfahrene Spieler zu früh, zu spät oder gar nicht auf 90+ Erfahrung? Dazu
neu: Einsätze in verschiedenen Wettbewerben sollen einen Zusatz geben.

Messung: `EXP=1 node scripts/sim.mjs 40` (Auswertung `tests/simExperience.ts`). Verfolgt
werden alle Profis mit vollem Datensatz, deren Laufbahn mit ≤ 21 Jahren im Spiel beginnt
(sonst fehlt die Vorgeschichte). Typ je Laufbahn mit dem Stand bei 33 Jahren:
Stamm = Ø ≥ 26 Pflichtspiele je Saison ab 21, Ergänzung 14–25, Reservist < 14,
National = ≥ 20 Länderspiele, Europa = ≥ 15 Europapokalspiele, Turnier = mind. eine WM/EM
(Typen überschneiden sich). Verteilung je Alter erst ab Saison 10 (sonst verwässern die
erzeugten Startkader).

## Ziel (Begründung)

- **Stammspieler mit vielen Spielen: 90+ etwa ab 30–33.** Im echten Fußball gilt ein Spieler
  mit 300–400 Pflichtspielen als „sehr erfahren“ – das ist ein Stammspieler, der mit 19–20
  anfängt, Anfang 30.
- **Routiniers mit Länderspielen/Europapokal/Turnieren früher (≈ 28–30):** dieselbe Zahl
  Spiele, aber mehr Druckspiele und mehr verschiedene Situationen (Auswärtsfahrten im Europapokal,
  WM/EM-Turniere).
- **Reservisten selten, Jugendliche nie hoch:** Erfahrung ist Spielpraxis, nicht Alter.

## Befund vorher (Stand origin/main, SEED 1975, CLUB mgl)

| Typ | n | 90+ erreicht | Alter 90+ (25/50/75 %) | Erf. mit 30 | mit 33 |
|---|---|---|---|---|---|
| Stamm | 93 | 19 % | 30 / 32 / 33 | 75 | 81 |
| Ergänzung | 40 | 0 % | – | 50 | 57 |
| Reservist | 202 | 0 % | – | 14 | 15 |
| National | 41 | 39 % | 30 / 31 / 32 | 80 | 87 |
| Europa | 98 | 18 % | 30 / 32 / 33 | 74 | 79 |
| Turnier | 60 | 28 % | 30 / 31 / 32 | 79 | 85 |

Alle Profis (Querschnitt): Anteil ≥ 90 mit 28 / 30 / 33 / 35 Jahren = 0 % / 1 % / 5 % / 5 %.
Weltspieler (`game/worldPool.ts`, Erfahrung entsteht beim Bau aus Alter × Stärke): in keiner
Gruppe auch nur einer mit ≥ 90 (Stärke 83+ mit 33: 86).

→ **Zu spät bzw. gar nicht.** Gründe:
1. Der Zuwachs sättigt zu stark (`1 − Erfahrung/110`): ein Stammspieler mit 75 bekam nur noch
   ≈ 2,8 Punkte je Saison.
2. **Europapokalspiele im Hintergrund zählten gar nicht:** alle Europapokalspiele ohne den
   eigenen Verein laufen über `engine/euroLight.ts` (Statistik, aber keine Erfahrung) – der
   Europapokal-Zuschlag 1,6 galt praktisch nur für den eigenen Verein.
3. Relegation, Supercup, Weltpokal/Klub-WM liefen als „Pokal“ (Faktor 1,15).
4. Ab 32 nur 0,7-fach – wer mit 31 bei 85 stand, kam kaum noch weiter.
5. `initialExperience` (Startkader, Weltspieler, Zukäufe) gab auch Weltklassespielern mit
   30 nur ≈ 78.

## Änderung (`engine/experience.ts`)

- Pflichtspiel: `0,225 × Spielanteil × Bedeutung × Alter × Luft × Vielfalt`,
  Luft `1 − Erfahrung/116` (vorher 0,24 und /110), ab 32 Jahren 0,85-fach (vorher 0,7).
- **Bedeutung** je Wettbewerb: Liga 1, Pokal 1,15, Supercup 1,2, Europapokal 1,6,
  Relegation 1,8, Weltpokal/Klub-WM 1,8 (neu: `xp` in `MatchEngineOptions`/`FinishOptions`/
  `OwnMatchInfo`, gesetzt in relegationHome/superCupGame/intercontinentalPlay/ownMatch).
  Länderspiele 0,5 (Startelf) bzw. 0,22, WM/EM 1,6-fach wie bisher.
- **Europapokal im Hintergrund** gibt jetzt Erfahrung (Startelf 90 Minuten, Einwechsler 25,
  `lightMatch`; Zufallsfolge unverändert).
- **Vielfalt (neu):** Bit je Wettbewerb in `development.expComps` (Liga, Pokal, Europapokal,
  Länderspiel, Turnier, Relegation, Supercup, Weltpokal). Erster Einsatz = einmaliger Schub
  (Pokal 0,5, Supercup 1, Relegation 1,5, Europapokal 2, Länderspiel 2, Weltpokal 2, WM/EM 3
  – gedämpft wie Titel), danach jedes Spiel × (1 + 0,08 × Wettbewerbe über zwei hinaus):
  wer Liga/Pokal/Europapokal/Länderspiel/Turnier kennt, lernt aus jedem Spiel 24 % mehr.
  Fehlt das Feld (alter Spielstand, erzeugter Spieler), wird es ohne Schub aus der Laufbahn
  abgeleitet. Erfahrung sinkt weiterhin nie.
- `initialExperience`: Laufbahntempo `2 + 3q + 7q³` statt `2 + 5q` (q = Stärke 45→85 auf
  0→1): Mittelmaß unverändert, Spitzenspieler deutlich erfahrener (Stärke 85 mit 30 ≈ 90).

## Befund nachher (zwei Läufe: SEED 1975 / CLUB mgl · SEED 7 / CLUB fra)

| Typ | n | 90+ erreicht | Alter 90+ (25/50/75 %) | Erf. mit 30 | mit 33 |
|---|---|---|---|---|---|
| Stamm | 59 · 64 | 56 % · 61 % | 28/30/31 · 28/29/31 | 85 · 87 | 92 · 93 |
| Ergänzung | 21 · 14 | 24 % · 7 % | 31/31/32 · 30/30/30 | 63 · 58 | 74 · 64 |
| Reservist | 194 · 182 | 0 % · 0 % | – | 14 · 14 | 15 · 14 |
| National | 27 · 40 | 96 % · 78 % | 28/29/31 · 27/28/30 | 94 · 95 | 99 · 99 |
| Europa | 66 · 66 | 55 % · 58 % | 28/30/31 · 28/29/31 | 85 · 86 | 92 · 93 |
| Turnier | 36 · 50 | 83 % · 80 % | 28/30/31 · 28/29/31 | 91 · 92 | 98 · 99 |

Querschnitt aller Profis, Anteil ≥ 90 (vorher → nachher, Lauf 1):

| Alter | 20 | 25 | 28 | 30 | 33 | 35 |
|---|---|---|---|---|---|---|
| vorher | 0 % | 0 % | 0 % | 1 % | 5 % | 5 % |
| nachher | 0 % | 0 % | 3 % | 7 % | 15 % | 13 % |
| Median vorher | 13 | 39 | 50 | 56 | 62 | 52 |
| Median nachher | 14 | 41 | 53 | 59 | 68 | 55 |

- Jugendliche (≤ 20): Ø 14, 90-%-Wert 26, höchstens 53–55 (vorher 45) – nie hoch.
- Eigene Laufbahnen nach Stärke: Stärke 83+ mit 28 Median 84–88 (34–39 % ≥ 90), mit 30
  98–99; Stärke 75–82 mit 30 Median 73–74, mit 33 97; Stärke < 65 bleibt bei ≈ 14 (Reservisten).
- Weltspieler: Stärke 75–82 mit 30/33/35 Median 79–82 / 85–86 / 92–94, Stärke 83+ mit 30
  ≈ 90+ (vorher nie ≥ 90). Schwache Weltspieler unverändert.
- Ein Stammspieler mit 33 liegt im Median bei 92–93, Nationalspieler/Turnierspieler ein bis
  zwei Jahre früher bei 90 und mit 33 bei 98–99 (Obergrenze 99).

Bewertung: Ziel erreicht. Stammspieler im Median mit 29–30 (Viertel mit 28, Dreiviertel
mit 31) – am frühen Rand des Ziels, weil die meisten Stammspieler der 1. Liga auch
Europapokal spielen; der reine Liga-Stammspieler ohne Europapokal/Länderspiele (`nurLiga`,
n 3–5) bleibt mit 33 bei ≈ 70–80. Nationalspieler 28–29.

## Match-Engine

Erfahrung wirkt (unverändert) auf: Streuung der Tagesform (`dayForm`, bis −0,022 bei 100),
Nervenstärke in Druckspielen (`nerveF`, bis ±1,5 %), Karten in hitzigen Phasen
(`actions.ts`), Pressingresistenz (`traits.ts`), Entscheidungen (10 % in `skills.ts`),
Patzer (`attack.ts`). Die Verschiebung betrifft vor allem Spieler über 28 und ist klein
(Median +3 Punkte). `node scripts/matchbench.mjs` vorher/nachher: alle Kennzahlen im
Rauschen (z. B. Tore/Spiel 3,03 → 3,02, Gelb 3,74 → 3,72 in der 2. Epoche), Abweichungen
7 → 9 von 162 (zwei Grenzfälle: Heimsiege 41,5 % bei Untergrenze 42 %, Rot 0,23 an der
Obergrenze). Balance-Sim `TOP=1 BAL=1 node scripts/sim.mjs 30`: Tore/Heimsiege/Remis je
Jahrzehnt und Spitze (≥ 85/≥ 90, Top 10) im Rahmen des Vergleichslaufs, keine Ausreißer.

## Anzeige

- Spielerprofil › Allgemein: Zeile „Erfahrung“ = Zuwachs dieser Saison mit den zwei
  größten Quellen und Zahl der Wettbewerbe (Daten `seasonStats.xp`, Hundertstel je Quelle
  `XP_SRC`, `seasonExperience`/`experienceComps`), ohne Daten „nächster Punkt zu n %“;
  i-Hilfe `erfahrung`.
- Bewertungsprotokoll (Reiter Entwicklung, nur eigener Kader): Zeile „Erfahrung 79 → 81
  (vor allem Liga)“ seit der letzten Bewertung (`RatingLogEntry.exp`), wirkt nicht auf die
  Stärke (Beitrag 0).
