# Kredite, Fan-Anleihe, Börsengang (Wunsch Pascal)

Grundlage für `engine/credit.ts`, `game/creditGame.ts`, `data/ownershipRules.ts`.

## Zinsen je Epoche
Bauzins-Anker aus `engine/clubBusiness.ts` (`RATE_ANCHORS`): 1975 8,5 %, 1981 10,5 % (Hochzinsphase),
1986 7,5 %, 1992 9 % (Wiedervereinigung), 1998 6 %, 2008 5,5 %, 2012 3,5 %, 2016 2,5 %, 2021 2 %,
2023 5 % (Zinswende), danach 4,5 %. Darauf: Bonität A +0,5 / B +1,25 / C +2,5 / D +4,5 Punkte,
Laufzeit +0,1 Punkte je Jahr über drei, Zweck (Betriebsmittel +1,0, Transfer +0,5, Investition +0,2),
endfällig +0,4. Überziehung des Kontos bleibt pauschal ≈ 8 % p. a. (`bookDebtInterest`).

## Bankgrenzen
Kapitaldienst aller Kredite je Jahr höchstens 8 % (Betriebsmittel), 10 % (Transfer), 15 % (Investition)
des Vorjahresumsatzes; Kreditsumme höchstens 25/35/60 % des Umsatzes × Bonitätsfaktor (A 1 … D 0,35).
Stadionkredite der Stadionseite behalten ihre eigene Regel (12 % bzw. 20 % beim Neubau).

## Fan-Anleihe
Ab 2011 (erste große Fan-Anleihen deutscher Profivereine 2011/12, Zinsen um 5–7 %, Laufzeiten 5–7 Jahre,
endfällig). Im Spiel: 6 Jahre, Bankniveau + 1,5 Punkte + Bonität, Volumen ≈ 4 % Umsatz + Mitglieder,
höchstens 15 % des Umsatzes, Ausgabekosten 4 %.

## Spendenaufruf
Rettungsaktionen von Fans gibt es vor allem in akuter Not (Rettungs-Trikots, Benefizspiele, Spendenkonten).
Im Spiel: Erfolgschance ohne Not 3–10 %, im Minus 25–85 % je nach Stimmung/Tradition; jeder Aufruf kostet
Vereinsansehen (in der Not 0,3 bzw. 0,6, ohne Not 1 bzw. 1,5).

## Eigentum und Börse
- Deutschland: Kapitalgesellschaften ab Okt. 1998 mit 50+1 (Mutterverein 50 % + 1 Stimme); einziger
  Börsengang eines Bundesligisten: Borussia Dortmund KGaA, Okt. 2000. Förder-Ausnahmen (20 Jahre) nicht im Spiel.
- Schweden: 51-Prozent-Regel; AIK an der Börse 1999.
- England: Vereine seit jeher Ltd; erster Börsengang Tottenham 1983, Manchester United 1991; Schottland Celtic 1995.
- Italien: S.p.A. (1966/1981), Lazio 1998, Roma 2000, Juventus 2001. Niederlande: Ajax 1998.
  Portugal: SAD 1997, Porto/Sporting 1998. Dänemark: Brøndby 1987. Türkei: 2002. Frankreich: Lyon 2007.
  Spanien: SAD seit 1992, kein Börsengang.
Im Spiel: Börsengang nur für große Erstligisten (Ansehen ≥ 68, 1. Liga) mit Kapitalgesellschaft,
10/20/25 % Streubesitz zum Investorpreis − 10 % (Kosten 5 %), zählt zu den Fremdanteilen;
Dividende = ein Drittel des Gewinnanteils der Aktionäre.

## Messung KI-Kredite (FIN=1 node scripts/sim.mjs 25, Seed 1975, vorher/nachher)
Ligavereine mit Transferkredit je Saison 1–8 (Restschuld wächst mit der Epoche), Betriebsmittelkredite
selten (2 Vereine in 3 Saisons), kein Punktabzug in beiden Läufen, KI-Konten im Median ähnlich,
Ø Stärke 72,96 → 72,72, Top10 87,61 → 87,57, Spieler ≥ 85 15,5 → 16, Gehalt+Stab 0,659 → 0,663.
