# Finanzen je Startjahr und langfristiges Wachstum (Wunsch Pascal, 11/2026)

Aufträge: (1) Finanzen beim Start in späteren Jahren an echten Größen prüfen und korrigieren („ab 2025 etwa 3× zu hoch“),
(2) ein über Jahrzehnte erfolgreich geführter Verein soll erkennbar mehr verdienen als derselbe Verein bei spätem Start,
die KI-Vereine bleiben vergleichbar, kein Schneeball, (3) Startschulden wie in der Wirklichkeit (`docs/research/schulden.md`).

Messwerkzeuge: `node scripts/run-ts.mjs tests/finstart-probe.ts [jahre] [verein|t2:n|t3:n]` (neues Spiel je Startjahr,
eine Saison, Erlöse der 1. Liga ohne Transfers, `ROWS=1` je Verein mit Strahlkraft) und `CLUB=muc FIN=1 node scripts/sim.mjs 51`
(Zeilen `LEGACY`, `TOP`, `Liga-Umsatz`). Test `npm run test:finstart`.

## Wirklichkeit (je Verein der 1. Liga, ohne Transfererlöse)

| Saison | Liga | Median | Spitze | Quelle |
|---|---|---|---|---|
| 1975/76 | – | ≈ 4,5 Mio. DM | ≈ 9 Mio. DM | Modellbasis `finances-research-1975.md`; Bayern 1979 ≈ 12 Mio. DM [B1] |
| 1985/86 | ≈ 200–300 Mio. DM | ≈ 10–13 Mio. DM | ≈ 20–30 Mio. DM | Schätzung zwischen 1979 und dem TV-Sprung 1988 [B2] |
| 1995/96 | ≈ 650–870 Mio. DM | ≈ 30–40 Mio. DM | ≈ 100–150 Mio. DM | grobe Größenordnung (keine DFL-Reihe) |
| 2004/05 | 1. + 2. Liga 1,52 Mrd. € | ≈ 50–55 Mio. € | Bayern 189,5 Mio. € | HWWI Policy Report Nr. 2 [B3] |
| 2014/15 | ≈ 2,3 Mrd. € | ≈ 95 Mio. € | Bayern ≈ 475 Mio. € | DFL-Report 2016 (Größenordnung) |
| 2024/25 | 4,25 Mrd. € (5,12 inkl. Transfers) | ≈ 165 Mio. € | Bayern ≈ 850 Mio. € | DFL-Wirtschaftsreport 2025 [B4] |

DFL 2024/25 je Erlösart (18 Bundesligisten): Spielerlöse 599 Mio. € (≈ 43 € je Zuschauer), Werbung 1.146, Medien 1.703,
Merchandising 285, Sonstige 517, Transfers 873 Mio. € [B4].

## Befund vorher (Messung 29.11.2026, Seed fest)

| Start | Median | Spitze | Spieltag je Zuschauer | Spieltag Median | Fanartikel Median | Startkasse Median |
|---|---|---|---|---|---|---|
| 1975 | 4,5 Mio. DM | 8,6 | 9,6 DM | 3,2 | 0,1 | 2,3 Mio. DM (Saisonende) |
| 1985 | 10,5 | 21,8 | 20,3 DM | 6,7 | 0,2 | |
| 1995 | 46,7 | 92,9 | 44,0 DM | 24,5 | 1,7 | |
| 2005 | 79,0 Mio. € | 152,8 | 46,4 € | 33,9 | 3,7 | |
| 2015 | 151,1 | 307,0 | 63,4 € | 53,4 | 9,2 | |
| 2025 | 225,8 | 512,5 | 94,2 € | 61,6 | 17,8 | ≈ 70 Mio. € Start, 83 Saisonende |

Ursache des „3× zu hoch“: Der **Spieltagserlös der KI-Vereine** lag ab den 1980ern beim Zwei- bis Dreifachen (Mittelfeld-Erstligist
2025 ≈ 4 Mio. € je Heimspiel, 85–95 € je Zuschauer – die Richtpreise waren Tageskassenpreise ohne Dauerkarten-Rabatt, dazu doppelt
so viele Business-Plätze wie in echten Arenen). Dazu Fanartikel ≈ 2,5× und eine Startkasse von 60–90 Mio. € je Erstligist.

## Änderungen

1. **Spieltagspreise** (`PRICE_ANCHORS`, data/seatingCatalog.ts) ab 1980 = Durchschnittserlös je Platz inkl. Dauerkarten
   (2024: Steh 8,50 €, Sitz 16, Tribüne 23, Business 160, Loge 4.600 € je Spiel); Business-Markt `vipPool` 4.200 → 2.600 × Größe.
2. **Fanartikel** wachsen mit 30 % statt 55 % der Vermarktung (`MERCH_GROWTH`).
3. **Startguthaben** × `startCashShare` (1975–1980 voll, 2010+ 45 %).
4. **Bezüge zum Saisonstart** (`game.finRef`): Sponsoren-Zugkraft gegen die Reichweite des Median-KI-Erstligisten, Markenfaktor
   gegen dessen Markenverhältnis – Marken vieler KI-Vereine laufen über Jahrzehnte auf 100/100/100; vorher lag der Median-Erstligist 2025
   in einem 1975 begonnenen Spiel bei Sponsoring/Fanartikeln beim Doppelten. Zugkraft höchstens 6-fach (vorher 9).
5. **Strahlkraft** (engine/clubLegacy.ts): Erbe aus Endplätzen und Titeln (Abklingen 0,95/Jahr, vor Spielbeginn × 0,6),
   Faktor 0,8–1,8 relativ zum Median der eigenen Ebene; wirkt voll auf Zuschauerpotenzial und Hospitality-Markt, als Wurzel auf
   Markenfaktor, Sponsoren-Zugkraft und Fanartikel (doppelt über Markenfaktor).
6. **Startschulden** (data/startDebts.ts, Kredit `kind: 'start'`).

## Nachher: Start je Jahr (eine Saison, Verein mgl, Seed fest)

| Start | Median (Soll) | Spitze (Soll) | min | Spieltag je Zuschauer | Spieltag Median | Fanartikel Median | Kasse Median Saisonende |
|---|---|---|---|---|---|---|---|
| 1975 | 4,5 Mio. DM (4,5) | 8,5 (9) | 2,9 | 9,6 DM | 3,2 | 0,1 | 2,3 |
| 1985 | 9,3 (10–13) | 17,6 (20–30) | 4,3 | 16,7 DM | 5,4 | 0,2 | 1,7 |
| 1995 | 38,3 (30–40) | 67,4 (100–150) | 18,2 | 26,7 DM | 15,1 | 1,2 | 12,7 |
| 2005 | 56,7 Mio. € (50–55) | 119,0 (190) | 28,9 | 26,4 € | 17,9 | 2,4 | 23,0 |
| 2015 | 111,7 (95) | 249,5 (475) | 52,3 | 32,9 € | 27,5 | 5,7 | 45,8 |
| 2025 | 185,3 (165) | 428,5 (850) | 102,4 | 48,5 € (43) | 31,8 | 13,2 | 36,3 |

Mediane jetzt höchstens ≈ 15–20 % über der Wirklichkeit (vorher bis + 55 %), Spieltag je Zuschauer ≈ Wirklichkeit. Die Spitze liegt
bei spätem Start bewusst unter dem echten Rekordmeister: Dessen Vorsprung ist das Ergebnis von fünf Jahrzehnten Erfolg – im Spiel
die Strahlkraft, die bei spätem Start nur zu 60 % aus der Historie übernommen wird (München Rot 2025: ×1,44).

2. Liga 2025 (Verein `t2:3`, vorher): Median 37 Mio. € (Wirklichkeit ≈ 40–50), 3. Liga 2025: 13,8 (≈ 14) – unverändert in der
Größenordnung. Offener Punkt der Gehälter (nicht dieser Auftrag, `engine/wageModel.ts`): Personalkosten/Umsatz 3. Liga 2025 ≈ 1,8.

## Langfristiges Wachstum: 1975–2025 mit München Rot (Autopilot, 33 Titel) gegen Start 2025

`CLUB=muc FIN=1 node scripts/sim.mjs 51` (eigener Verein im Autopiloten, 40 Meistertitel in 51 Saisons) gegen ein neues Spiel 2025 mit
demselben Verein (`START=2025`, Probe oben). Beträge in Mio. € (vor 2002 Mio. DM), Liga = Vorsaison der 1. Liga laut Sim-Bericht.

| Saison | Liga Median | Liga min | eigener Verein (Strahlkraft) | stärkste KI-Vereine (Strahlkraft) |
|---|---|---|---|---|
| 1985 | 8,5 Mio. DM | 5,0 | 25,1 (×1,69) | KÖR 12,2 (×1,21), HAB 11,5 |
| 1995 | 28,0 Mio. DM | 21,1 | 105,2 (×1,80) | MGL 52,5 (×1,29), HAB 52,2 |
| 2005 | 50,2 | 28,8 | 224,2 (×1,80) | MGL 181,4 (×1,47), FRR 123,3 (×1,27) |
| 2015 | 94,7 | 73,0 | 563,6 (×1,80) | FRR 446,6 (×1,43), MGL 407,4 (×1,49) |
| 2024/25 | 189,8 | 114,4 | 889,5 (×1,80) | FRR 1.023,5 (×1,53), MGL 891,8 (×1,53) |
| 2025/26 | 235,0 | 102,5 | 1.045,9 (×1,80) | FRR 980,8 (×1,56), MGL 848,3 (×1,52) |
| **Start 2025** (Probe) | 185,3 | 102,4 | München Rot 428,5 (×1,44) | Leverkusen 385,7 (×1,14), Frankfurt Rot 342,7 |

Ergebnis:
- **Langfristiger Erfolg lohnt sich deutlich:** München Rot verdient 2025 nach 50 Jahren an der Spitze ≈ 1,0 Mrd. € gegenüber ≈ 430 Mio. €
  beim Start 2025 (Sponsoring ≈ 450 statt ≈ 150, Fanartikel ≈ 195 statt ≈ 50, Europapokal-Prämien). Die Strahlkraft ist bei 1,8 gedeckelt,
  der Abstand entsteht aus Marke (100/100/100), Strahlkraft und den Europapokal-Einnahmen eines Dauersiegers.
- **KI-Vereine bleiben vergleichbar:** Der Median der 1. Liga liegt 2024/25–2025/26 bei 190–235 Mio. € (Start 2025: 185), das Minimum bei 102–114
  (Start 2025: 102). Vorher (ohne Bezug der Marken auf den Ligamedian) lag der Median im Langlauf beim 1,4- bis 1,7-Fachen.
- **Ausreißer nach Leistung:** Zwei KI-Vereine, die über Jahrzehnte oben mitspielen (Frankfurt Rot, Gladbach-Vorbild), erreichen im
  Langlauf ebenfalls 0,85–1,0 Mrd. € – nur der eigene Verein mit 40 Titeln liegt dauerhaft vorn.
- **Kein Schneeball:** Strahlkraft relativ zur Ebene, höchstens ×1,8; Erbe klingt ab (Halbwertszeit ≈ 13,5 Jahre).

Offene Punkte:
- Die Marken mehrerer KI-Vereine laufen über Jahrzehnte auf 100/100/100 (internationale Bekanntheit aus Europapokal-Punkten), dadurch
  verdienen im Langlauf drei Vereine fast eine Milliarde, beim Start 2025 nur einer gut 400 Mio. €. Ein stärkerer Verfall der
  internationalen Marke (engine/clubBrand.ts `updateBrand`) würde die Spitze entzerren – bewusst nicht geändert (Balance aller Epochen).
- Spitze beim späten Start: Weltdaten leiten Ruf und Stadiongröße nur aus der Vorsaison ab (game/worldCompose.ts) – Mainz-Vorbild
  hat 2025 Ruf 82 und 56.000 Plätze. Eine historische Größe je Verein würde die Spitze beim späten Start realistischer machen.
- Mediane 2015/2025 noch ≈ 15–20 % über der Wirklichkeit (vor allem Werbung der Mittelfeldvereine).
- Personalquote 3. Liga 2025 ≈ 1,8 (Gehälter-Agent).

## Quellen

- [B1] bundesliga.com, „Uli Hoeneß: The man who made Bayern Munich a global superpower“ (Umsatz 1979 ≈ 12 Mio. DM).
- [B2] bpb, „Geld und Spiele“: TV-Rechte 1988 erstmals 40 Mio. DM, 1999/2000 320 Mio. DM. https://www.bpb.de/izpb/8782/geld-und-spiele
- [B3] HWWI Policy Report Nr. 2: 1. + 2. Bundesliga 2004/05 1,52 Mrd. €, FC Bayern 189,5 Mio. €. https://epub.sub.uni-hamburg.de/epub/volltexte/2012/17017/pdf/HWWI_Policy_Report_Nr_2.pdf
- [B4] DFL Economic Report 24/25, Gewinn-und-Verlust-Rechnung Bundesliga. https://report.bundesliga.de/2425/en/economic-report/economic-figures/bundesliga/income-statement.html ; bundesliga.com, Rekordumsatz 2024/25. https://www.bundesliga.com/de/bundesliga/news/bundesliga-saison-2024-25-dfl-milliarden-umsatz-rekord-35757
