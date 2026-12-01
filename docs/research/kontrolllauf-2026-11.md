# Kontrolllauf 11/2026 (nach den großen Merges)

Gemeinsamer Langlauf nach Gehälter 2.0, Übersee-Ligen + Investoren, Finanzen je Startjahr/Strahlkraft/Altschulden,
Kredite/Bilanz, Presse neu, Spielerpool als Marktwert-Liste, Entwicklung/Teamstimmung/Rollen, Mehrfach-Scouting,
Jugend-Folgeverträge und Starspieler-Jahrgangsliste (610 Einträge). Ziel: Abstürze und eindeutige Fehler finden und
beheben; Balance-Fragen nur messen und als Befund festhalten (Entscheidung Pascal).

## Aufbau

- Stand: `main` 3fa9cf9 (eingefroren), Autopilot (`simAutoManage`), Starspieler an, „Historisch“ (Vereine mittel, Ligen historisch).
- Messtreiber außerhalb des Repos (Grundlage `/home/claude/starsim`, erweitert um Gehälter aus `tests/simWages.ts`,
  Umsätze der 1. Liga aus `seasonHistory`, Minus/Punktabzug/Zwangsabstieg, Unzufriedene, Laufzeit je Saison und
  Saisonwechsel, Spielstandgröße JSON/gzip alle 5 Jahre). Je Saison ein Datensatz nach dem Saisonwechsel.
- Läufe: A 1975 Mönchengladbach Seed 1975 (50 Saisons), B 1975 München Seed 7 (50), C 2010 Frankfurt Seed 5 (30),
  D 2025 Mönchengladbach Seed 3 (25). Keiner der 155 Saisonwechsel ist abgestürzt.
- Spalten: Welt = alle Profis mit Verein (volle Spieler + Weltspieler), Spielerliga = Liga des eigenen Vereins
  (meist 1. Liga), „Starspieler je Verein“ = meiste erwachsene Starspieler (≥ 18 J.) in einem Verein der Welt,
  „≥ 85 in einem Ligaverein“ = meiste ≥ 85er eines Vereins der Spielerliga, Gehälter in Mio. je Jahr (DM bis 2001,
  € ab 2002), Umsatz ohne Transfers (Vorsaison), Unzufriedene = Spieler des eigenen Kaders mit Rollen-Zufriedenheit
  < 45 (Ø der Monatsmitten). Moral < 35 und Vertragszufriedenheit < 35 in den Ligakadern: Ø 0,0–0,2 je Kader in allen
  Läufen (nicht in der Tabelle). „s je Saison“ enthält die Messung selbst (Serialisieren alle 5 Jahre).

## Messtabellen

**A 1975 Mönchengladbach Seed 1975** (50 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1970er | 66 | 18,2 (22) | 4,0 (5) | 16,0 / 4,5 / 1,5 | 5,0 (6) | 8 | 0,40 | 0,10 | 6 / 10 Mio. DM | 0,0 | 0 | 2,2 | 10,9 (1,0) |  |
| 1980er | 78 | 18,3 (28) | 5,5 (8) | 13,1 / 4,2 / 1,5 | 7,7 (11) | 7 | 1,27 | 0,13 | 7 / 19 Mio. DM | 0,2 | 0 | 3,1 | 12,5 (1,3) | 1980: 13,2 (3,0), 1985: 17,9 (4,3) |
| 1990er | 92 | 18,3 (24) | 4,5 (8) | 12,9 / 3,9 / 1,2 | 8,2 (11) | 8 | 4,36 | 0,49 | 26 / 97 Mio. DM | 0,1 | 0 | 3,8 | 15,5 (2,3) | 1990: 19,5 (4,8), 1995: 21,2 (5,4) |
| 2000er | 105 | 25,1 (34) | 7,6 (10) | 14,4 / 4,4 / 1,6 | 7,9 (10) | 11 | 10,32 | 1,00 | 60 / 269 Mio. € | 0,0 | 0 | 3,3 | 16,4 (2,4) | 2000: 22,6 (6,0), 2005: 23,8 (6,4) |
| 2010er | 130 | 32,1 (44) | 6,5 (12) | 14,7 / 2,3 / 0,5 | 7,8 (11) | 11 | 18,85 | 1,82 | 113 / 554 Mio. € | 0,0 | 0 | 3,3 | 17,7 (2,8) | 2010: 24,9 (6,7), 2015: 26,0 (6,9) |
| 2020er | 160 | 43,7 (56) | 9,3 (12) | 16,8 / 5,5 / 1,0 | 6,0 (7) | 13 | 35,58 | 3,57 | 203 / 856 Mio. € | 0,2 | 0 | 2,5 | 17,8 (2,9) | 2020: 27,3 (7,3), 2025: 28,1 (7,6) |

**B 1975 München Seed 7** (50 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1970er | 68 | 19,8 (25) | 2,0 (3) | 13,0 / 4,2 / 0,8 | 3,8 (6) | 6 | 0,38 | 0,09 | 5 / 11 Mio. DM | 0,0 | 0 | 1,2 | 10,6 (1,0) |  |
| 1980er | 70 | 17,2 (29) | 5,5 (7) | 14,0 / 5,7 / 2,3 | 8,1 (11) | 12 | 1,16 | 0,12 | 7 / 30 Mio. DM | 0,1 | 0 | 3,2 | 12,0 (1,2) | 1980: 13,4 (3,0), 1985: 17,7 (4,3) |
| 1990er | 78 | 17,2 (26) | 7,5 (10) | 13,6 / 7,3 / 3,3 | 8,6 (12) | 11 | 4,37 | 0,46 | 26 / 104 Mio. DM | 0,0 | 0 | 3,4 | 16,1 (2,2) | 1990: 19,1 (4,8), 1995: 21,2 (5,4) |
| 2000er | 113 | 29,6 (35) | 8,6 (15) | 13,2 / 5,4 / 2,8 | 8,9 (10) | 11 | 10,04 | 1,04 | 55 / 261 Mio. € | 0,1 | 0 | 1,4 | 17,9 (2,7) | 2000: 22,4 (5,9), 2005: 23,9 (6,4) |
| 2010er | 134 | 37,3 (48) | 11,0 (16) | 15,0 / 6,1 / 3,9 | 6,0 (7) | 13 | 21,34 | 1,97 | 112 / 557 Mio. € | 0,0 | 0 | 2,7 | 17,7 (2,6) | 2010: 25,0 (6,7), 2015: 26,0 (6,9) |
| 2020er | 147 | 39,8 (45) | 12,8 (17) | 13,8 / 5,7 / 3,5 | 5,7 (7) | 11 | 36,36 | 3,48 | 192 / 922 Mio. € | 0,0 | 0 | 1,7 | 18,2 (2,7) | 2020: 27,0 (7,2), 2025: 28,0 (7,5) |

**C 2010 Frankfurt Seed 5** (30 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2010er | 84 | 18,0 (27) | 5,0 (9) | 15,3 / 2,3 / 1,4 | 8,3 (10) | 9 | 16,32 | 2,08 | 138 / 394 Mio. € | 0,0 | 6 | 2,9 | 15,0 (1,7) | 2015: 15,5 (3,5) |
| 2020er | 125 | 28,1 (34) | 5,6 (8) | 12,9 / 1,2 / 0,3 | 6,6 (8) | 9 | 34,75 | 3,82 | 238 / 892 Mio. € | 0,7 | 0 | 3,1 | 16,7 (2,4) | 2020: 20,9 (5,0), 2025: 22,8 (5,6) |
| 2030er | 141 | 28,6 (37) | 4,4 (6) | 11,9 / 1,9 / 0,6 | 5,4 (6) | 10 | 48,51 | 5,36 | 379 / 1474 Mio. € | 0,5 | 0 | 3,7 | 18,5 (3,1) | 2030: 24,2 (6,1), 2035: 25,5 (6,5) |
| 2040er | 122 | 32,0 (32) | 8,0 (8) | 14,0 / 6,0 / 1,0 | 7,0 (7) | 8 | 57,07 | 6,12 | 318 / 1426 Mio. € | 1,0 | 0 | 3,6 | 18,4 (3,0) | 2040: 26,6 (6,9) |

**D 2025 Mönchengladbach Seed 3** (25 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2020er | 80 | 22,2 (28) | 3,5 (5) | 14,2 / 1,2 / 1,0 | 7,0 (8) | 6 | 36,42 | 4,07 | 254 / 616 Mio. € | 0,2 | 0 | 0,6 | 15,4 (1,8) |  |
| 2030er | 102 | 26,5 (33) | 7,5 (11) | 16,1 / 3,0 / 0,9 | 7,0 (8) | 10 | 51,66 | 5,07 | 300 / 1231 Mio. € | 0,5 | 2 | 1,4 | 16,3 (2,2) | 2030: 15,7 (3,5), 2035: 21,1 (5,0) |
| 2040er | 106 | 26,8 (40) | 7,8 (11) | 12,3 / 2,8 / 0,9 | 7,4 (8) | 13 | 70,62 | 6,42 | 355 / 1085 Mio. € | 0,4 | 0 | 2,7 | 19,0 (3,3) | 2040: 23,0 (5,6), 2045: 22,7 (5,8) |
| 2050er | 81 | 19,0 (19) | 3,0 (3) | 13,0 / 4,0 / 0,0 | 7,0 (7) | 8 | 66,72 | 6,28 | 427 / 1189 Mio. € | 1,0 | 0 | 1,9 | 18,4 (2,9) | 2050: 25,1 (6,5) |

Stichjahre Welt Top 10 Gehalt (Ziel aus `gehaelter.md`: 1975 ≈ 0,3 · 1985 ≈ 1 · 1990 ≈ 2 · 1995 ≈ 3,5 · 2000 ≈ 10–12 Mio. DM ·
2005 ≈ 9 · 2010 ≈ 14 · 2015 ≈ 20 · 2020–2026 ≈ 27–30 Mio. €):

| Jahr | A | B | C (ab 2010) | D (ab 2025) |
|---|---|---|---|---|
| 1985 | 1,29 | 1,21 | | |
| 1990 | 2,56 | 1,89 | | |
| 1995 | 3,68 | 4,18 | | |
| 2000 | 10,47 | 11,63 | | |
| 2005 | 9,56 | 8,29 | | |
| 2010 | 13,37 | 13,38 | 7,84 (Start) | |
| 2015 | 18,37 | 22,22 | 16,85 | |
| 2020 | 29,01 | 29,11 | 25,26 | |
| 2025 | 40,73 | 42,82 | 37,16 | 27,18 (Start) |
| 2030 | | | 47,59 | 42,67 |
| 2040 | | | 57,07 | 65,60 |

Umsatz 1. Liga Median / Spitze (Wirklichkeit `finanzen-startjahre.md`: 1985 ≈ 10–13 / 20–30 Mio. DM, 1995 ≈ 30–40 / 100–150,
2004/05 ≈ 50–55 / 190 Mio. €, 2014/15 ≈ 95 / 475, 2024/25 ≈ 165 / 850): A 1985 6,9 / 17,4 · 1995 25,6 / 97,8 · 2005 54,1 / 257 ·
2015 123 / 569 · 2025 227 / 1001; B 2025 217 / 1075; C 2025 235 / 933; D 2026 217 / 417, 2030 247 / 1106.

## Gefundene Fehler und Abstürze (behoben)

1. **Absturz der Match-Engine** (`Cannot read properties of undefined (reading 'skg')` in `dribbling`, selten, nur ohne
   festen Zufall gefunden): Im Länderspielfenster setzt `nationalDaily` Nationalspieler auf `international`; die Freigabe
   für Pflichtspiele des Vereins prüfte „heute“ – die Spiele des Tages laufen aber in `processDay` schon vorher
   (dayEvents.ts). Pokalspiele im Fenster liefen deshalb mit 4–10 Spielern (gemessen: Frankfurt 4 und 5, München 9,
   Dortmund 10 im Landespokal 2027), bei 2 Feldspielern fand die Engine keinen Gegenspieler. Behoben: Freigabe schon
   am Vortag (heute oder morgen ein Spiel, inkl. Wiederholungsspiele/Rückspiele) in `game/national/nationalGame.ts`;
   danach in zwei Läufen keine Elf unter 11 mehr. Zusätzlich `pickMust` statt `pickC(…)!` in `engine/match/attack.ts`
   (Rückfall nur dort, wo es vorher abstürzte; sonst gleiche Zufallsfolge).
2. **Pokal-Amateure mit Hunderten Millionen Schulden**: `am1`–`am14` (und `amr-…`) buchten jeden Monat Gehälter und
   Unterhalt ohne Einnahmen (Lauf C: −550 Mio. € je Verein 2040). Jetzt ohne Monatsbuchung (`game/dayFinance.ts`).
3. **Doppelte Rückennummern** in KI-Kadern nach Wechseln (z. B. zwei Spieler mit der 5 bei München Rot 1980):
   täglich `fixDuplicateShirts` (game/squads.ts) – der bisherige Träger behält die Nummer, der Neue bekommt eine freie.
4. **Weltjugend-Nummern** (`wy…`): geprüft mit `tests/wy-dupes-probe.ts` (alle Vorlagen geladen, je 3 Saisonwechsel
   test-3-jahre/liga1-2025/england-1992) – keine doppelte Nummer, keine Nummer ≥ `next`, keine Doppelung mit voller
   Jugend `<verein>_y_wy<n>`, Weltspieler-IDs eindeutig. Der frühere Befund war die doppelte Rückennummer (Punkt 3).
5. **Weltvereine mit 30–165 Profis** (gefunden beim Laden der Vorlagen „Test 10–60 Jahre“: Rückennummer 99 mehrfach):
   `worldPoolSeason` schickte Überzählige bis 32 ohne Grenze zu schwächeren Vereinen des Landes – Zweitligisten
   sammelten 50–165 Spieler (1983 schon 44 Vereine über 30). Jetzt nimmt ein Verein nur bis 24 Profis auf, sonst
   Abgang wie früher; nach dem Fix kein Verein über 30 zum Saisonwechsel (Winterfenster bis ≈ 34).
6. **Laden änderte den Spielstand** (`test:savecompat` mit frischer Vorlage liga1-2025): `prepareLoadedGame` füllte bei
   jedem Laden fehlende Jugend-Jahrgänge 7–16 auf – auch Lücken, die erst im Spiel entstanden. Jetzt einmalig
   (Markierung `game.youthFillV`, neues Spiel setzt sie).
7. Text: „1 Einsätze“ in den Leih-Rückkehr-Nachrichten (`test:texts`).

## Nachmessung nach den Fixes

Lauf A mit gleichem Seed auf dem Stand mit allen Fixes (Laufzeit mit parallel laufenden Tests anderer Agenten –
Sekunden je Saison deshalb nicht vergleichbar):

**A2 1975 Mönchengladbach Seed 1975 – nach den Fixes** (50 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1970er | 72 | 19,0 (22) | 4,5 (6) | 14,5 / 4,5 / 1,5 | 5,2 (7) | 6 | 0,39 | 0,10 | 6 / 10 Mio. DM | 0,0 | 0 | 2,3 | 17,6 (2,0) |  |
| 1980er | 82 | 19,8 (26) | 6,1 (8) | 14,6 / 5,3 / 2,3 | 8,0 (11) | 9 | 1,17 | 0,13 | 8 / 21 Mio. DM | 0,1 | 0 | 3,5 | 24,5 (2,7) | 1980: 13,2 (3,0), 1985: 17,6 (4,3) |
| 1990er | 77 | 17,2 (23) | 6,0 (8) | 15,4 / 5,9 / 2,4 | 8,2 (11) | 9 | 4,63 | 0,51 | 26 / 96 Mio. DM | 0,1 | 0 | 5,5 | 20,0 (3,0) | 1990: 18,9 (4,7), 1995: 20,7 (5,2) |
| 2000er | 99 | 23,9 (30) | 7,6 (11) | 12,7 / 3,8 / 1,3 | 7,9 (11) | 11 | 10,47 | 1,03 | 56 / 246 Mio. € | 0,0 | 0 | 4,0 | 29,0 (4,5) | 2000: 21,9 (5,7), 2005: 23,1 (6,1) |
| 2010er | 114 | 24,5 (35) | 5,5 (8) | 13,1 / 2,6 / 0,7 | 6,6 (8) | 10 | 17,74 | 2,01 | 107 / 495 Mio. € | 0,0 | 0 | 4,2 | 25,3 (4,3) | 2010: 24,2 (6,3), 2015: 25,2 (6,6) |
| 2020er | 151 | 38,2 (51) | 9,2 (12) | 12,0 / 3,3 / 0,7 | 7,3 (9) | 11 | 31,90 | 3,40 | 192 / 883 Mio. € | 0,0 | 0 | 2,7 | 36,2 (6,1) | 2020: 26,1 (6,8), 2025: 26,9 (7,1) |


Kein Verein mehr im Minus (vorher immer 12–14 = die Pokal-Amateure). ≥ 88 weltweit 2010er 24,5 statt 32,1,
2020er 38,2 statt 43,7 (ein Teil der Breite kam aus den aufgeblähten Weltkadern); Welt Top 10 Gehalt 2025 38,5
statt 40,7 Mio. €; Umsatz-Median 2025 194 statt 227 Mio. €. Lauf C (Start 2010) nachgemessen: ohne Absturz, kein Pokal-Amateur im Minus, ≥ 88 weltweit 2020er 30,0 (vorher 28,1), 2030er 28,6; Welt Top 10 Gehalt 2030er 44,7 statt 48,5 Mio. €; weiter 5 Punktabzüge für Gelsenkirchen 2011–2017. Die Befunde unten gelten weiter, nur etwas schwächer.

## Befunde für Pascal (Balance, nicht geändert)

1. **Spitze wird ab 2000 breiter**: ≥ 88 weltweit 1970er–1990er ≈ 17–20, 2000er 25–30, 2010er 32–37, 2020er 40–44
   (Spitzen 47–56 in A 2022/23; früherer Ausreißer 2020 47 statt ≈ 27 also bestätigt, jetzt eher Regel als Ausreißer).
   ≥ 85 weltweit wächst von 66 auf 150–160. Die Zunahme sitzt vor allem in England (2023 A: England 4 von Top 15;
   C 2030: 27 von 36 ≥ 88 in England) und kommt mit Kaufkraft/Investoren; Start 2010/2025 liegt niedriger (≈ 18–28).
   ≥ 90 bleibt mit Ø 4–13 im Rahmen (Ziel „90+ selten über zehn“: B 2010er/2020er Ø 11–13, max 17 – darüber).
2. **Gehälter der Weltspitze ab 2020 über der Zielkurve**: Welt Top 10 2025 ≈ 37–43 Mio. € statt 27–30 (+35–50 %),
   danach weiter steigend (C 2040 57, D 2040 66 Mio. €). 1985–2015 liegt die Kurve gut. Start 2025: 27,2 → nach einem
   Jahr 33,9 (bekannter Sprung nach dem Start).
3. **Umsätze im langen Spiel ≈ 30–40 % über der Wirklichkeit** (Median 2025 217–235 statt ≈ 165; Spitze 930–1075 statt
   850), früh (1985) dagegen darunter (6,9 statt 10–13 Mio. DM). Start 2025 passt (D 2026: 217, Spitze 417 – die
   Spitze wächst erst mit der Strahlkraft).
4. **Häufung der Stars**: In der Spielerliga hält ein Verein oft 10–13 der 13–21 Spieler ≥ 85 (München Rot; im Lauf A ab
   2016 der eigene Autopilot-Verein). Weltweit erwachsene Starspieler je Verein Ø 6–9, max 11–12 (Italien/England um 1990).
5. **Altschulden 2010**: Im Start 2010 bekommt Gelsenkirchen (Startschulden 250 Mio. €) 2011–2017 sechsmal Punktabzug
   (9, dann je 3). Sonst kaum Vereine im Minus (Ø 0–1 je Saison), keine Insolvenz/Zwangsabstieg.
6. **Unzufriedene im eigenen Kader** (Autopilot): Ø 1–4 Spieler mit Rollen-Zufriedenheit < 45 je Monat – „kaum
   Unzufriedene“ erreicht, in den 1990ern am höchsten (3,4–3,8).
7. **Laufzeit/Speicher**: 11–19 s je Saison (Messung eingeschlossen; 1970er 11, ab 2000 16–18), Saisonwechsel 1–4 s.
   Spielstand nach 50 Jahren ≈ 28 Mio. Zeichen JSON (≈ 7,6 MB gzip); Start 2010/2025 nach 30/25 Jahren 25–27 Mio.
   Zeichen. Gegenüber der Starspieler-Messung (≈ 25 Mio.) leicht gewachsen (Übersee-Ligen).
8. **Kristallstern**: an Starspieler 29/50 (A), 27/50 (B), 11/30 (C), 11/25 (D) – nach der Starspieler-Messung 2 (22/50)
   wieder etwas häufiger.

## Kontrolllauf 3 (1.12.2026, nach Transfermarkt/Spielerpool, Spielstart, Finanz-UI, Rollen, Trainingslager, Starspieler 3, Welt-Ökonomie)

Sparsam: A3/B3 ab 1975 (30 Saisons), C3 ab 2010 (20), D3 ab 2025 (8); gleicher Messtreiber, Stand `main` 0ae0059 ohne
Parallellast (Sekunden je Saison deshalb niedriger als oben). Keiner der 88 Saisonwechsel ist abgestürzt.

**A3 1975 Mönchengladbach Seed 1975** (30 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1970er | 72 | 18,5 (22) | 4,2 (7) | 14,8 / 3,5 / 1,0 | 3,2 (4) | 5 | 0,41 | 0,10 | 6 / 10 Mio. DM | 0,0 | 0 | 0,4 | 9,4 (0,8) |  |
| 1980er | 80 | 18,7 (23) | 6,6 (10) | 10,7 / 3,3 / 1,5 | 7,4 (10) | 7 | 1,29 | 0,13 | 8 / 18 Mio. DM | 0,0 | 0 | 0,7 | 10,2 (1,0) | 1980: 13,3 (3,0), 1985: 17,7 (4,3) |
| 1990er | 72 | 15,2 (28) | 6,2 (8) | 9,5 / 3,6 / 2,6 | 6,6 (8) | 11 | 4,46 | 0,48 | 25 / 72 Mio. DM | 0,2 | 0 | 0,4 | 12,1 (1,6) | 1990: 19,0 (4,7), 1995: 20,4 (5,1) |
| 2000er | 108 | 22,3 (28) | 6,8 (9) | 17,0 / 5,2 / 3,0 | 6,2 (7) | 12 | 9,63 | 0,94 | 50 / 213 Mio. € | 0,0 | 0 | 0,5 | 12,9 (1,8) | 2000: 21,6 (5,6), 2005: 22,9 (6,0) |

**B3 1975 München Seed 7** (30 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1970er | 64 | 16,0 (19) | 4,0 (5) | 12,5 / 3,0 / 1,8 | 4,2 (6) | 4 | 0,39 | 0,09 | 6 / 12 Mio. DM | 0,0 | 0 | 0,2 | 9,2 (0,8) |  |
| 1980er | 78 | 16,6 (20) | 4,1 (6) | 13,7 / 3,3 / 1,6 | 5,9 (8) | 11 | 1,15 | 0,13 | 8 / 26 Mio. DM | 0,1 | 0 | 1,6 | 10,2 (1,1) | 1980: 13,3 (3,0), 1985: 17,6 (4,2) |
| 1990er | 82 | 19,8 (26) | 5,9 (8) | 12,7 / 2,8 / 1,1 | 6,9 (8) | 11 | 4,93 | 0,48 | 30 / 84 Mio. DM | 0,0 | 0 | 0,5 | 12,7 (1,7) | 1990: 19,1 (4,7), 1995: 20,7 (5,2) |
| 2000er | 108 | 26,2 (28) | 4,3 (6) | 13,8 / 2,0 / 0,0 | 6,0 (6) | 9 | 9,05 | 0,97 | 54 / 225 Mio. € | 0,0 | 0 | 1,1 | 13,2 (1,8) | 2000: 22,1 (5,7), 2005: 23,2 (6,1) |

**C3 2010 Frankfurt Seed 5** (20 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2010er | 90 | 23,4 (44) | 6,8 (14) | 13,8 / 2,2 / 1,3 | 6,7 (8) | 9 | 17,92 | 2,25 | 161 / 441 Mio. € | 0,0 | 3 | 0,2 | 12,1 (1,4) | 2015: 15,6 (3,5) |
| 2020er | 146 | 34,6 (40) | 6,0 (11) | 12,8 / 1,7 / 0,8 | 5,1 (7) | 9 | 30,62 | 4,10 | 291 / 878 Mio. € | 0,6 | 0 | 0,5 | 13,8 (1,9) | 2020: 20,8 (5,0), 2025: 22,4 (5,5) |
| 2030er | 170 | 37,0 (37) | 8,0 (8) | 12,0 / 1,0 / 1,0 | 4,0 (4) | 5 | 43,28 | 5,22 | 354 / 1266 Mio. € | 1,0 | 0 | 0,8 | 13,7 (2,1) | 2030: 23,6 (5,9) |

**D3 2025 Mönchengladbach Seed 3** (8 Saisons, Abstürze: 0)

| Jahrzehnt | ≥85 Welt | ≥88 Welt Ø (max) | ≥90 Welt Ø (max) | ≥85/≥88/≥90 Spielerliga | Starspieler je Verein Ø (max) | ≥85 in einem Ligaverein (max) | Welt Top 10 Gehalt | Liga-Median Gehalt | Umsatz 1. Liga Median / Spitze | Liga im Minus | Punktabzüge | Unzufriedene eig. Kader | s je Saison (Wechsel) | Spielstand MB (gzip) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2020er | 98 | 33,0 (43) | 11,0 (16) | 14,0 / 2,0 / 1,0 | 5,0 (6) | 6 | 34,97 | 4,37 | 238 / 825 Mio. € | 0,0 | 0 | 0,3 | 11,9 (1,3) |  |
| 2030er | 144 | 43,8 (53) | 8,5 (10) | 21,0 / 3,0 / 1,2 | 4,8 (6) | 8 | 40,34 | 5,20 | 283 / 1115 Mio. € | 0,8 | 0 | 0,3 | 12,6 (1,6) | 2030: 15,8 (3,6) |

Stichjahre Welt Top 10 Gehalt (Mio., Ziel `gehaelter.md`): A3 1985 1,47 · 1990 2,10 · 1995 3,57 · 2000 12,98 · 2005 8,29;
B3 1985 1,24 · 2000 11,74; C3 2015 15,3 · 2020 28,8 · 2025 31,1 · 2030 43,3; D3 2025 28,4 (Start) · 2030 37,2.

**Behoben in diesem Durchgang:**
1. Spitzengehalt 1975 402 statt ≤ 350–400 Tsd. DM (`test:finance`): Ursache Starspieler 3 – 5 ★ liegen jetzt bei 96–99 statt
   93–97, Brückenhauer startet mit 96, die steile Gehaltskurve lief einfach weiter. Jetzt über Stärke 93 halbe Steigung
   (`WAGE_TOP_KNEE` in engine/wageModel.ts) = Gehaltslage der alten Skala; 1975 361 Tsd. DM. Welt Top 10 unverändert im Ziel.
2. Starspieler-Führung (legendsGame.ts) senkte die Stärke eines Jugend-Stars, ohne den Jugend-Marktwert zu begrenzen –
   erst das Laden kürzte ihn (`test:savecompat`, Test 10 Jahre nach dem Saisonwechsel). Jetzt sofort begrenzt.
3. Karriere-Bilanz: Meilenstein-Zettel wuchs bei 1366/1280 über den Seitenrand (Seiten-Check, schwer); jetzt feste Größe,
   bei kleiner Auflösung zwei Meilensteine.
4. Tests an neue Systeme angepasst (keine Spielfehler): Stadion (Richtpreis je Jahr seit den Spieltagspreisen),
   Spielersuche (filtert nach Schätzung), DDR-Heimat (Weltjugend im Spielerpool, Weltfenster im Saisonwechsel).
5. Wiki ohne „Erstligisten“, Knöpfe im Gesprächsbuch eckig.

**Befunde (Balance, nicht geändert):**
- Start 2025 (D3): ≥ 88 weltweit 33–44 (max 53) und ≥ 90 Ø 8–11 (max 16) – deutlich breiter als im Lauf D vorher (22–27 /
  3–8); Ziel „90+ selten über zehn“ überschritten. Vermutlich Weltspitze beim späten Start (Welt-Ökonomie) + neue
  Sterne-Spannen. Ab 1975 dagegen ruhiger als vorher (2000er ≥ 88 Ø 22–26).
- Gehälter jetzt nah am Ziel: 2025 C3 31 Mio. € (vorher 37–43), Start 2025 28,4; 2030 37–43 Mio. €.
- Unzufriedene im eigenen Kader nur noch Ø 0,2–1,6 (vorher 1–4) – Rollen nach Plan des Trainers wirken.
- Liga im Minus selten (Ø ≤ 1), Punktabzug nur Gelsenkirchen 2011–13 (Altschulden), keine Pleite.
- Laufzeit 11–13 s je Saison, Saisonwechsel 1–2 s; Spielstand nach 30 Jahren ≈ 23 Mio. Zeichen (6 MB gzip).
- Kristallstern an Starspieler: 12/30 (A3), 13/30 (B3), 10/20 (C3), 1/8 (D3).
