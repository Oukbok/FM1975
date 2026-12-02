# Marktwerte 2025 – echte Werte und Abgleich (12/2026)

Anlass (Wunsch Pascal): Im Test-Stand nach 50 Jahren (Frankfurt Rot ab 1975, Dezember 2025) war der
wertvollste Spieler der Welt (Stärke 91) nur ≈ 80 Mio. € wert. Echte Marktwerte 2025 zum Vergleich.

## Echte Werte (Stand Herbst/Winter 2025)

Spitze der Welt (Transfermarkt laut football365, Mitte 2025, in £ umgerechnet ≈ × 1,15 in €):
Yamal ≈ 200 Mio. €, Haaland, Mbappé, Bellingham ≈ 175–200, Vinícius ≈ 170, Saka ≈ 150, Pedri/Musiala/Wirtz ≈ 140,
Isak/Palmer/Rice ≈ 120, Rodri ≈ 110, Foden/Mac Allister/Olise/Álvarez ≈ 100, Lautaro ≈ 95, Platz 20 ≈ 90.

CIES Football Observatory (rechnerischer Ablösewert, ESPN 09.01.2026, €): Platz 1 343 Mio. (Yamal), 2 255
(Haaland), 3 201 (Mbappé), 4 153 (Bellingham), 10 130, 25 100, 50 85, 100 62. CIES liegt an der Spitze
deutlich über Transfermarkt; als Ziel gilt eher die Transfermarkt-Spitze (≈ 200 Mio. € Höchstwert).

Bundesliga (Transfermarkt via 90min, 14.10.2025): Musiala 140, Olise 130, Kane (32) 75, Adeyemi 60,
Upamecano 60, Pavlović 55, Davies 50, Uzun/Stiller/Guirassy/Kimmich 45 Mio. €.
Kaderwerte: Bayern 952, Dortmund 501, Leverkusen 427, Frankfurt 384, Leipzig 366, Stuttgart 339,
Wolfsburg 252 … Köln 106, St. Pauli 64, Heidenheim 57 Mio. € – Summe ≈ 4,65 Mrd. €.

2. Bundesliga (90min, 09.10.2025): wertvollster Spieler 6 Mio. €, mehrere 4–5 Mio.; Kaderwerte 14–45 Mio. €,
Summe ≈ 0,5 Mrd. € (≈ 1 Mio. € je Spieler).

Kaderwerte der Welt (CIES, März 2026, $): Chelsea 1,99 Mrd., Man City 1,85, Real 1,78, Barcelona 1,60,
Arsenal/PSG 1,55, Liverpool 1,20, Bayern 1,15 Mrd.

Quellen: football365.com („Twenty most valuable footballers in the world“), si.com („10 most valuable
players in the world 2025“, „most valuable squads March 2026“), espn.com (CIES Top 100, Jan. 2026),
90min.de (Marktwert-Updates Bundesliga 14.10.2025 und 2. Liga 09.10.2025).

## Zielkurve 2025 (Spielskala = EA-FC-Maßstab, Spieler im besten Alter 24–27)

| Stärke | echt (Beispiele) | Ziel |
|---|---|---|
| 91–92 | Mbappé, Haaland, Yamal ≈ 200 | 170–200 |
| 90 | Weltklasse ≈ 130–200 | ≈ 135 |
| 88 | Rice, Saka, Pedri ≈ 110–140 | ≈ 90–110 |
| 85 | Gvardiol, Bruno Guimarães ≈ 60–80 | ≈ 50 |
| 80 | guter Erstligaspieler ≈ 20–35 | ≈ 18–25 |
| 75 | Erstliga-Ergänzung ≈ 5–10 | ≈ 6 |
| 70 | 2. Liga-Spitze ≈ 2–4 | ≈ 2,3 |
| 65 | 2. Liga ≈ 0,5–1 | ≈ 0,8 |
| 60 | 3. Liga ≈ 0,2–0,4 | ≈ 0,3 |

Alte Formel (bis 11/2026): Verdopplung alle 5 Stärkepunkte, Deckel 1,3 × deutsche Rekordablöse
(2025: 70 Mio. € → höchstens ≈ 91 Mio. €). Damit war die Spitze zu flach und gestaucht, die Breite
(Stärke 60–72) dagegen zwei- bis dreimal zu teuer.

## Umsetzung

`engine/transferMarket.ts` `cappedMarketValue`: Spreizung `valueSpread` (Exponent auf den Rohwert um Stärke 80,
1 bis 1990 → 1,47 ab 2020) und Deckel `valueCeiling` (bis 1990 wie bisher, ab 2020 1,5 × Weltrekordkurve,
2025 ≈ 200 Mio. €). Vor 1990 rechnet alles wie zuvor.

## Messung (50-Jahre-Stand, Dezember 2025, alle Spieler der Welt; `tests/mv-analyze.ts`)

| | vorher | nachher | echt |
|---|---|---|---|
| Platz 1 | 88 Mio. € | 199 | ≈ 200 (TM) |
| Platz 10 | 76 | 161 | ≈ 140 (TM), 130 (CIES) |
| Platz 50 | 62 | 112 | ≈ 85 (CIES) |
| Platz 100 | 52 | 86 | ≈ 62 (CIES) |
| Platz 500 | 26 | 32 | – |
| 1. Liga Deutschland (Summe, 18 Vereine) | 4,63 Mrd. | 5,11 Mrd. | 4,65 Mrd. |
| 2. Liga Deutschland (Summe) | 1,59 Mrd. | 0,91 Mrd. | 0,5 Mrd. |

Die Ränge 10–100 liegen etwas über der Wirklichkeit, weil die Spielwelt nach 50 Jahren mehr Spieler
mit Stärke 88+ hat (64 statt ≈ 25 im EA-FC-Maßstab); je Stärke stimmt die Kurve. Die 2. Liga bleibt
etwas teuer, weil ihre Kader im Spiel stärker sind (Ø 65,7).

Zeitreihe (25-jähriger Spieler, Potenzial = Stärke, € bzw. DM):
1975/1985/1990 unverändert; 2000 Stärke 92 46 Mio. DM (vorher 32); 2010 70 Mio. € (vorher 38);
2015 103 Mio. € (vorher 49); 2020 171 Mio. € (vorher 78) – passend zu den echten Höchstwerten
(2015 ≈ 120, 2020 ≈ 180 Mio. €).
