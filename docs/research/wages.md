# Gehaltsstruktur über die Epochen (Spielergehälter 1975–2025+)

Wunsch Pascal: „Aktuell scheinen Topspieler zu wenig zu verdienen. Bei einem Spielstand von 2025 haben
Topspieler im Durchschnitt nur 10–15 Mio. Euro verdient, wenngleich das deutlich über 20 Millionen sein
sollten.“ Zur Verteilung der Stars: „Keine Grenze, das soll automatisch durch realistische Gehälter
passieren. Wenn ein Verein sich aber mehr als 4 Topspieler leisten kann, ist das eben so. Dadurch sparen die
anderen Vereine mehr Geld und können kurz darauf mehr Gehalt bieten.“

Code: `src/engine/wageModel.ts` (Kurve, Ruhm, KI-Verteilung, Gehaltsspielraum), Anbindung
`engine/clubEconomy.ts` `runAiEconomy`, `game/aiClubs.ts` `aiCanPay`, `game/aiStarMarket.ts`,
`game/worldPool.ts` `worldPlayerWage`. Messung `tests/simWages.ts` (`WAGES=1 node scripts/sim.mjs 50`)
und `tests/wage-probe.ts` (Spielstand).

## 1. Richtwerte (Recherche)

Alle Beträge brutto im Jahr. Gehaltszahlen sind fast nie amtlich – es sind Presse-/Datenbank-Schätzungen;
Ligasummen (DFL) sind belastbar.

| Zeit | Stars (Bundesliga) | Breite / Durchschnitt | Ligasumme / Verein | Quellen |
|---|---|---|---|---|
| 1975 | Beckenbauer ≈ 350 Tsd., G. Müller ≈ 250 Tsd., Netzer ≈ 150 Tsd. DM | Jahresgrundgehalt 50–100 Tsd. DM, Prämien + 15–20 % | Erstligist ≈ 4,5 Mio. DM Umsatz | [1], [2], finances-research-1975.md |
| 1980er | Völler ≈ 550 Tsd., Augenthaler ≈ 300 Tsd. DM; Stars 0,3–0,55 Mio. DM | – | – | [1], finances-research-1980-today.md |
| 1990er | Matthäus/Effenberg ≈ 4 Mio., Möller ≈ 3,5 Mio. DM (Spitzenwerte Ende der 1990er, nach Bosman) | – | Personal je Verein 1995/96 ≈ 18 Mio. DM, 1999/2000 ≈ 40 Mio. DM | [1], [3] |
| 2000er | Ballack ≈ 6,5 Mio. €, Nowotny ≈ 3,5 Mio. €, Kuranyi ≈ 2,6 Mio. € | – | – | [1] |
| 2010 | Schweinsteiger/Lahm 2012 ≈ 10 Mio. € | Ø ≈ 1,5 Mio. € | Personal Spielbetrieb 2007/08 627 Mio. €, 2010/11 781 Mio. € (Quote 40 % vom Gesamterlös) | [1], [4] |
| 2025 | Kane ≈ 25 Mio. €; Bestverdiener der übrigen Vereine: Dortmund 11, Leipzig 10, Freiburg 7,6, Leverkusen 6, Frankfurt 3,5, kleine Vereine 1–2,6 Mio. € | Ø ≈ 1,5–2 Mio. € (Schätzung) | Personal Spielbetrieb 2024/25 1,72 Mrd. € = 33,6 % des Gesamterlöses (inkl. Transfers); Ø je Verein Spitze (6) 184 Mio., Mitte 67 Mio., Keller 36 Mio. € | [5], [6], [7] |
| 2025 Welt | Feld-Einkommen (Gehalt + Prämien): Mbappé ≈ 70, Haaland ≈ 60, Vinícius ≈ 40, Salah ≈ 35, Yamal ≈ 33, Bellingham ≈ 29 Mio. US-$ (Saudi-Arabien deutlich darüber) | – | – | [8] |

Folgerungen fürs Spiel:
- Die **Spitze wächst viel schneller als die Breite**: vom Stammspieler 1975 (≈ 75 Tsd. DM) zum Stammspieler
  heute (≈ 1–2 Mio. €) etwa × 30–50 nominal, vom Star (≈ 300 Tsd. DM) zum Star (≈ 20–25 Mio. €) etwa × 130–160.
  Der Markt insgesamt (Erlöse, `economyScale`) wuchs etwa × 100. Eine einzige Kurve für alle Epochen (bisher:
  alle 11 Stärkepunkte doppelt so viel) gibt das nicht her.
- Die Spitze ist **ein Vereinsthema**: Außer beim reichsten Verein verdient kaum ein Bundesligaspieler mehr als
  10–12 Mio. €; ein reicher Verein zahlt auch der Breite das Zwei- bis Dreifache des Marktes.
- Weltstars liegen bei den reichsten Vereinen Europas bei 30–60 Mio. € brutto.

## 2. Modell

**Marktgehalt** `wageForOverall(stärke, jahr)` (1975-Basis, DM/Woche; Buchung/Anzeige × `economyScale`):
- unter Stärke 72 wie bisher alle 11 Punkte doppelt so viel,
- darüber alle `d(jahr)` Punkte doppelt: 1975 9,5 · 1985 8,6 · 1995 7,2 · 2005 6,3 · 2015 5,9 · 2025 5,6 · ab 2040 5,4
  (Bosman, TV-Boom, Weltstars),
- normiert auf einen typischen Erstliga-Kader (`REF_SQUAD`): Die Gehaltssumme eines Kaders bleibt wie mit der
  alten Kurve – die Spitze verdient mehr, die Breite weniger, die Finanzen (Einnahmen-Niveau, Gehaltsquote) bleiben.

Marktgehalt eines durchschnittlichen Erstligisten (Jahr, ohne Ruhm/Vereinskraft):

| Stärke | 1975 (DM) | 1990 (DM) | 2000 (DM) | 2010 (€) | 2025 (€) |
|---|---|---|---|---|---|
| 65 | 44 Tsd. | 169 Tsd. | 0,55 Mio. | 0,51 Mio. | 1,7 Mio. |
| 72 | 69 Tsd. | 263 Tsd. | 0,86 Mio. | 0,80 Mio. | 2,7 Mio. |
| 80 | 123 Tsd. | 530 Tsd. | 1,95 Mio. | 1,98 Mio. | 7,3 Mio. |
| 85 | 178 Tsd. | 822 Tsd. | 3,3 Mio. | 3,5 Mio. | 13,5 Mio. |
| 90 | 256 Tsd. | 1,27 Mio. | 5,5 Mio. | 6,2 Mio. | 25 Mio. |
| 92 | 296 Tsd. | 1,52 Mio. | 6,7 Mio. | 7,7 Mio. | 32 Mio. |

(Das allgemeine Erlösniveau `economyScale` ist unverändert; in einem Spiel mit Start 2025 liegen die Umsätze
deutlich über der Wirklichkeit, siehe Abschnitt 4.)

**Ruhm** `fameFactor`: aktive Nationalspieler (Länderspiele) und der Turnier-Schub bringen bis zu + 15 %
(Vermarktung, Bildrechte), 1975 zu 40 %, ab 2005 voll.

**Käufer**: Liga-Ebene (`clubWageLevel`, unverändert), Reiz und Größe des Vereins (`wageDemand`, unverändert),
bei KI-Vereinen der Haushalt (unten). **Weltspieler** (Vereine ohne vollen Kader): Marktgehalt × Gehaltsniveau des
Vereins `worldClubPay` (Stärke 78 = 1, je 11 Punkte doppelt, 0,5–1,6; unterklassig das Niveau der Ebene) – Spalte
Gehalt im Transfermarkt/Spielerpool und Gehalt eines zur Verhandlung angelegten Weltspielers.

**KI-Haushalt** (`runAiEconomy` → `allocateAiWages`, zum Saisonstart):
- Rahmen wie bisher = Umsatz × Personalquote (minus Stab); neu als `ClubFinances.aiWageFrame` gemerkt.
- Verteilung nach Marktgehalt (der bisherige Exponent 0,72–1,0 entfällt, das Epochengefälle steckt in der Kurve),
  6 % des Rahmens bleiben für Zugänge frei.
- Stars (Marktgehalt ≥ 2,5 × Kader-Median) bekommen mindestens 80 % ihres Marktgehalts – ein armer Verein kann
  einen Star also nicht „billig“ halten, die übrigen Spieler bekommen weniger.
- Obergrenze je Spieler: Breite wie bisher bis `wageCapFactor` (bis 1990 1,4, danach bis 3 × Markt), Stars höchstens
  1,25 × Markt – auch der reichste Verein zahlt Spitzengehälter nach dem Markt; was darüber liegt, bleibt frei
  (Transferbudget, Ausbau).
- **Gehaltsrahmen gesprengt** (Gehälter > 115 % des Rahmens): Der Verein gibt den teuersten Spieler ab – an einen
  KI-Verein mit Gehaltsspielraum und Geld, sonst ins Ausland.
- **Zukäufe** (Inland, Ausland/unterklassig, Star-Markt) nur, wenn das Gehalt in den Rahmen passt (`aiCanPay`:
  Rahmen × 1,03 − laufende Gehälter + Geldpolster über 30 % des Umsatzes auf zwei Jahre verteilt).
- So entsteht keine feste Grenze: Ein reicher Verein kann sich viele Stars leisten; wer Stars abgibt oder keine hat,
  hat Gehaltsspielraum für neue.

**Eigener Verein**: Forderungen (Verlängerung `contractDemand`, Wechsel `wageDemand`) gehen vom neuen
Marktgehalt aus – Stars fordern deutlich mehr, Ergänzungsspieler weniger. Gehaltsbudget/Saisonbudget unverändert.

**Bestehende Spielstände** (Entscheidung): keine rückwirkende Änderung laufender Verträge. Die KI-Vereine passen
ihre Gehälter ohnehin jedes Jahr zum Saisonstart dem Haushalt an (`runAiEconomy`, 50–80 % des Abstands je Jahr) –
das ist die sanfte Migration: In der ersten Saison nach dem Update ändert sich nichts, ab dem nächsten Saisonstart
gleiten die KI-Gehälter in ein bis zwei Jahren auf die neue Struktur. Verträge des eigenen Vereins ändern sich erst
bei Verlängerung oder Wechsel. Weltspieler haben kein gespeichertes Gehalt (Anzeige sofort neu). Neues optionales
Feld `aiWageFrame`: fehlt = keine Prüfung des Gehaltsspielraums (bis zum ersten KI-Haushalt).

## 3. Messung vorher/nachher

**Spiel ab 1975** (`FIN=1 BAL=1 TOP=1 WAGES=1 node scripts/sim.mjs 50`, Seed 1975, Autopilot Mönchengladbach; beide Läufe endeten 2022 wegen Speichermangel der Testumgebung). Jahresgehälter in Mio. (DM bis 2001, € ab 2002); Liga = 1. Liga, Welt = alle Spieler mit Verein (Weltspieler mit Marktgehalt wie in der Spalte Gehalt des Transfermarkts). Quote = Personalquote (Spieler + Stab) der Vorsaison, Median der Liga.\n\nVorher:\n
| Jahr | Liga Top1 (Stärke) | Top10 | Top50 | Median | Welt Top10 | Welt Top50 | Quote Median | ≥85: Spieler/Vereine/max je Verein | Vereine im Minus |
|---|---|---|---|---|---|---|---|---|---|
| 1975 (DM) | 0.26 (91) | 0.22 | 0.17 | 0.08 | 0.22 | 0.18 | – | 26/14/4 | 0 |
| 1980 (DM) | 0.42 (89) | 0.37 | 0.29 | 0.12 | 0.37 | 0.31 | 73 % | 13/10/2 | 0 |
| 1985 (DM) | 0.64 (84) | 0.55 | 0.45 | 0.16 | 0.59 | 0.50 | 73 % | 19/10/4 | 2 |
| 1990 (DM) | 1.19 (92) | 0.93 | 0.68 | 0.27 | 0.96 | 0.77 | 65 % | 18/10/7 | 1 |
| 1995 (DM) | 2.41 (87) | 2.23 | 1.71 | 0.70 | 2.23 | 1.73 | 67 % | 20/9/5 | 0 |
| 2000 (DM) | 6.56 (85) | 5.15 | 4.06 | 1.51 | 5.15 | 4.07 | 69 % | 15/9/4 | 2 |
| 2005 (€) | 6.83 (90) | 5.61 | 3.79 | 1.18 | 5.61 | 3.79 | 74 % | 15/6/8 | 0 |
| 2010 (€) | 9.20 (87) | 7.62 | 5.73 | 1.67 | 7.62 | 5.73 | 73 % | 21/9/7 | 0 |
| 2015 (€) | 14.48 (89) | 11.96 | 9.08 | 2.48 | 11.96 | 9.08 | 65 % | 17/9/6 | 2 |
| 2020 (€) | 19.57 (89) | 17.62 | 14.05 | 3.50 | 17.62 | 14.05 | 72 % | 15/5/7 | 3 |
| 2022 (€) | 21.06 (86) | 19.01 | 14.36 | 3.42 | 19.01 | 14.39 | 96 % | 15/4/4 | 2 |

Nachher:

| Jahr | Liga Top1 (Stärke) | Top10 | Top50 | Median | Welt Top10 | Welt Top50 | Quote Median | ≥85: Spieler/Vereine/max je Verein | Vereine im Minus |
|---|---|---|---|---|---|---|---|---|---|
| 1975 (DM) | 0.30 (91) | 0.24 | 0.18 | 0.07 | 0.24 | 0.19 | – | 26/14/4 | 0 |
| 1980 (DM) | 0.43 (89) | 0.38 | 0.30 | 0.11 | 0.40 | 0.33 | 72 % | 14/8/4 | 0 |
| 1985 (DM) | 0.77 (90) | 0.65 | 0.48 | 0.16 | 0.77 | 0.58 | 64 % | 14/6/4 | 0 |
| 1990 (DM) | 1.95 (92) | 1.35 | 0.85 | 0.25 | 1.52 | 1.13 | 58 % | 21/10/5 | 1 |
| 1995 (DM) | 3.08 (84) | 2.73 | 1.94 | 0.57 | 2.92 | 2.30 | 64 % | 16/7/4 | 0 |
| 2000 (DM) | 7.67 (93) | 6.68 | 4.30 | 1.31 | 7.30 | 5.45 | 69 % | 14/9/3 | 1 |
| 2005 (€) | 7.25 (92) | 5.75 | 4.05 | 1.06 | 5.98 | 4.56 | 65 % | 16/9/6 | 0 |
| 2010 (€) | 10.98 (89) | 8.73 | 5.96 | 1.41 | 9.01 | 6.82 | 59 % | 17/6/6 | 0 |
| 2015 (€) | 20.20 (90) | 15.56 | 10.44 | 2.37 | 15.90 | 11.44 | 64 % | 14/8/5 | 0 |
| 2020 (€) | 25.39 (87) | 20.58 | 15.49 | 3.79 | 22.42 | 17.74 | 67 % | 10/6/3 | 0 |
| 2022 (€) | 28.70 (86) | 22.87 | 15.23 | 3.81 | 30.10 | 22.21 | 78 % | 11/4/5 | 1 |

Je Jahrzehnt vorher:

| Jahrzehnt | Liga Top1 | Top10 | Top50 | Median | Welt Top10 | Welt Top50 | Quote (Median) | ≥85 gesamt | Vereine mit ≥85 | max ≥85 je Verein | Vereine im Minus | tiefstes Konto |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1970er (DM, 5 J.) | 0.33 | 0.29 | 0.22 | 0.10 | 0.29 | 0.23 | 70 % | 23.2 | 11.2 | 5.0 (max 6) | 0.2 | -6 % |
| 1980er (DM, 10 J.) | 0.65 | 0.55 | 0.44 | 0.16 | 0.58 | 0.48 | 74 % | 16.4 | 9.2 | 3.8 (max 6) | 1.3 | -21 % |
| 1990er (DM, 10 J.) | 2.74 | 2.36 | 1.81 | 0.69 | 2.37 | 1.85 | 64 % | 18.4 | 9.7 | 4.3 (max 7) | 0.2 | 0 % |
| 2000er (€, 10 J.) | 6.25 | 5.02 | 3.68 | 1.16 | 5.02 | 3.68 | 68 % | 15.2 | 7.7 | 5.7 (max 8) | 0.7 | -8 % |
| 2010er (€, 10 J.) | 13.87 | 11.52 | 8.78 | 2.51 | 11.52 | 8.78 | 69 % | 18.9 | 7.6 | 5.7 (max 7) | 0.8 | -16 % |
| 2020er (€, 3 J.) | 20.34 | 18.38 | 14.25 | 3.51 | 18.38 | 14.26 | 79 % | 14.3 | 4.3 | 5.3 (max 7) | 4.0 | -9 % |

Je Jahrzehnt nachher:

| Jahrzehnt | Liga Top1 | Top10 | Top50 | Median | Welt Top10 | Welt Top50 | Quote (Median) | ≥85 gesamt | Vereine mit ≥85 | max ≥85 je Verein | Vereine im Minus | tiefstes Konto |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1970er (DM, 5 J.) | 0.37 | 0.31 | 0.24 | 0.09 | 0.32 | 0.26 | 65 % | 22.8 | 11.2 | 5.0 (max 6) | 0.0 | 0 % |
| 1980er (DM, 10 J.) | 0.83 | 0.66 | 0.47 | 0.16 | 0.77 | 0.59 | 70 % | 15.4 | 7.7 | 4.2 (max 5) | 0.5 | -4 % |
| 1990er (DM, 10 J.) | 3.75 | 2.92 | 2.00 | 0.59 | 3.17 | 2.41 | 63 % | 17.0 | 9.0 | 4.5 (max 6) | 0.1 | -1 % |
| 2000er (€, 10 J.) | 7.07 | 5.62 | 3.90 | 1.02 | 5.93 | 4.46 | 64 % | 15.5 | 8.4 | 4.4 (max 6) | 0.1 | -1 % |
| 2010er (€, 10 J.) | 17.89 | 14.46 | 9.95 | 2.30 | 15.38 | 11.26 | 64 % | 14.5 | 6.7 | 5.6 (max 9) | 0.0 | 0 % |
| 2020er (€, 3 J.) | 26.41 | 21.33 | 15.13 | 3.73 | 26.33 | 19.75 | 75 % | 11.3 | 5.7 | 4.7 (max 6) | 1.0 | -8 % |

**Neues Spiel mit Start 2025** (`START=2025 FIN=1 WAGES=1 node scripts/sim.mjs 5`; die ersten beiden Zeilen sind die erzeugten Startgehälter, ab 2027 wirkt der KI-Haushalt):

Vorher:

| Jahr | Liga Top1 (Stärke) | Top10 | Top50 | Median | Welt Top10 | Welt Top50 | Quote Median | ≥85: Spieler/Vereine/max je Verein | Vereine im Minus |
|---|---|---|---|---|---|---|---|---|---|
| 2025 (€) | 15.17 (92) | 12.25 | 9.14 | 4.38 | 12.48 | 10.05 | – | 20/8/9 | 0 |
| 2026 (€) | 15.81 (92) | 13.04 | 9.74 | 4.23 | 13.09 | 10.59 | – | 20/7/10 | 0 |
| 2027 (€) | 24.24 (90) | 21.15 | 16.39 | 5.82 | 21.15 | 16.40 | 62 % | 16/5/8 | 0 |
| 2028 (€) | 27.25 (91) | 23.60 | 17.93 | 5.85 | 23.60 | 17.93 | 75 % | 15/4/6 | 3 |
| 2029 (€) | 28.83 (91) | 25.26 | 18.14 | 6.00 | 25.26 | 18.22 | 76 % | 15/4/7 | 2 |

Nachher:

| Jahr | Liga Top1 (Stärke) | Top10 | Top50 | Median | Welt Top10 | Welt Top50 | Quote Median | ≥85: Spieler/Vereine/max je Verein | Vereine im Minus |
|---|---|---|---|---|---|---|---|---|---|
| 2025 (€) | 34.63 (92) | 23.21 | 13.74 | 3.23 | 26.43 | 18.08 | – | 20/8/9 | 0 |
| 2026 (€) | 36.08 (92) | 24.89 | 14.73 | 2.98 | 27.56 | 19.08 | – | 19/7/9 | 1 |
| 2027 (€) | 34.27 (89) | 26.24 | 18.19 | 4.50 | 35.11 | 24.90 | 55 % | 16/5/7 | 0 |
| 2028 (€) | 39.07 (91) | 30.63 | 20.45 | 4.71 | 35.89 | 28.42 | 71 % | 16/5/6 | 0 |
| 2029 (€) | 44.07 (91) | 32.50 | 20.20 | 4.98 | 41.67 | 30.49 | 70 % | 17/5/6 | 0 |
| 2030 (€) | 46.45 (91) | 36.11 | 23.02 | 5.37 | 43.61 | 32.78 | 69 % | 15/4/7 | 0 |

**Forderungen im eigenen Verein** (Verlängerung `contractDemand`, Stände aus `public/saves/`, Mio. €/Jahr; laufende Verträge bleiben):

| Stand | Gehaltsbudget | laufend | Summe der Forderungen vorher → nachher | Beispiele nachher |
|---|---|---|---|---|
| liga1-2025 (Wolfsburg) | 81,7 | 101,1 | 104,3 → 109,6 | Stärke 82: 7,5 → fordert 10,6 (vorher 8,7); Stärke 60: 1,5 → 1,5 |
| test-50-jahre 2025 (Frankfurt Rot, Umsatz 941 Mio.) | 398,4 | 357,0 | 356,2 → 390,3 | Stärke 92: 30,9 → fordert 53,0 (vorher 31,9); 90: 19,3 → 32,8 |
| test-20-jahre 1995 (Frankfurt Rot, DM) | 39,2 | 34,5 | 35,4 → 36,9 | Stärke 90: 3,2 → 3,6 Mio. DM |

Ergebnis:
- Spitze je Epoche jetzt im Rahmen der Richtwerte: 1975 Top 1 ≈ 0,3 Mio. DM, 1990 ≈ 1,4–2 Mio. DM, 2000 Top 10 ≈ 6,7 Mio. DM (≈ 3,4 Mio. €), 2010 ≈ 9–11 Mio. €, 2020–2022 Top 10 21–23 Mio. € (vorher 18–19), Top 1 25–29 Mio. € (vorher 20–21). Neues Spiel 2025: Top 10 von Anfang an ≈ 23 Mio. € (vorher 12 Mio. €, erst ab dem dritten Jahr 21 Mio.).
- Breite günstiger: Median 2010 1,4 statt 1,7 Mio. €, Start 2025 3,0–5,0 statt 4,2–6,0 Mio. €. Gehaltssumme und Personalquote praktisch gleich, weniger Vereine im Minus (Spiel ab 1975: höchstens 1 statt bis zu 3).
- Häufung: kaum verändert. Der Verein mit den meisten ≥ 85ern hat im Schnitt 4–6 (vorher 4–6); in den 2000ern seltener (Ø 4,4 statt 5,7), Ausreißer in den 2010ern bis 9 (vorher bis 7) – meist der vom Autopiloten geführte reichste Verein. Das ist gewollt (Wunsch Pascal: keine feste Grenze, wer es bezahlen kann, darf). Start 2025: vorher 9–10 ≥ 85er bei einem Verein (Startdaten), nachher 9 → 6–7 nach zwei KI-Haushalten.
- Weltspieler: Welt Top 10 im Spiel 2022 ≈ 30 Mio. €, Start 2025 26–44 Mio. € (Weltstars bei den reichsten Vereinen; vorher lag die Welt-Spitze gleichauf mit der Bundesliga).

## 4. Befunde außerhalb des Gehaltsmodells

- **Umsätze bei Start 2025 viel zu hoch**: Im neuen Spiel ab 2025 liegt der Umsatz-Median der 1. Liga nach einem Jahr bei ≈ 560–640 Mio. € (Wirklichkeit 2024/25: Ø 285 Mio. € inkl. Transfers, Mitte ≈ 190 Mio. €), allein der Eintritt im Median bei ≈ 130–155 Mio. € (Spiel ab 1975 im Jahr 2022: ≈ 46 Mio. €). Weil die KI ihre Gehälter aus dem Umsatz bezahlt, steigen damit alle Gehälter (Median 4–5 Mio. €, Top 10 bis 2030 > 30 Mio. €) – unabhängig vom Gehaltsmodell. Ursache liegt im Finanz-Aufbau bei späterem Startjahr (Stadion/Nachfrage), nicht hier geändert; Vorschlag: eigener Auftrag „Finanzniveau bei Startjahr ≥ 2000“.
- **Personalquote der KI** (Median 60–75 %) liegt über der Bundesliga-Wirklichkeit (DFL 2024/25: 33,6 % vom Gesamterlös inkl. Transfers, ≈ 40 % ohne; mit Verwaltung ≈ 45 %). Das ist eine bewusste Balance des Finanzmodells (Umsatz ohne Transfers, Stab im Rahmen), hier unverändert.
- `test:negotiation` scheitert schon auf `main` („Gehalt gesperrt: Gegenangebot holt den Wert woanders … undefined“, danach TypeError) – nicht durch diese Änderung.

## Quellen

1. fussball-geld.de, Gehaltsentwicklung in der Bundesliga (nach rp-online): <https://fussball-geld.de/gehaltsentwicklung-in-der-bundesliga/>
2. bpb, Der lange Weg zum Profi (Gehaltsgrenzen bis 1972): <https://www.bpb.de/themen/sport/bundesliga/160779/der-lange-weg-zum-profi/>
3. ebd., Personalaufwand je Verein 1995/96 und 1999/2000.
4. DFL Bundesliga Report 2012 (Personalaufwand Spielbetrieb 2007/08–2010/11): <https://www.bpb.de/system/files/dokument_pdf/Report_2012_01-12_dt_72dpi.pdf>
5. DFL Wirtschaftsreport 2025, Verhältnis Personalaufwand Spielbetrieb zu Gesamterlös: <https://report.bundesliga.de/2425/en/economic-report/economic-figures/bundesliga/ratio-of-payroll-costs-for-match-operations-to-total-revenue.html>
6. DFL Wirtschaftsreport 2025, Gruppen nach Personalaufwand: <https://report.bundesliga.de/2425/en/economic-report/economic-figures/bundesliga/groups-by-payroll-costs-for-match-operations.html>
7. Flashscore (nach Capology), Bestverdiener aller Bundesligisten 2025/26: <https://www.flashscore.de/news/fu-ball-bundesliga-kane-werner-neuhaus-und-co-die-bestbezahlten-spieler-der-bundesligisten-2025-2026/vyDXaf7D/>
8. Forbes, The World's highest-paid soccer players 2025: <https://www.forbes.com.au/news/sport/the-worlds-highest-paid-soccer-players-2025/>
