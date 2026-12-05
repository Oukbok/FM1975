# Verletzungen & Medizin

Wunsch Pascal 12/2026: echte Diagnosen mit echten Häufigkeiten, Ursachen, Behandlungen je Epoche, Rückfällen und Entscheidungen. Häufigkeit „echt wie in den Studien“ (Pascal, 5.12.2026).

## Wo liegt was
- `src/data/injuryCatalog.ts` – Katalog: je Diagnose Art (`InjuryType`), Körperteil, Häufigkeit `n` (Anzahl in der UEFA-Studie der Spitzenvereine 2001–2017), Ausfalltage [Median, Mittel], Rückfallquote %, Anteil im Spiel, Hergang, Behandlungen je Epoche (`eras`, erste = Empfehlung des Arztes; `careerEnd`, `loss`, `re`, `est` = Schätzung ohne Studie gleicher Methode). Quellenliste mit Kürzeln oben in der Datei. `eraFrequency`: Hamstring +4 %/Jahr 2001–2022, Gehirnerschütterung vor 2014 halb so oft erkannt.
- `src/engine/injuries.ts` – `pickDiagnosis` (gewichtet nach n × Epoche × Spiel/Training × Alter), `sampleDays` (Log-Normal aus Median/Mittel), `buildInjury`/`rollInjury`, `changeTreatment`, `trainingRisk` (0,47 % je Spieler und Trainingstag: 4,1/1000 h × 1,4 h × 213/260 Einheiten), `healInjury` (Rückkehr: bleibender Verlust `loss` auf Antritt/Schnelligkeit/Beweglichkeit, Karriereende `injuryCareerEnd`, Rückfall vormerken `injuryRecur` mit Wahrscheinlichkeit r/(1−r), 69 % in 60 Tagen), `dueRecurrence`, `recurWord`. `setInjuryRateScale` (Standard 1 = echt).
- Match-Engine `engine/match/actions.ts` `maybeInjury`: Diagnose + Tage mit `sim.rng` (Spielfeld weiß, ob er weiterspielt), `sim.injuryInfo`; Abgleich `MATCH_INJURY_K` → ≈ 0,45 Verletzungen je Mannschaft und Spiel. `finish.ts` baut daraus die Verletzung; `createMatchInjury(severity)` nur noch Rückfall.
- Eigenes Training `game/trainingWeek.ts` (Faktor aus Tagesbelastung `dailyInjuryRisk` in `engine/trainingPlan.ts`, 1 = Belastung 9), Belastungs-Philosophie `game/staffGame.ts`, Trainingslager, Halle, Länderspiele (4,1 % je Spieler und Spiel) – alle über `rollInjury`.
- `src/game/injuryDaily.ts` (täglich aus `game/day.ts`): KI-Training Mo–Fr (gesenkt durch ihr medizinisches Personal), Rückfälle, Meldungen des Mannschaftsarztes (ab 15 Tagen einzeln mit Diagnose/Hergang/Behandlung/Rückkehr/Rückfallgefahr; Entscheidung `verletzung_behandlung`, wenn die Epoche zwei Behandlungen kennt; kürzere montags im „Arztbericht“), „Früher zurückholen“ (`verletzung_frueh`, ab 21 Tagen, bei ≈ 25 % Rest; halbiert den Rest, Rückfall ×1,8).
- Heilen an drei Stellen (`engine/training.ts` `dailyRecovery`, `engine/weeklyTraining.ts`, Reha-Bonus in `game/day.ts`) immer über `healInjury`.
- Karriereende: `game/squads.ts` `retireChance` (auch `injury.ends` bei langen Ausfällen über den Sommer).
- Anzeige: Spielerprofil › Details (Diagnose, Behandlung, Rückkehr, Rückfallgefahr; Verlauf markiert Rückfälle). Wiki `injuries-medicine`.
- Neue Felder (alle optional, kein Umbau alter Stände nötig): `Injury.code/treat/recur/early/loss/ends/told/offer`, `InjuryRecord.code/recur`, `Player.injuryRecur/injuryCareerEnd`. Alte Verletzungen ohne `code` laufen einfach aus.

## Messung
`BAL=1 node scripts/sim.mjs 4` (Zeile `BAL Verletzungen`): 1975–1979 ≈ 39 je Verein und Saison (~40 % im Spiel, 0,42 je Mannschaft und Spiel), Schweregrade 22/22/38/17 % (Studie 17/26/38/18), Rückfälle 11–15 % (Studie 12–13 %), Kreuzband ≈ 0,4 je Verein (Studie 0,43), 2–3 Verletzte je Verein gleichzeitig. Weniger Verletzungen je Saison als die Studie (≈ 46), weil die Studienvereine ≈ 59 Spiele je Saison hatten.

## Offen
- Kein eigener Schalter für die Häufigkeit (nur Verletzungen an/aus); `setInjuryRateScale` ist vorbereitet.
- Krankheiten (Grippewelle) bleiben als Vereinsereignis (`game/clubEventsGame.ts`).
- Fitspritze/Schmerzmittel der 70er/80er, Wahl des Operateurs, Kosten von Operationen: noch nicht.
