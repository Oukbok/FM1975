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

## Je Land (Saison-Startjahr)
| Land | Epochen im Spiel | Sicherheit |
|---|---|---|
| England/Wales | ≤1977 0 Ausländer (Britische Inseln einheimisch) · 1978 EG frei + Arbeitserlaubnis · 2010 Liste 25/8 Homegrown, U21 frei · 2021 Arbeitserlaubnis für alle | 1978/2010/2021 belegt [W1][W2]; Arbeitserlaubnis stark vereinfacht |
| Schottland/Nordirland | keine Grenze, Arbeitserlaubnis wie UK | [W1] |
| Spanien | 1962 gesperrt · 1973 zwei · 1991 vier gemeldet/drei im Spiel · 1996 Nicht-EU 4/3 · 2003 drei Nicht-EU, Liste 25 · 2007 Cotonou | 3 Nicht-EU belegt [W1][L1]; 1991/1996 Näherung |
| Italien | 1966 0 · 1980 1 · 1982 2 · 1988 3 · 1992 drei im Spiel · 1996 fünf Nicht-EU · 2003 Kontingent 2 · 2015 Liste 25 (4+4) | 1980/1982 [S1], 5 [W1], Kontingent [L1]; 1992 Näherung |
| Frankreich | zwei (+ Assimilierte) · 1990 drei · 1996 vier Nicht-EU · 2001 Cotonou | 4 belegt [W1][F1]; Jahre Näherung |
| Niederlande | drei je Spiel · 1996 frei, Nicht-EU mit Mindestgehalt (= Arbeitserlaubnis) | [W1]; vor 1996 Näherung |
| Portugal | zwei · 1991 drei · 1996 frei | [W1]; Lusophone Sonderregeln nicht abgebildet |
| Belgien | drei + Assimilierte · 1996 frei, Mindestgehalt (= Arbeitserlaubnis) | Näherung |
| Österreich | zwei · 1991 drei · 1996 EU frei, drei Nicht-EU | Näherung; „Österreicher-Topf“ (TV-Geld) nicht abgebildet |
| Schweiz | zwei · 1988 drei · Bosman erst 2002 (Freizügigkeit), dann fünf Nicht-EU | 5 belegt [W1] |
| DDR | keine Ausländer | belegt |
| Rückfall | Ostblock bis 1989 0 · sonst zwei · 1991 drei + Assimilierte · nach Bosman (EU-Mitglied) drei Nicht-EU · Nicht-EU-Land ab 2000 fünf | grob, Werte aus [W1] gemittelt |

EU/EWR-Status je Nation: `isEUNat` (Beitritte 1958–2013, EWR 1994, Schweiz 2002, UK bis 2020/21), zweite
Staatsangehörigkeit zählt, AKP-Staaten (Cotonou) je Land ab `acpFrom`.

## Vereinfachungen
- Arbeitserlaubnis: Stärke ≥ 76 oder ≥ 10 Länderspiele (Median der 1. Liga ≈ 72, 90 %-Quantil ≈ 84).
- Homegrown/lokal ausgebildet wie in Deutschland (`assocTrained`/`clubTrained`).
- Kolpak/Simutenkov (Assoziierungsabkommen) nicht abgebildet; Cotonou nur Spanien/Frankreich.
- KI: dieselbe Quote (`engine/foreignQuota.ts`) – Listengrenze + 1 unter Vertrag, ohne Arbeitserlaubnis kein Kauf.
  Schon vorhandene Spieler ohne Erlaubnis (Startdaten) bleiben und spielen bei der KI weiter.

## Messung (tests/world-probe.ts, `REG=1`)
| Start | Ausländer je Verein max/Ø | ohne Erlaubnis (alle Kader) | Meldung |
|---|---|---|---|
| England 1985 | 4 / 1,5 | 17 (Startdaten) | Trainerteam meldet zur Frist 9.8. (20 Spieler) |
| Spanien 2005 | 4 / 2,9 | – | Liga 18/25, Europapokal offen (Frist 18.10.) |
| England 2012 | 5 / 2,3 | 25 (Startdaten) | Liga 15/24 + U21 (ein Homegrown-Platz fehlt), Europapokal offen |
