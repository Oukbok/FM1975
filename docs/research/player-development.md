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

Faktor auf Angriff/Kontrolle/Abwehr: ab 65 linear bis +4 % (90), 35–65 neutral, unter 35 bis −6 % (10).
Messung `MODE=mood node scripts/matchbench.mjs 2500` (Verein aus dem Ligamittelfeld 1995, Gegner fest
auf 55): siehe Tabelle unten.

| Teamstimmung | Faktor | Punkte/Spiel | Tordifferenz |
|---:|---:|---:|---:|
| 10 | 0,940 | 1,28 (−0,01) | −0,13 |
| 25 | 0,976 | 1,29 (±0) | −0,13 |
| 40–55 | 1,000 | 1,29 | −0,11 |
| 70 | 1,008 | 1,32 (+0,02) | −0,09 |
| 80 | 1,024 | 1,32 (+0,03) | −0,09 |
| 95 | 1,040 | 1,33 (+0,04) | −0,06 |

Die Wirkung bleibt bewusst klein: Siege heben die Stimmung (KI-Vereine 39–81 aus ihrer Form), die
Stimmung hebt die Leistung – ohne Serien zu erzwingen. Der Malus wirkt in der Engine schwächer als der
Bonus (Tordifferenz −0,02 bei 10); stärker wäre ein Stellwert in `MOOD_MALUS_MAX`.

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
