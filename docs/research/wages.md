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

MESSUNG

## 4. Befunde außerhalb des Gehaltsmodells

BEFUNDE

## Quellen

1. fussball-geld.de, Gehaltsentwicklung in der Bundesliga (nach rp-online): <https://fussball-geld.de/gehaltsentwicklung-in-der-bundesliga/>
2. bpb, Der lange Weg zum Profi (Gehaltsgrenzen bis 1972): <https://www.bpb.de/themen/sport/bundesliga/160779/der-lange-weg-zum-profi/>
3. ebd., Personalaufwand je Verein 1995/96 und 1999/2000.
4. DFL Bundesliga Report 2012 (Personalaufwand Spielbetrieb 2007/08–2010/11): <https://www.bpb.de/system/files/dokument_pdf/Report_2012_01-12_dt_72dpi.pdf>
5. DFL Wirtschaftsreport 2025, Verhältnis Personalaufwand Spielbetrieb zu Gesamterlös: <https://report.bundesliga.de/2425/en/economic-report/economic-figures/bundesliga/ratio-of-payroll-costs-for-match-operations-to-total-revenue.html>
6. DFL Wirtschaftsreport 2025, Gruppen nach Personalaufwand: <https://report.bundesliga.de/2425/en/economic-report/economic-figures/bundesliga/groups-by-payroll-costs-for-match-operations.html>
7. Flashscore (nach Capology), Bestverdiener aller Bundesligisten 2025/26: <https://www.flashscore.de/news/fu-ball-bundesliga-kane-werner-neuhaus-und-co-die-bestbezahlten-spieler-der-bundesligisten-2025-2026/vyDXaf7D/>
8. Forbes, The World's highest-paid soccer players 2025: <https://www.forbes.com.au/news/sport/the-worlds-highest-paid-soccer-players-2025/>
