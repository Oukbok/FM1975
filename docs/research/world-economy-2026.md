# Welt-Ökonomie: Messung (11/2026)

Wunsch Pascal: (1) Ligaansehen 100 nur bei jahrelanger Dominanz, (2) viele Investoren nach Realismus,
(3) Marke der KI-Vereine nach denselben Regeln wie die eigene, (4) Fehlentscheidungen der KI nach Stabgüte,
(5) Start 2026 realistisch ohne großen Sprung in den ersten drei Saisons.

Messtreiber außerhalb des Repos (`/home/claude/weltsim/sim.ts`, Autopilot, Realismus „Lebendige Geschichte“,
Vereine mittel). Läufe: Start 1975 (Mönchengladbach) 2 Saaten × 30 Saisons, Start 2026 (Frankfurt) 2 Saaten × 4 Saisons.

## Start 1975, 30 Saisons (Saat 1 | Saat 2)

| Größe | Saat 1 | Saat 2 |
|---|---:|---:|
| höchstes Ligaansehen in 30 Saisons | 89 | 88 |
| höchste internationale Marke eines KI-Vereins | 86 | 88 |
| Saisons mit KI-Marke ≥ 90 | 0 | 0 |
| aktive Investoren 1990 / 2000 / 2005 | 5 / 11 / 15 | 5 / 11 / 15 |
| Weltspieler ≥ 85 / ≥ 88 (2005) | 75 / 17 | 94 / 22 |

## Start 2026, 4 Saisons (Saat 1 | Saat 2)

| Saison | Spitze Stärke | ≥ 85 | ≥ 88 | Marke München Rot | Umsatz München Rot (Mio. €) | Investoren (davon England) |
|---|---|---:|---:|---:|---:|---|
| 2026 | 84/83/82 | 116 \| 113 | 26 \| 27 | 91 | – | 46 (19) |
| 2027 | 85/82/82 | 98 \| 91 | 22 \| 20 | 90 | 768 \| 783 | 51 \| 49 |
| 2028 | 86/85/84 | 105 \| 106 | 36 \| 31 | 90 \| 89 | 748 \| 851 | 57 \| 54 |
| 2029 | 86/86/85 | 109 \| 116 | 38 \| 39 | 90 \| 89 | 934 \| 847 | 63 \| 61 |

Vorher (Stand vor den Korrekturen dieses Auftrags): ≥ 85 74 → 88, ≥ 88 12 → 19–22, Spitzenvereine 82 → 86,
Marke München Rot 82 → 87–91, Umsatz 667–693 → 922–963 (+40 %, davon ≈ 90 Mio. € fehlendes Startgeld der
ersten Saison). Echt 2024/25: Bayern ≈ 850 Mio. € (DFL/Deloitte).

Korrekturen: Vereinsstärken beim späten Start auf ihr Gleichgewicht inkl. Investor- und Historie-Schub
(`game/worldStartSettle.ts`), Weltspitze nach Alter (`startTopCalibration`, Ü28 weniger, junge Spitzenspieler
mit Luft nach oben), Startmarke der Großklubs bis +55 (`seedStartBrand`), Europapokal-Startgeld schon in der
ersten Saison (`bookEuroStartFees`, game/seasonFinance.ts).

Offen: Die Zahl der Spieler ≥ 88 steigt nach dem Start 2026 noch von ≈ 26 auf ≈ 38 (Langlauf ab 1975: 2025 ≈ 25–35),
die Spitzengehälter der Heimatliga von ≈ 25 auf ≈ 35 Mio. € (Weltspitze wächst aus der Jugend nach).
