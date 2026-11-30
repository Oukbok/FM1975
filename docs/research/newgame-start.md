# Neuer Spielstart – Messung Simulationstiefe (Stand 30.11.2026)

Frage (Wunsch Pascal): Braucht der Spielstart einen Schritt „Simulationstiefe“, weil die volle Simulation aller
Länder schwache Rechner überfordert?

## Messung
`DRILL=worldLiveDaily,advanceWorldSeason SIZES=99 node scripts/run-ts.mjs tests/perf-bench.ts 3`
(Start 1975, Mönchengladbach, 2-Kern-Rechner mit 3–5 parallelen Läufen anderer Agenten – Wanduhr-Werte sind
deshalb eher zu hoch).

| Kennzahl | 1975/76 | 1976/77 | 1977/78 |
|---|---|---|---|
| Tag Ø (Wanduhr) | 38,7 ms | 23,1 ms | 20,9 ms |
| Tag p95 | 177 ms | 77 ms | 75 ms |
| langsamster Tag | 415 ms | 474 ms | 331 ms |
| Saisonwechsel | 1355 ms | 1646 ms | 1453 ms |
| CPU je Saison inkl. Wechsel | 18,8 s | 16,3 s | 13,8 s |

Anteil der Auslandsligen (alle Länder Spieltag für Spieltag, `worldLiveDaily`): **≈ 200–350 ms je Saison**
(≈ 1 ms je Tag, davon Landespokale 111 ms, Auf-/Abstieg 91 ms, Spieltage selbst 18 ms); Saisonwechsel der
Hintergrundwelt `advanceWorldSeason` ≈ 26 ms. Den Großteil kosten die eigene Liga (Match-Engine, Kader, Training,
Nationalteams) – also Dinge, die eine Simulationstiefe gar nicht abschalten würde. Langzeitwerte über 60 Saisons:
`docs/research/performance.md` (CPU ≈ 6–7 s je Saison).

## Entscheidung
Kein Schritt „Simulationstiefe“. Ein Tag braucht im Mittel 20–40 ms bei einem Zeitlauf von 800 ms je Tag; selbst
ein viermal langsamerer Rechner bleibt im Mittel bei ≈ 0,1 s je Tag, nur einzelne Tage (Saisonwechsel, Bewertungen)
dauern dort 1–2 s. Die Auslandsligen abzuschalten spart höchstens ≈ 2 % der Rechenzeit – der Schritt würde den Start
verlängern, ohne spürbar zu helfen. Steam-Builds: falls Schwächen auftauchen, zuerst die Match-Engine der eigenen
Liga und `processDayEvents` ansehen (siehe performance.md).
