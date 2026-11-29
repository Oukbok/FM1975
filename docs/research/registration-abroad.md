# Ausländerregeln und Meldung im Ausland (Wunsch Pascal)

Daten: `src/data/registrationAbroad.ts` (je Land/Epoche), Deutschland/UEFA `src/data/registrationRules.ts`.
Alle Werte gerundet und vereinfacht; Grenzen gelten im Spiel für den Spielberichtsbogen (Startelf + Bank),
Listengrenzen (`listForeign`) zugleich je Spiel.

## Quellen
- [W1] Wikipedia, „EU status (football)“ (en.wikipedia.org/wiki/Non-EU): Bosman 1995, Kolpak 2003, Cotonou;
  Stand 2008 – Spanien 3, Italien 5, Frankreich 4, Schweiz 5, Griechenland 5 Nicht-EU-Spieler; Niederlande,
  Portugal, England, Schottland ohne Nicht-EU-Grenze; Brexit → Punktesystem für alle Ausländer.
- [W2] Wikipedia, „Homegrown Player Rule (England)“: 25er-Kader, höchstens 17 nicht Homegrown (= 8 Homegrown,
  drei Jahre vor dem 21. Geburtstag in England/Wales), U21 zusätzlich; Brexit 31.12.2020, GBE.
- [S1] Sky Sport Italia, „Stranieri Serie A negli anni 80“: 1966 Grenzen zu, 9.5.1980 ein Ausländer ab 1980/81;
  „nel 1982 via libera al secondo straniero“; 1988/89 drittes Ausland (glieroidelcalcio, „9 ottobre 1988“).
- [L1] RFEF-Reglement Art. 22 (über cholismo-lab.pages.dev): drei Nicht-EU-Plätze in der Primera División,
  alle drei gleichzeitig spielberechtigt; Serie A: zwei Nicht-EU-Zugänge aus dem Ausland je Saison.
- [F1] LFP: vier Nicht-EU-Spieler in der Ligue 1 (goal.com/fr, Diskussion um einen fünften).
- Deutschland: Wikipedia „Ausländerregelung“, DFL Local Player (siehe registrationRules.ts).
- Arbeitserlaubnis Großbritannien (`src/engine/workPermit.ts`):
  - [H1] Hansard, HC Deb 27.3.1979 „Overseas Footballers (Work Permits)“ (api.parliament.uk/historic-hansard/commons/1979/mar/27/overseas-footballers-work-permits): „Permits are issued only for players of established international reputation … who have a distinctive contribution to make to the national game“, Bedingungen vom 28.9.1978, „primarily based on skill criteria“.
  - [H2] Hansard, Written Answers 27.7.1978: Department of Employment holt die Meinung von FA, Football League und PFA ein. [L2] the1888letter.com „Foreign Players in the Football League“: Bann 1931 (zwei Jahre Wohnsitz), EG-Urteil Februar 1978, Kompromiss 1978 „established players“, anfangs zwei je Verein.
  - [H3] Hansard, Written Answers 21.2.1996 bzw. 23.3.1998: 35/22/65 Anträge 1993/94/95, 51 Erlaubnisse 1997 aus 31 Ländern außerhalb des EWR.
  - [P1] Select Committee on Education and Employment 1999/2000, Annex (publications.parliament.uk/pa/cm199900/cmselect/cmeduemp/218/0021604.htm): Kriterien vom 2.7.1999 für England und Schottland – mindestens 75 % der „competitive A team matches“ in den zwei Jahren vor dem Antrag (verletzt = nicht gezählt), Land „at or above 70th place … averaged over the two years“, sonst Review Panel („highest calibre … contribute significantly“), Erlaubnis für die Vertragsdauer (höchstens drei Jahre), Verlängerung/Wechsel = neuer Antrag.
  - [F2] FA, „GBE criteria 2015/16“ (thefa.com, gültig ab 1.5.2015, Sky Sports 1.5.2015): Ranggruppen 1–10/11–20/21–30/31–50 → 30/45/60/75 %, Bezugszeitraum 24 Monate (bis 21 Jahre 12), Exceptions Panel: Ablöse über dem 75. Perzentil 3/zwischen 50. und 75. 2, Gehalt ebenso, Spitzenliga + ≥ 30 % Ligaminuten 1, Europapokal-Gruppenphase + ≥ 30 % 1; ab 4 Punkten kann das Panel empfehlen. FA-Schätzung: ≈ 33 % der Wechsel der fünf Jahre davor hätten die neuen Kriterien nicht erfüllt.
  - [F3] FA, „GBE men's players criteria Jan 2021“ (Punktesystem nach dem Brexit): Tabellen 1–6 (Länderspiele × Ranggruppe mit Auto-Pass, Ligaminuten × Band 1–6, Europapokal-Minuten, Abschlussplatz, Europapokal-Fortschritt, Ligaqualität 12/10/8/6/4/2), 15 Punkte = Erlaubnis, 10–14 Exceptions Panel, Ligabänder (Band 1 Big Five, Band 2 Portugal/Niederlande/Belgien/Türkei/Championship, Band 3 Russland/Brasilien/Argentinien/Mexiko/Schottland …).
  - [F4] Mills & Reeve, Juli 2023: ESC-Plätze ab 14.6.2023 (Premier League/Championship bis vier, League One/Two zwei, später 0–4 nach Einsatzminuten englischer Spieler); MLS → Band 3, Russland → 4, China → 6, Serie B/J1/K League → 5. Mondaq: Mindestbedingungen eines ESC-Platzes (ein Pflichtländerspiel für ein Top-50-Land, fünf sonst, ein Europapokalspiel oder fünf Ligaspiele in Band 1–5).
  - [S2] Scottish FA, „2020/21 GBE men's criteria“: Auto-Pass 30/30/60/70 % (Ranggruppen 1–10/11–20/21–30/31–50), 15 Punkte, sonst Exceptions Panel; Sky Sports 12/2020: Schottland behält sein Ermessens-Panel.
- Niederlande: [N1] voetbalprimeur.nl 27.6.2018: Spieler ohne EU-Pass mindestens 150 % des Durchschnittsgehalts der Eredivisie, 19/20 Jahre 211.000 € (= die Hälfte).

## Je Land (Saison-Startjahr)
| Land | Epochen im Spiel | Sicherheit |
|---|---|---|
| England/Wales | ≤1977 0 Ausländer (Britische Inseln einheimisch) · 1978 EG frei + Arbeitserlaubnis (etablierte Nationalspieler) · 1999 75 %/Top 70 + Panel · 2010 Liste 25/8 Homegrown, U21 frei · 2015 FA-Ranggruppen + Exceptions Panel · 2021 Punktesystem für alle (ESC ab 2023) | 1978 [H1][L2], 1999 [P1], 2015 [F2], 2021 [F3][F4], Liste [W2] |
| Schottland/Nordirland | keine Grenze; Arbeitserlaubnis wie UK (1999 dieselben Kriterien), 2015–2020 weiter 75 %/Top 70 (Näherung), 2021 SFA-Punkte mit eigenem Auto-Pass und Ermessens-Panel | [P1][S2]; 2015–2020 unsicher |
| Spanien | 1962 gesperrt · 1973 zwei · 1991 vier gemeldet/drei im Spiel · 1996 Nicht-EU 4/3 · 2003 drei Nicht-EU, Liste 25 · 2007 Cotonou | 3 Nicht-EU belegt [W1][L1]; 1991/1996 Näherung |
| Italien | 1966 0 · 1980 1 · 1982 2 · 1988 3 · 1992 drei im Spiel · 1996 fünf Nicht-EU · 2003 Kontingent 2 · 2015 Liste 25 (4+4) | 1980/1982 [S1], 5 [W1], Kontingent [L1]; 1992 Näherung |
| Frankreich | zwei (+ Assimilierte) · 1990 drei · 1996 vier Nicht-EU · 2001 Cotonou | 4 belegt [W1][F1]; Jahre Näherung |
| Niederlande | drei je Spiel · 1996 frei, Nicht-EU mit Mindestgehalt 150 % des Ligaschnitts (19/20 Jahre die Hälfte) | [W1][N1]; vor 1996 Näherung, Jahr der Gehaltsregel unsicher |
| Portugal | zwei · 1991 drei · 1996 frei | [W1]; Lusophone Sonderregeln nicht abgebildet |
| Belgien | drei + Assimilierte · 1996 frei, Mindestgehalt für Nicht-EU (im Spiel ein gutes Drittel des Ligaschnitts) | Näherung, Betrag nicht belegt |
| Österreich | zwei · 1991 drei · 1996 EU frei, drei Nicht-EU | Näherung; „Österreicher-Topf“ (TV-Geld) nicht abgebildet |
| Schweiz | zwei · 1988 drei · Bosman erst 2002 (Freizügigkeit), dann fünf Nicht-EU | 5 belegt [W1] |
| DDR | keine Ausländer | belegt |
| Rückfall | Ostblock bis 1989 0 · sonst zwei · 1991 drei + Assimilierte · nach Bosman (EU-Mitglied) drei Nicht-EU · Nicht-EU-Land ab 2000 fünf | grob, Werte aus [W1] gemittelt |

EU/EWR-Status je Nation: `isEUNat` (Beitritte 1958–2013, EWR 1994, Schweiz 2002, UK bis 2020/21), zweite
Staatsangehörigkeit zählt, AKP-Staaten (Cotonou) je Land ab `acpFrom`.

## Arbeitserlaubnis im Spiel (Wunsch Pascal: „Setze die Regel korrekt um“)
Regeln `src/engine/workPermit.ts` (`decidePermit`, Tabellen `gbePoints`), Fakten `src/game/workPermitFacts.ts`,
Länderspiele der letzten zwei Jahre `src/game/national/intlRecord.ts` (optionales `game.permitIntl`, nur mit Heimatland
England/Wales/Schottland/Nordirland/Niederlande/Belgien; je Nation Termine + Bitmaske je Spieler, ≈ 20–40 KB).
Andere Länder kannten keine Arbeitserlaubnis im Sinn einer Leistungsprüfung: Spanien, Italien, Frankreich, Österreich,
Schweiz, Portugal regelten Nicht-EU-Spieler über Quoten/Plätze (siehe oben).

| Zeitraum (Saison) | Wer | Erlaubnis | Ausnahme |
|---|---|---|---|
| 1978/79–1998/99 (Schottland schon vorher) | Nicht-EG | Stammspieler der Nationalelf (≥ 50 % der Pflichtländerspiele in 2 Jahren) oder ≥ 25 Länderspiele mit Einsatz in 2 Jahren – Näherung für „established international reputation“ [H1] | Marktwert im obersten Zehntel der Liga + aktueller Nationalspieler |
| 1999/2000–2014/15 (Schottland bis 2020/21) | Nicht-EU | ≥ 75 % der Pflichtländerspiele in 24 Monaten, Land im Ø zwei Jahre unter den Top 70 [P1] | Panel: Punkte wie FA 2015 (ab 4) – die FA hat 2015 im Wesentlichen festgeschrieben, worauf das Panel schaute |
| 2015/16–2020/21 | Nicht-EU | Ranggruppen 30/45/60/75 %, bis 21 Jahre 12 Monate [F2] | Exceptions Panel ab 4 Punkten (Ablöse/Gehalt 3/2, Spitzenliga 1, Europapokal 1); Secondary Review nicht abgebildet |
| ab 2021/22 England | alle außer Britische Inseln/Irland | Auto-Pass (Tabelle 1) oder ≥ 15 Punkte [F3] | 10–14 Panel nur im Sommerfenster 2021 (vereinfacht: 12–14 mit Marktwert über dem Median, 10–11 im oberen Viertel; danach abgeschafft – FA-Kriterien Sommer 2021 Abs. 24/45); ab 2023/24 ESC-Plätze 4 (1./2. Liga) bzw. 2 [F4] |
| ab 2021/22 Schottland | wie England | Auto-Pass 30/30/60/70 % oder ≥ 15 Punkte [S2] | Ermessens-Panel ab 10 Punkten bzw. ab 6 mit Marktwert im oberen Viertel |

Fakten (alle geschätzt, nicht geraten):
- **Weltrangliste**: im Spiel 71 Nationen (kleinere Länder fehlen) → FIFA-Grenzen umgerechnet: Platz 10/20/29/44/54 im
  Spiel ≈ FIFA 10/20/30/50/70 (Abgleich mit den echten FIFA-Listen 2005/2020: bis Platz 30 fehlen kaum Länder, von 31–50
  vier bis fünf, von 51–70 rund zehn). Ø = aktuelle Ausgabe + die beiden letzten Jahresenden. Nicht gelistete Länder = außerhalb.
- **Länderspiele**: Pflichtspiel = WM/EM, Qualifikation, Nations League; außerhalb Europas stehen EM-/Nations-League-Fenster
  für die Kontinental-Qualifikationen (Copa/Afrika-Cup … spielt das Spiel nicht aus). Eingesetzt = Startelf + drei Wechsel.
  Fehlt die Aufzeichnung (Spielbeginn, alter Spielstand), wird der Rest aus der aktuellen Nominierung geschätzt (Startelf 85 %,
  übriges Aufgebot 35 %, zuletzt Nationalspieler 10 %) und „ca.“ angezeigt.
- **Abgebender Verein**: Band aus der Fünfjahreswertung (Rang 1–5 = 1, 6–10 = 2, 11–15 = 3, 16–20 = 4, 21–28 = 5, 2. Ligen
  Rang 1 → 2, 2–5 → 4), andere Kontinente fest nach [F3]/[F4]. Ligaminuten aus dem Platz im Kader nach Stärke (Stammelf 85 %,
  Platz 12–16 30 %, Rest 6 % – wie die Saisonzeilen der Weltspieler). Europapokal nur die laufende Saison. Abschlussplatz aus
  `world.places` (Meister, Platz 2–4 = Champions-League-Platz, 5–6 = Europa-League-Platz, letzte drei = Abstieg).
- **Ablöse/Gehalt**: Marktwert (Formel wie `baseMarketValue`) bzw. Marktgehalt gegen alle Spieler der eigenen 1. Liga.
- **Gilt im Land**: Wer bei einem Verein des Heimatlands spielt, hat die Erlaubnis (Verlängerung/Wechsel innerhalb des Landes
  vereinfacht ohne neue Prüfung, auch EU-Bürger nach dem Brexit wie „settled status“). Erteilte Erlaubnisse merkt sich der Spieler
  (`Player.permit`, Grund/Jahr/Verein – ESC-Platz zählt beim Verein). Spieler ohne Erlaubnis aus den Startdaten bleiben.
- Nicht abgebildet: Jugendkriterien (U21-Tabellen 7–11, Juniorenländerspiele), Verletzungen bei den Länderspielen, Secondary Review,
  Zwei-je-Verein-Grenze 1978.

## Vereinfachungen
- Homegrown/lokal ausgebildet wie in Deutschland (`assocTrained`/`clubTrained`).
- Kolpak/Simutenkov (Assoziierungsabkommen) nicht abgebildet; Cotonou nur Spanien/Frankreich.
- KI: dieselbe Quote (`engine/foreignQuota.ts`) – Listengrenze + 1 unter Vertrag, ohne Arbeitserlaubnis kein Kauf.
  Schon vorhandene Spieler ohne Erlaubnis (Startdaten) bleiben und spielen bei der KI weiter.

## Messung (tests/world-probe.ts, `REG=1`)
| Start | Ausländer je Verein max/Ø | ohne Erlaubnis (alle Kader, vor der echten Regel) | Meldung |
|---|---|---|---|
| England 1985 | 4 / 1,5 | 17 (Startdaten) | Trainerteam meldet zur Frist 9.8. (20 Spieler) |
| Spanien 2005 | 4 / 2,9 | – | Liga 18/25, Europapokal offen (Frist 18.10.) |
| England 2012 | 5 / 2,3 | 25 (Startdaten) | Liga 15/24 + U21 (ein Homegrown-Platz fehlt), Europapokal offen |

### Arbeitserlaubnis (Probe `REG=1 node scripts/run-ts.mjs tests/world-probe.ts auto <jahr> eng 60`, nach 60 Tagen)
Zeile „erlaubnis“: alle Spieler der Spielerliga, die eine Erlaubnis brauchen, **neu geprüft** (ohne „gilt im Land“;
abgebender Verein = ihr englischer Verein). Zeile „ausland“: gleichmäßige Stichprobe der Weltspieler ab Stärke 70 –
die Kaufkandidaten der KI und des Spielers.

| Start | Spieler / außerhalb Brit. Inseln | brauchen Erlaubnis | bekämen sie neu | Weltspieler ≥ 70 im Ausland: brauchen → bekämen |
|---|---|---|---|---|
| 1985 | 601 / 89 | 38 | 22 (58 %) | 233 → 59 (25 %) |
| 2005 | 594 / 225 | 81 | 56 (69 %: 51 automatisch, 5 Panel) | 71 → 38 (54 %, davon 4 Panel) |
| 2018 | 582 / 274 | 77 | 46 (60 %: 31 automatisch, 15 Panel) | 73 → 40 (55 %, davon 6 Panel) |
| 2023 | 638 / 145 | 145 (alle Ausländer) | 69 (18 Punkte, 34 automatisch, 17 ESC) | 398 → 396 (99 %: 250 Punkte, 136 automatisch, 9 ESC) |

Plausibel gegenüber der Wirklichkeit: Bis 1998 kamen nur etablierte Nationalspieler (1993–95 je Jahr 22–65 Anträge,
1997 51 Erlaubnisse [H3]) – im Spiel bekommt ein Viertel der guten Nicht-EG-Spieler eine. 1999–2015 scheiterten am
automatischen Kriterium viele, das Panel ließ einen Teil durch; 2015 schätzte die FA, dass ≈ 33 % der früheren Wechsel die neuen
Kriterien verfehlt hätten [F2] – im Spiel fallen 2018 ≈ 40 % der Nicht-EU-Spieler der Liga durch (ohne Secondary Review etwas
strenger). Ab 2021 bekommen Stammspieler der großen Ligen fast immer genug Punkte (Band 1 allein 12 + Minuten bis 12), Ersatzspieler
und Spieler aus schwachen Ligen nicht – die neu geprüften Spieler englischer Vereine fallen deshalb vor allem als Ersatzspieler
(12 Punkte) durch, die Kaufkandidaten aus dem Ausland (meist Stammspieler starker Ligen) kommen fast alle durch (Grenzfall: die Stichprobe enthält kaum Spieler aus Band-6-Ligen).

### Abgleich mit der echten Regel (Wunsch Pascal: „Mache es so wie in echt“, 11/2026)
Tabellen 1–6 der FA-Kriterien 2021/22 (thefa.com, „mens-players-criteria-summer-2021“) Zeile für Zeile mit
`gbePoints` verglichen: Länderspiele (Auto-Pass 30/40/50/70 % je Ranggruppe, Punkte 10…7, 51+ erst ab 80 % 1–2
Punkte), Ligaminuten (Band 1: 12…6, Band 6: 2/1), Europapokal-Minuten 10/5/2, Abschlussplatz 6…0 und Aufstieg 1,
Fortschritt 10…5 bzw. 7…2, Ligaqualität 12/10/8/6/4/2 – stimmen. Bezugszeitraum Vereinswerte 12 Monate, Länderspiele
24 (Jugend 12). Abweichung war das Exceptions Panel: Die FA hat es nach dem Sommerfenster 2021 abgeschafft; im Spiel
galt es bis heute. Jetzt: Panel nur bis 2021, 2022 ohne Ausnahme, ab 2023 ESC-Plätze. Folge wie in echt: Ab 2022
kommt nur, wer Stammspieler einer starken Liga ist (Band 1–3) oder Nationalspieler eines Top-50-Landes – im Spiel
läuft das auf Spieler ab Stärke ≈ 70 hinaus; Ersatzspieler und Spieler aus Band-5/6-Ligen nur noch über ESC.
Gremium (Panel) vor 2021 nach Marktwert/Gehalt bleibt (bestätigt Pascal), Inlandswechsel ohne Neuprüfung ebenfalls.
