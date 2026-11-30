# Startschulden je Startjahr (Wunsch Pascal, 11/2026)

Ziel: Wer in einem späteren Jahr beginnt, übernimmt Vereine mit ihren echten Altlasten. Umsetzung: Tabelle
`src/data/startDebts.ts` (Vereins-ID der Weltdaten → Startjahre von/bis, Betrag, Laufzeit, Begründung), beim
Anlegen eines neuen Spiels `src/game/startDebtsGame.ts` `applyStartDebts` → Kredit „Altschulden bei Spielbeginn“
in `Club.loans` mit `kind: 'start'` (Zins nach `loanInterest(jahr, verschuldet)`, Annuität über die Laufzeit,
monatlich in `serviceLoans`). Nur Vereine mit vollem Kader auf Ebene 1–2 (ab 3. Liga nicht, Wunsch Pascal);
Vereine, die beim Start nur im Hintergrund simuliert werden (z. B. ein Zweitligist bei Start in der 1. Liga),
bekommen keine Altschulden. Laufende Spielstände werden nie nachträglich belastet.

Beträge: Mio. DM bis 2001, Mio. € ab 2002; Pfund/US-Dollar zum damaligen Kurs gerundet in € umgerechnet.
„Schulden“ meint je nach Quelle Gesamtverbindlichkeiten, Nettofinanzschulden (UEFA-Benchmarking) oder
gemeldete Schulden – die Tabelle nennt die Art im Feld `note`. Alle Werte sind gerundete Größenordnungen.

## Tabelle

| Verein (Spielname) | Vorbild | Startjahre | Betrag | Art | Quelle |
|---|---|---|---|---|---|
| München Rot `muc` | FC Bayern | 1975–1978 | 4 Mio. DM | Schätzung zwischen Steuerschuld 1977 (≈ 1,2 Mio. €) und 1979 | [1] |
| München Rot `muc` | FC Bayern | 1979–1981 | 7,5 Mio. DM | Schuldenberg beim Amtsantritt des Managers (≈ 4 Mio. € bzw. ≈ 7 Mio. DM) | [1], [2] |
| Dortmund `n_dor` | Borussia Dortmund | 1983–1987 | 8 Mio. DM | drohende Insolvenz 1984 („über vier Millionen Euro“) | [3] |
| Dortmund `n_dor` | Borussia Dortmund | 2003–2007 | 130 Mio. € | Beinahe-Insolvenz 2005, Nettoschulden 2006 ≈ 150 Mio. € | [4] |
| Dortmund `n_dor` | Borussia Dortmund | 2008–2011 | 75 Mio. € | Nettoschulden 2010 ≈ 73 Mio. € | [4] |
| Gelsenkirchen `gel` | FC Schalke 04 | 2007–2012 | 250 Mio. € | Gesamtschulden 2009 ≈ 280 Mio. €, davon 136,5 Mio. € verbrieft | [5] |
| Gelsenkirchen `gel` | FC Schalke 04 | 2019–2021 | 200 Mio. € | Verbindlichkeiten 2020 ≈ 217, 2021 ≈ 184 Mio. € | [6] |
| Gelsenkirchen `gel` | FC Schalke 04 | 2022–2025 | 110 Mio. € | Verbindlichkeiten 30.6.2025 110,8 Mio. € | [7] |
| Gelsenkirchen `gel` | FC Schalke 04 | 2026–2027 | 98 Mio. € | Verbindlichkeiten 30.6.2026 97,9 Mio. € | [7] |
| Leeds `eng-leeds` | Leeds United | 2002–2004 | 155 Mio. € | ≈ 100–119 Mio. £ Schulden | [8] |
| Manchester Rot `eng-manchester-rot` | Manchester United | 2005–2012 | 950 Mio. € | Übernahme-Kredite ≈ 374 Mio. £ + Anleihen 275 Mio. £ | [9] |
| Manchester Rot `eng-manchester-rot` | Manchester United | 2013–2027 | 560 Mio. € | Nettoschulden 2016: 561 Mio. € | [10] |
| Liverpool Rot `eng-liverpool-rot` | FC Liverpool | 2014–2017 | 270 Mio. € | Nettoschulden 2016: 272 Mio. € | [10] |
| Newcastle `eng-newcastle` | Newcastle United | 2014–2017 | 180 Mio. € | Nettoschulden 2016: 179 Mio. € | [10] |
| Sunderland `eng-sunderland` | AFC Sunderland | 2014–2017 | 180 Mio. € | Nettoschulden 2016: 180 Mio. € | [10] |
| Valencia `esp-valencia` | FC Valencia | 2007–2009 | 500 Mio. € | Schulden Juni 2008: 502 Mio. € (Stadionneubau) | [11] |
| Valencia `esp-valencia` | FC Valencia | 2010–2012 | 360 Mio. € | ≈ 500 Mio. US-$ (2012) | [12] |
| Valencia `esp-valencia` | FC Valencia | 2014–2017 | 240 Mio. € | Nettoschulden 2016: 242 Mio. € | [10] |
| Madrid Rot-Weiß `esp-madrid-rot-weiss` | Atlético Madrid | 2010–2012 | 490 Mio. € | ≈ 675 Mio. US-$ inkl. Steuerschulden (2012) | [12] |
| Madrid Rot-Weiß `esp-madrid-rot-weiss` | Atlético Madrid | 2014–2017 | 270 Mio. € | Nettoschulden 2016: 271 Mio. € | [10] |
| Madrid Weiß `esp-madrid-weiss` | Real Madrid | 2010–2012 | 560 Mio. € | ≈ 773 Mio. US-$ (2012) | [12] |
| Barcelona `esp-barcelona` | FC Barcelona | 2010–2012 | 550 Mio. € | ≈ 756 Mio. US-$ (2012) | [12] |
| Barcelona `esp-barcelona` | FC Barcelona | 2021–2024 | 1.350 Mio. € | Schulden und Verpflichtungen März 2021 (Nettofinanzschulden 673 Mio. €) | [13] |
| Rom Himmelblau `ita-rom-himmelblau` | Lazio Rom | 2003 | 470 Mio. € | Schulden 30.6.2003 ≈ 471 Mio. € | [14] |
| Rom Himmelblau `ita-rom-himmelblau` | Lazio Rom | 2004–2006 | 350 Mio. € | Schulden 30.6.2004 ≈ 350 Mio. €, Steuerschuld 108,8 Mio. € in 23 Raten | [14] |
| Mailand Blau-Schwarz `ita-mailand-blau-schwarz` | Inter | 2014–2017 | 300 Mio. € | Nettoschulden 2016: 303 Mio. € | [10] |
| Turin Schwarz-Weiß `ita-turin-schwarz-weiss` | Juventus | 2014–2017 | 280 Mio. € | Nettoschulden 2016: 283 Mio. € | [10] |
| Rom Rot-Gelb `ita-rom-rot-gelb` | AS Rom | 2014–2017 | 255 Mio. € | Nettoschulden 2016: 255 Mio. € | [10] |
| Mailand Rot-Schwarz `ita-mailand-rot-schwarz` | AC Mailand | 2014–2017 | 210 Mio. € | Nettoschulden 2016: 210 Mio. € | [10] |
| Lyon `fra-lyon` | Olympique Lyon | 2014–2017 | 255 Mio. € | Nettoschulden 2016: 254 Mio. € (Stadionneubau) | [10] |
| Paris `fra-paris` | Paris Saint-Germain | 2014–2017 | 165 Mio. € | Nettoschulden 2016: 167 Mio. € | [10] |

## Lücken (bewusst nicht eingetragen)

- **1975/1985/1995 außerhalb Deutschlands:** keine belastbaren Einzelwerte gefunden – für diese Startjahre gibt es im Ausland keine Altschulden.
- **Deutschland 1990er:** Für Dynamo Dresden (Lizenzentzug 1995) und Eintracht Frankfurt (Lizenzprobleme 2002) nennen die Quellen keine Beträge.
- **Leicht zu vermutende, aber nicht belegte Fälle** (Kaiserslautern 2003, Hertha BSC 2009/2024, Hamburger SV 2014–2019, Parma 2003/2015, Real Madrid 2000, Arsenal/Tottenham nach den Stadionneubauten): nicht eingetragen, bis eine Quelle mit Betrag vorliegt. Neue Einträge = eine Zeile in `START_DEBTS`.
- Abweichung Spiel ↔ Wirklichkeit: Im Spiel ist die Schuld ein einziger Bankkredit mit Annuität; echte Vereine haben Anleihen, Stadiongesellschaften, gestundete Gehälter und Steuerschulden mit eigenen Bedingungen.

## Quellen

1. WEB.DE, „FC Bayern München drohte 1972 und 1976 die Pleite“ (31.3.2020): Steuerschuld 1977 ≈ 1,2 Mio. €, Schulden 1979 ≈ 4 Mio. €. https://web.de/magazine/sport/fussball/bundesliga/fc-bayern-muenchen-drohte-1972-1976-pleite-34558924
2. bundesliga.com, „Uli Hoeneß: The man who made Bayern Munich a global superpower“: Umsatz 1979 ≈ 12 Mio. DM, Schulden ≈ 7 Mio. DM. https://www.bundesliga.com/en/bundesliga/news/uli-hoeness-the-man-who-made-bayern-munich-a-global-superpower-6640
3. bvb.de, Vereinsgeschichte „1979 – Turning Point“: Notvorstand wegen Schulden von über vier Millionen Euro (1984). https://www.bvb.de/de/en/borussia-dortmund/history/decades/1979.html
4. Swiss Ramble, „Borussia Dortmund’s Road To Recovery“ (10/2010): Nettoschulden 2006 ≈ 150 Mio. €, 2010 ≈ 73 Mio. €. https://swissramble.blogspot.com/2010/10/borussia-dortmunds-road-to-recovery.html
5. Abendzeitung München, „Schalke kreiselt am Abgrund“ (25.10.2009): 280 Mio. € Gesamtschulden, 136,5 Mio. € verbrieft. https://www.abendzeitung-muenchen.de/sport/fussball/schalke-kreiselt-am-abgrund-art-106053
6. 90min.de, „Schalke-Geschäftszahlen 2021“: Verbindlichkeiten 2020 ≈ 217 Mio. €, 2021 183,5 Mio. €; Umsatz 174,7 bzw. 167,1 Mio. €. https://www.90min.de/posts/schalke-geschaftszahlen-2021-umsatz-verbindlichkeiten
7. Volksstimme, „Schalke senkt Verbindlichkeiten unter 100 Millionen Euro“ (30.10.2026): 110,8 → 97,9 Mio. €. https://www.volksstimme.de/panorama/schalke-senkt-verbindlichkeiten-unter-100-millionen-euro-4347666
8. Wikipedia, „Doing a Leeds“: Schulden bis ≈ 119 Mio. £. https://en.wikipedia.org/wiki/Doing_a_Leeds
9. NZ Herald, „Man U debt could end up being an own goal“ (2005): Kredite ≈ 374 Mio. £, Anleihen 275 Mio. £. https://nzherald.co.nz/business/man-u-debt-could-end-up-being-an-own-goal/7B6VD6K6O772ZX3I2FJEV3VM7A
10. FourFourTwo, „Ranked: 15 European clubs with the most debt“ (UEFA Club Licensing Benchmarking Report, Geschäftsjahr 2016, Nettoschulden). https://www.fourfourtwo.com/gallery/ranked-15-european-clubs-most-debt
11. World Soccer Talk, „Valencia fans pitch in to help right the club’s woes“ (8/2009): 502 Mio. € (Juni 2008). https://worldsoccertalk.com/2009/08/27/valencia-fans-pitch-in-to-help-right-the-clubs-woes/
12. Al Jazeera, „Spanish league hit by debt crisis“ (18.4.2012): Real Madrid 773, Barcelona 756, Atlético 675, Valencia 500 Mio. US-$. https://www.aljazeera.com/amp/sports/2012/4/18/spanish-league-hit-by-debt-crisis
13. FC Barcelona, „Due diligence reveals liabilities of 1.35 billion euros in March 2021“. https://www.fcbarcelona.com/en/news/2283793/due-diligence-reveals-liabilities-of-135-billion-euros-in-march-2021-and-increases-by-61-in-payroll-in-3-years-56-in-administrative-costs-and-600-in-financial-costs
14. Calcio e Finanza, „I 20 anni di Lotito alla Lazio“ (17.7.2024): Schulden 471 → 350 Mio. € (2003/04), Steuervergleich 108,8 Mio. € in 23 Raten. https://www.calcioefinanza.it/2024/07/17/quanto-ha-speso-lotito-lazio-bilanci-mercato-plusvalenze/
