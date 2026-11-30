# Spielerentwicklung, Wissen, Teamstimmung, Rollen – Kalibrierung (Nov. 2026)

Wünsche Pascal:
1. Das Talentlimit (Potenzial) erreichen Spieler nur mit etwas Glück und/oder sehr guten
   Trainingsbedingungen; Höhepunkt im Mittel mit 25–28 (volle Fitness + genug Spielintelligenz).
2. Wissenssystem: die Gesamtstärke ist als Erstes genau bekannt, die Einzelwerte im Schnitt später.
3. Gute Teamstimmung gibt einen Bonus im Spiel, eine besonders schlechte einen Malus.
4. Unzufrieden wegen der Rolle wird nur, wer seine zugesagten Minuten nicht bekommt; eine
   gesunde Mannschaft hat kaum Unzufriedene.

## 1. Entwicklungskurve (`engine/development.ts`)

Änderungen:
- `baseWeeklyRate`: bis 24 etwas langsamer (21–22: 0,07, 23–24: 0,052), 25–26 noch 0,036,
  27–28 0,022; Plateau bis höchstens 30, wenn der Abbau später einsetzt (Epoche, Langlebigkeit).
- **Feinschliff** `finishFactor` (neuer Faktor `feinschliff` im Protokoll, Text in ratingReasons):
  auf den letzten drei Punkten zum erreichbaren Potenzial – gerechnet inkl. noch nicht ausgezahlter
  Entwicklungspunkte, sonst springt die große Bewertung über die Zone – zählt
  `clamp((Training − 1,0) / 0,3) × clamp((Spielpraxis − 0,7) / 0,6)`. Durchschnittstraining (1,0)
  bleibt dort fast stehen, gutes (1,1) ≈ ein Drittel, sehr gutes (≥ 1,3) mit Stammplatz ungebremst.
  Glück bleibt: knappe Bewertung (Unschärfe), Schub des Trainerteams, Durchbruch, Spätzünder.
- Starspieler-Regeln (`game/starGen.ts`, Weltklasse-Bremse, Wand, Liga-Gleichgewicht) unverändert;
  Stärke über dem Potenzial bleibt möglich (Liga-Gleichgewicht, Spätzünder).

### Messung im ganzen Spiel: `DEV=1 node scripts/sim.mjs 30` (Seed 1975, 1975–2005)

Laufbahnen, die mit ≤ 21 beginnen, mind. bis 28 verfolgt (n ≈ 660); „≥ Pot−1“ = Höchstwert ≥ wahres
Potenzial − 1 (wahres Potenzial inkl. Entfaltung – wer kaum spielt, verliert Potenzial).

| | vorher | nachher |
|---|---:|---:|
| alle | 36 % | 27 % |
| sehr gute Bedingungen (Training ≥ 1,02, keine Trainerdecke, ≥ 1500 Min./Saison) | 81 % | 54 % |
| Training ≥ 1,10 | 60 % | 46 % |
| Training 1,02–1,10 | 63 % | 40 % |
| schlechte Bedingungen (Training < 0,95, Decke ≥ 1,5 oder < 600 Min.) | 19 % | 16 % (meist, weil das Potenzial selbst schrumpft) |
| Höchstwert: erstes Erreichen Ø / Median | 25,9 / 26 | 25,8 / 26 |
| Höchstwert: Mitte des Plateaus Ø (Spieler ≥ 75) | – | 27,4 (27,4) |
| Höchstwert mit 25–28 | 72 % | 68 % (dazu 7 % mit 29–30) |
| Liga 1 Ø / Spieler ≥ 85 (2004/05) | 73,4 / 18 | 73,9 / 18 |

### Unter festen Bedingungen: `node scripts/run-ts.mjs tests/devcurve-bench.ts 2`

84 junge Profis (17–20, Start 1995) × 2 Wiederholungen, 16 Jahre ohne Spiele, nur Entwicklung.
„Grundpotenzial“ = Potenzial ohne Entfaltung.

| Bedingungen | ≥ Grundpotenzial − 1 vorher | nachher | Höchstwert (Plateau-Mitte) |
|---|---:|---:|---|
| schwach (Training 0,88, 10 Min./Woche) | 0 % | 0 % | 25,0 (27,3) |
| mäßig (0,95, 35 Min.) | 45 % | 1 % | 25,7 (27,8) |
| normal (1,00, 55 Min. = Stammspieler) | 85 % | 5 % | 24,7 (27,3) |
| gut (1,10, 70 Min., starkes Trainerteam) | 98 % | 90 % | 24,7 (27,2) |
| sehr gut (1,25, 85 Min., starkes Trainerteam) | 99 % | 98 % | 25,0 (27,5) |

## 2. Wissen: Gesamtstärke zuerst (`data/attrKnowledge.ts`, `game/playerPool.ts`)

- Gesamtstärke genau ab Kenntnis `OV_EXACT` = 0,62 (vorher 0,97); Breite bei Kenntnis 0,03 wie bisher 20.
- Einzelwerte: sichtbar 0,75 (vorher 0,66), mittel 0,85 (0,82), verdeckt 0,95, je ± 0,07 →
  frühestens 0,68, im Schnitt 0,84.
- Spannen am Rand der Skala (z. B. Fitness 100) wandern nach innen, statt zu schrumpfen.
- Test `npm run test:knowledge`: kein Spieler mit genauem Einzelwert bei ungenauer Stärke; Vorlage
  1978: bei 266 von 679 fremden Spielern ist die Stärke genau, Einzelwerte noch offen.

## 3. Teamstimmung im Spiel (`engine/match/teamMood.ts`)

Ab 65 linear bis +4 % (90), 35–65 neutral, unter 35 bis −6 % (10).

**Befund 11/2026 (Frage Pascal: „Wenn die Stimmung wirklich 6 % Stärke kostet, sollte der Wert höher
sein?“):** Der Faktor lag bisher nur auf `t.mods.att/ctrl/def` in `refresh` (match/state.ts). Diese
Größen wirken in der Engine stark gedämpft: Angriff/Abwehr nur über `advantage = LAMBDA (0,4) ×
log(Angriff/Abwehr)` – −6 % sind dort ≈ −0,025 Logit je Szene –, Kontrolle über den Ballbesitz
(≈ −2,5 Prozentpunkte). Die eigentlichen Duelle (Zweikampf, Abschluss, Parade, Pass) rechnen mit den
Fähigkeiten der Spieler × `phys` = `MPlayer.cond` und blieben unberührt. Gemessen: −0,01 Punkte/Spiel
bei Stimmung 10 (2500 Spiele) – im Rauschen.

**Korrektur:** Der Faktor wirkt jetzt wie die Moral auf die Stärke **jedes Spielers**
(`MPlayer.cond` in `MatchSim.makeTeam`, auch Einwechselspieler) – damit auf alle Duelle, Abschlüsse,
Paraden, Standards und die Mannschaftsteile. −6 % sind jetzt echte −6 % Spielstärke.

Messung `MODE=mood node scripts/matchbench.mjs 300` (Verein aus dem Ligamittelfeld 1995, Gegner fest
auf 55, gleiche Zufallsfolgen je Stimmung):

| Teamstimmung | Faktor | Pkt/Spiel vorher (2500 Sp.) | Pkt/Spiel jetzt | Tordifferenz jetzt |
|---:|---:|---:|---:|---:|
| 10 | 0,940 | −0,01 | **−0,17** | −0,41 |
| 25 | 0,976 | ±0 | −0,14 | −0,19 |
| 40–55 | 1,000 | 0 | 0 (1,25) | 0 (−0,20) |
| 70 | 1,008 | +0,02 | +0,09 | +0,12 |
| 80 | 1,024 | +0,03 | +0,15 | +0,21 |
| 95 | 1,040 | +0,04 | +0,26 | +0,39 |

Eine Krise mit Stimmung 10 kostet so rund 0,17 Punkte je Spiel (≈ 6 Punkte, wenn sie eine ganze
Saison anhielte); die Werte sind bei 300 Spielen auf etwa ±0,05 genau. Im Spiel stehen keine Zahlen
mehr (Kabine: „Durch die gute Stimmung performt die Mannschaft etwas besser in Spielen.“ bzw. für
die Krise, `teamMoodNote`), die Zahlen nur im Wiki `condition-kabine`.

## 4. Rollen und Spielzeit (`game/squadRolesGame.ts`, `engine/squadRoles.ts`)

Vorher teilte der Trainer Rollen nach Rang in der Positionsgruppe zu – unabhängig davon, wen die
Aufstellung tatsächlich spielen lässt (Formation ohne Flügel, Ausländergrenze, Eignung je Slot).
Folge: „Stammspieler“ mit 0–13 % der Minuten.

Änderungen:
- `plannedRoleOf`: Rolle nach Plan des Trainers = `resolveLineup` mit gesundem Kader (Startelf →
  Stamm/Star, erste `maxSubs` der Bank → Joker bzw. Talent, übrige → Ersatz); steigt die Rolle,
  beginnt die Messung neu.
- Zufriedenheit bleibt ≥ 62 bis zur Toleranz (85 % der Erwartung); Ersatztorwart ohne Erwartung;
  Junge bis 20 als Ersatz/Talent geduldiger.
- Trainer gibt Spielpraxis: `minutesHunger` → Vorzug auf die Bank (bis +15 % Eignung, auch im
  Co-Trainer `autoFillLineup`), beim Einwechseln (bis +10 %) und in entschiedenen Spielen.

Messung `node scripts/run-ts.mjs tests/roles-bench.ts` (stärkster, mittlerer, schwächster Verein der
1. Liga × 1975/1996/2021, je eine Saison, Aufstellung wie die KI, normale Wechsel, Verletzungen an):

| | vorher | nachher |
|---|---:|---:|
| unzufrieden (< 45) am Saisonende je Kader | 6,3 | 1,4 |
| verärgert (< 30) gesamt | 26 | 1 |
| Rolle verfehlt | 38 % | 18 % (fast nur Ersatzspieler außerhalb des Spieltagskaders, v. a. 1975 mit zwei Wechseln) |
| Wechselwunsch wegen der Rolle | 10 | 0 |
| Stammspieler Ø Minutenanteil (Erwartung 62 %) | 78 % (12 verfehlt) | 89 % (1 verfehlt) |

Mit dem Co-Trainer (`LINEUP=coach`, `autoFillLineup` vor jedem Spieltag): unzufrieden 1,4 je Kader, verärgert 0, Rolle verfehlt 18 %, Wechselwunsch 1 (vorher 2,3 je Kader ohne Spielpraxis-Vorzug in `autoFillLineup`).

## 5. Wie viel spielen Ersatzspieler wirklich? (Kalibrierung 11/2026)

Wunsch Pascal: Ersatzspieler sollen realistisch viel Spielzeit erwarten, wie in echt; wer außerhalb des
Spieltagskaders steht, erwartet wenig.

### Quellen
- CIES Football Observatory, Weekly Post 321 (18.01.2021, 72 Ligen, Saison 2020/21 bis 11.01.):
  Anteil der Ligaminuten der elf meisteingesetzten Spieler je Verein – Big 5 zwischen 58 % (Paris)
  und 87 % (Aston Villa); Bayern 73 %, Liverpool 78 %, Real Madrid 75 %, Bundesliga 61–82 %.
  https://football-observatory.com/IMG/sites/b5wp/2020/wp321/en/
- CIES, Big-5 Weekly Post (14.01.2014, Saison 2013/14): Vereine auf dem Podium 77,6 %, Abstiegsplätze
  71,9 %; Spitze Mönchengladbach 88,6 %. https://www.cies.ch/en/cies/news/news/article/new-big-5-weekly-post-on-player-turnover-n58/
- CIES Weekly Post 191 (2016/17, 27 Ligen): Höchstwert Chelsea 85,5 %, Manchester United 62,8 %.
  https://football-observatory.com/IMG/sites/b5wp/2016/191/en/
- Analyse der Einwechslungen bei WM/EM (Biology of Sport 2024, PMC11167463): 2,87 Einwechslungen je
  Mannschaft und Spiel bei drei, 4,26 bei fünf Wechseln; Ø Minute 69,2 bzw. 70,6; Einwechselspieler
  ≈ 9–10 % der Spielzeit; Ligue 1: Ø 23–25 Minuten je Einwechslung. https://pmc.ncbi.nlm.nih.gov/articles/PMC11167463
- Opta/The Analyst (2024): Premier League 7,9 Einwechslungen je Spiel (beide Mannschaften) 2023/24,
  4,2 im Jahr 1999/2000; Ø 26:18 Minuten je Einwechselspieler inkl. Nachspielzeit.
  https://theanalyst.com/articles/substitutes-more-important-than-ever-in-premier-league
- Auswechselregeln: 1 (1958), 2 (1988; in der Bundesliga seit den 1960ern zwei), 3 (1995), bis zu 5 (2020, fest 2022).
  https://en.wikipedia.org/wiki/Substitute_(association_football)

### Ableitung
- Stammelf: die elf meisteingesetzten Spieler bestreiten 70–78 % aller Minuten → ein Stammspieler
  ≈ 75 % seiner möglichen Minuten (verletzte Spiele zählen im Spiel nicht mit) → **62 %** mit Toleranz
  passt, Starspieler 80 %.
- Einwechselspieler (die ersten Joker der Bank): drei Wechsel ≈ 2,9 × ≈ 24 Min. ≈ 70 Min. je Spiel auf
  ≈ 3 Joker ≈ 23 Min. ≈ **20 %**; fünf Wechsel ≈ 4,3 × 24 ≈ 100 Min. auf ≈ 5 Joker ≈ 20 Min. → **gleich**
  (vorher ×1,15). Zwei Wechsel (bis 1994/95), seltener genutzt: **12 %** (× 0,6).
- Ersatzspieler außerhalb des Spieltagskaders: spielen nur bei Ausfällen → **3 %** (≈ ein Spiel je
  Saison; bis 1994/95 2 %, ab 2020/21 3,5 %), vorher 6 %. Ohne einen Einsatz ist er „geht so“
  (Zufriedenheit ≈ 45), unzufrieden nur ehrgeizig; junge bis 20 noch geduldiger.

### Messung `node scripts/run-ts.mjs tests/roles-bench.ts` (je 3 Vereine × 1975/1996/2021, KI-Aufstellung)

| | vorher | nachher |
|---|---:|---:|
| unzufrieden (< 45) am Saisonende | 15 (1,7 je Kader) | **1** (0,1 je Kader) |
| verärgert (< 30) | 2 | 0 |
| Ø unzufrieden je Monat (1975) | 2,3–4,8 je Kader | 0–0,5 |
| Rolle verfehlt (ohne Folgen, wenn keine Zusage) | 18 % | 12 % (fast nur Ersatzspieler ohne Einsatz) |
| Wechselwunsch wegen der Rolle | 1 | 0 |
| Ø Minuten Stamm / Star / Joker / Talent / Ersatz | 90 / 95 / 27 / 24 / 8 % | 89 / 96 / 30 / 25 / 7 % |

Auffällig (nicht Teil dieser Änderung): Die Stammelf spielt in der Engine ≈ 89 % ihrer möglichen
Minuten, in echten Ligen eher 75 % – die KI rotiert weniger als echte Trainer.
