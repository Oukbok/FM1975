# Spitzengehälter 1975–heute, Handgeld, Wechselwunsch, Untergrenze

Wunsch Pascal (Nov. 2026): Gehaltsspitze „eher wie in der Wirklichkeit“ – 2026 deutlich mehr als 23 Mio. €,
es zählt vor allem das Festgehalt, Saudi-Arabien herausrechnen; Gehälter der Spielerliga dürfen über der echten
Bundesliga liegen (im Spiel kann die eigene Liga die stärkste werden); Boni und Handgelder je Epoche; Wechselwunsch
senkt bzw. erhöht die Forderung; sinnvolle Untergrenze fürs Grundgehalt in Gegenangeboten.
Vorgänger und Modellgrundlage: `docs/research/wages.md`.

Code: `engine/wageModel.ts` (Spitzen-Aufschlag `topPremium`, Vereinskraft `clubPayPower`/`starCapFor`,
Startgehalt `startStarPay`), `engine/clubEconomy.ts` (KI-Haushalt mit Star-Obergrenze je Verein),
`engine/playerWishes.ts` (`moveMotivation`, `signingWeeks`), `engine/contractNegotiation.ts` (`wageFloorShare`,
`NegDemand.floor`, `belowWageFloor`, `bonusEra`), `game/contractTalk.ts` (`RENEW_MOOD_FACTOR`, `floorLine`),
`game/contractView.ts` (Hebel Wechselwunsch/Untergrenze), `game/signingFees.ts` (Handgeld/Provision der KI),
`data/generate.ts` (Startgehälter großer Vereine).

## 1. Recherche: Festgehälter der Spitze (brutto, nominal, ohne Saudi-Arabien)

Gehaltszahlen sind fast immer Presse-/Datenbank-Schätzungen; Capology und L'Équipe geben Bruttogehälter
(Festgehalt ohne Werbung), Forbes dagegen Gesamteinkommen inkl. Werbung (hier nicht verwendet). Die Seite
`capology.com/ranglisten/spieler/gehalter/` war für den Abruf gesperrt (Fehler der Seite); ihre Zahlen stammen
deshalb aus einer Zusammenstellung nach Capology [7].

| Zeit | Spitze (Beispiele, Festgehalt brutto) | Top 1 | Ø Top 10 | Quellen |
|---|---|---|---|---|
| 1975 | Beckenbauer ≈ 350 Tsd. DM, G. Müller ≈ 250 Tsd. DM (Bundesliga); Pelé in New York (US-Profiliga, wie Saudi-Arabien herausgerechnet) | ≈ 0,4–0,6 Mio. DM | ≈ 0,3 Mio. DM | wages.md [1], [2] |
| 1984–87 | Maradona (Neapel 1986/87) Grundgehalt 1,7 Mrd. Lire ≈ 2,4 Mio. DM (mit Werbung ≈ 3 Mrd. Lire); Platini (Juventus) 0,5 Mrd. Lire ≈ 0,7 Mio. DM; Matthäus (Bayern ab 1984) knapp 0,5 Mio. DM + Prämien | ≈ 2,4 Mio. DM | ≈ 1,0 Mio. DM | [3], [4] |
| 1988–90 | Matthäus (Inter ab 1988) 1 Mio. DM netto, später bis 1,5 Mio. (≈ 2–3 Mio. brutto); Maradona 1990 ≈ 2,2 Mio. £ | ≈ 4–6 Mio. DM | ≈ 2 Mio. DM | [4], [5] |
| 1995 (vor Bosman) | Bundesliga-Spitze ≈ 3–4 Mio. DM (Ende der 1990er), Serie A darüber | ≈ 5 Mio. DM | ≈ 3,5 Mio. DM | wages.md [1] |
| 1999 | Del Piero 69 Tsd. £/Woche (≈ 3,6 Mio. £/Jahr ≈ 10,8 Mio. DM), McManaman 65 Tsd., Kluivert 58 Tsd., Vieri/Anelka 56 Tsd., Ronaldo 50 Tsd. £; Premier League: Shearer 28 Tsd. £ | ≈ 11 Mio. DM | ≈ 9–11 Mio. DM | [6] |
| 2001–05 | Zidane 2001 ≈ 3,8 Mio. £ (≈ 6 Mio. €); Ballack ≈ 6,5 Mio. € | ≈ 10–13 Mio. € | ≈ 8–10 Mio. € | [5], wages.md [1] |
| 2010–15 | Schweinsteiger/Lahm 2012 ≈ 10 Mio. € (Bundesliga); Europas Spitze (Real, Barça, Premier League) deutlich darüber | ≈ 20–35 Mio. € | ≈ 14–20 Mio. € | wages.md [1]; Zwischenwerte geschätzt |
| 2021/22 | Neymar 49,0 · Messi 40,5 · Bale 34,0 · Ronaldo 31,6 · Hazard 30,0 · Mbappé 26,4 · De Bruyne 24,7 · Benzema 24,0 · De Gea 23,3 · Lewandowski 23,0 Mio. € | 49 Mio. € | **30,7 Mio. €** (Top 30: 23,6) | [8] (Marca) |
| 2022/23 | Mbappé 72 · Neymar 44,1 · Messi 40,5 · Hazard 27 · Lewandowski 26 · Mané 24 · De Bruyne 23,4 · Busquets 23 · Alaba 22,6 · Haaland 22 Mio. € | 72 Mio. € | **32,5 Mio. €** (Top 18: 28,2) | [9] (L'Équipe) |
| 2025/26 | Haaland 525 Tsd. £/Woche, Mbappé 518 Tsd., Kane 415 Tsd., Salah 400 Tsd., Alaba 373 Tsd., Vlahović 368 Tsd., Casemiro/van Dijk 350 Tsd., Neuer 348 Tsd., Lewandowski 345 Tsd. £ (Top-5-Ligen) | ≈ 31,5 Mio. € | **≈ 23,5 Mio. €** (Top 25: ≈ 20,8) | [7] (nach Capology, 1 £ ≈ 1,16 €) |
| 2026 | Mbappé/Vinícius 32 · Haaland 31,6 · Kane/Musiala 25,2 · Salah 24 · Alaba 22,6 · Casemiro/van Dijk/Neuer 21 Mio. € | 32 Mio. € | **≈ 25,6 Mio. €** | [10] (L'Équipe 2026) |

**Pascals Vermutung 2022 geprüft:** stimmt deutlich – 2021/22 verdienten die zehn Bestbezahlten im Schnitt
≈ 31 Mio. € Festgehalt, 2022/23 ≈ 32 Mio. €; selbst der Schnitt der Top 30 lag mit ≈ 24 Mio. € weit über 16 Mio. €.
Nach 2023 sank die Spitze etwas (Messi, Neymar, Benzema … nach Saudi-Arabien bzw. in die USA): 2025/26 Top 10
≈ 23,5–25,6 Mio. €, Top 1 ≈ 32 Mio. €. „Deutlich mehr als 23 Mio.“ stimmt für die Top 5 und die Spitze; der
Top-10-Schnitt liegt knapp darüber.

**Kurve fürs Spiel (Ziel, Ø Top 10 der Welt, nominal):** 1975 ≈ 0,3 Mio. DM · 1985 ≈ 1 Mio. DM · 1990 ≈ 2 Mio. DM ·
1995 ≈ 3,5 Mio. DM · 2000 ≈ 10–12 Mio. DM · 2005 ≈ 9 Mio. € · 2010 ≈ 14 Mio. € · 2015 ≈ 20 Mio. € · 2020–2026
≈ 27–30 Mio. € (geglättet: kein Einbruch nach dem Abgang der Stars nach Saudi-Arabien; Top 1 ≈ 35–45 Mio. €).
Die Spitze wuchs 1985–2015 schneller als das allgemeine Erlösniveau (Serie A der 1980er/90er, Bosman 1995,
Real/Barça/Premier League der 2000er), danach etwa gleich schnell.

**Boni und Handgelder** (Richtwerte): In den 1970ern Jahresgrundgehalt 50–100 Tsd. DM, Prämien + 15–20 % und mehr
(finances-research-1975.md); Matthäus in Gladbach „bis zu 100.000 DM inklusive Prämien“ bei 2.500 DM Monatsgehalt
[4] – Prämien konnten also mehr als das Grundgehalt ausmachen. Nach Bosman ersetzt bei ablösefreien Wechseln ein
Handgeld (Signing-on-Fee) einen Teil der Ablöse; bei Weltstars zweistellige Millionen. Moderne Verträge haben
viele Leistungsklauseln (Yamal 2026: ≈ 10 Mio. € mögliche Boni auf ≈ 16 Mio. € Grundgehalt [10]).

## 2. Modell

- **Spitzen-Aufschlag je Epoche** `topPremium` (Faktor für Stärke ≥ 92, ab 78 quadratisch gleitend):
  1975 1,05 · 1985 1,5 · 1990 1,45 · 1995 1,25 · 2000 1,75 · 2005 1,5 · 2010 1,55 · 2015 1,4 · 2020 1,3 · 2023 1,1 ·
  2026 1,05 · 2040 1,0. Abgeleitet aus Ziel ÷ Messung ohne Aufschlag (Welt Top 10, Spiel ab 1975, Abschnitt 3):
  1985–2015 lag das Spiel 20–60 % unter der Wirklichkeit, ab 2022 darüber. Die Normierung auf den Bezugskader
  bleibt (gleiche Gehaltssumme): Die Spitze verdient mehr, die Breite minimal weniger, die Finanzen bleiben.
- **Vereinskraft** `clubPayPower(ansehen)` = gleiche Kurve wie bei den Weltvereinen (`worldClubPay`), jetzt beide
  0,5–1,4 (Weltvereine vorher bis 1,6 – damit lagen die Weltstars im langen Spiel 2025 bei 40–60 Mio. €). Die KI
  zahlt Stars höchstens `starCapFor` = 1,25 × Vereinskraft (1,25 beim mittleren, bis 1,4 beim größten Verein; vorher
  für alle 1,25). Der Umsatz begrenzt weiter – keine Deckelung nach der echten Bundesliga.
- **Startgehälter** (neues Spiel): Stars großer Vereine bekommen `startStarPay` (bis × 1,12 bei Stärke ≥ 90).
- **Wechselwunsch** `moveMotivation(interesse, geldgier)`: unbedingt (≥ 66) Verzicht 20–32 %, offen (50–65)
  0–10 %, zögerlich (36–49) Aufschlag 10–30 %, will nicht (< 36) 30–50 % – Geldgierige verzichten weniger und
  schlagen mehr auf. Zusammen mit der Verschiebung der Schwelle am Tisch (`interestBoost`): unbedingt ≈ 0,77 ·
  offen ≈ 1,03 · zögerlich ≈ 1,39 · will nicht ≈ 1,65 (Vielfaches des Normalgehalts, Geldgier 50). Verlängerung:
  gern 0,9 · offen 1 · zögerlich 1,12. Am Tisch steht der Grund ganz oben im Kräfteverhältnis mit dem ungefähren
  Prozentsatz.
- **Handgeld** `signingWeeks` (Wochengehälter, Geldgier g 0–100): Wechsel vor Bosman 4 + g/10, danach 4 + g/8;
  ablösefrei nach Bosman 12 + g/4 (¼–¾ Jahresgehalt); Verlängerung 2–7 bzw. 3–11, kurz vor ablösefreiem
  Abgang 12–37. KI-Vereine zahlen Handgeld und Beraterprovision beim Zugang (Transferausgabe „Handgeld/Provision“,
  vom Transferbudget; knappe Vereine zahlen höchstens 40 % ihres Guthabens, mindestens ein Viertel der Forderung). Prämien zahlt die KI weiter pauschal (Sieg/Remis, `WAGE_OVERHEAD`).
- **Prämien-Forderung** `bonusEra`: bis 1984 × 1,5, bis 1995 × 1,3, danach × 1,2 auf die bisherigen Forderungen
  (Einsatz, Tor, Zu-null, Titel, Klassenerhalt).
- **Untergrenze Grundgehalt** (vorher offene Frage, Entscheidung): `wageFloorShare` = 70 % + Geldgier/500 (+ 5 %
  ab 30 Jahren), höchstens 90 % des fairen Gehalts (Profi-Gegenwert, Jugendvertrag umgerechnet). Verlängerung: unter
  31 keine Kürzung des bisherigen Gehalts, ab 31 höchstens 20 % – nie über dem fairen Gehalt. Darunter lehnt er ab,
  egal wie viel Handgeld/Prämien dazukommen (Satz im Gespräch), und kein Gegenangebot geht darunter (auch nicht bei
  „Gehalt nicht verhandelbar“). Begründung: Festgehalt ist bei Profis meist 70–85 % des Einkommens.

**Spielstände:** keine neuen Felder. Laufende Verträge ändern sich nicht; die KI gleitet zum nächsten Saisonstart
(wie in wages.md). Neue Forderungen/Handgelder gelten ab dem nächsten Gespräch.

## 3. Messung

Läufe ohne UI (`FIN=1 WAGES=1 node scripts/sim.mjs …`, Seed wie Standard, Autopilot), „vorher“ = `main` 8bf9331,
„nachher“ = dieser Stand. Jahresgehälter in Mio. (DM bis 2001, € ab 2002); Liga = 1. Liga der Spielerliga, Welt =
alle Spieler mit Verein (Weltspieler mit Marktgehalt × Vereinsniveau). Quote = Personalquote (Median der Liga).
Minus = Vereine der 1. Liga mit negativem Kontostand (tiefster Stand in % des Umsatzes).

**Spiel ab 1975, 52 Saisons** (Ziel = Kurve aus Abschnitt 1, Welt Top 10):

| Jahr | Ziel Top 10 | Welt Top 10 vorher → nachher | Liga Top 1 | Liga Top 10 | Liga Median | Quote | Minus |
|---|---|---|---|---|---|---|---|
| 1975 | ≈ 0,3 | 0,22 → 0,23 | 0,33 → 0,34 | 0,22 → 0,23 | 0,07 → 0,07 | – | 0 → 0 |
| 1980 | ≈ 0,5 | 0,42 → 0,48 | 0,44 → 0,50 | 0,39 → 0,44 | 0,12 → 0,12 | 73 → 70 % | 0 → 0 |
| 1985 | ≈ 1,0 | 0,70 → 0,94 | 0,73 → 1,07 | 0,65 → 0,81 | 0,16 → 0,14 | 71 → 64 % | 1 → 0 |
| 1990 | ≈ 2,0 | 1,47 → 1,69 | 1,77 → 2,80 | 1,07 → 1,39 | 0,25 → 0,25 | 65 → 63 % | 0 → 0 |
| 1995 | ≈ 3,5 | 2,97 → 3,50 | 3,46 → 4,52 | 2,77 → 3,28 | 0,62 → 0,62 | 66 → 62 % | 0 → 0 |
| 2000 (DM) | ≈ 10–12 | 6,79 → 8,89 | 6,89 → 10,11 | 5,63 → 7,38 | 1,22 → 1,32 | 65 → 61 % | 0 → 0 |
| 2005 (€) | ≈ 9 | 6,56 → 7,99 | 7,04 → 9,22 | 5,97 → 6,46 | 1,06 → 1,00 | 63 → 61 % | 0 → 0 |
| 2010 | ≈ 14 | 9,54 → 12,45 | 11,16 → 12,37 | 8,27 → 9,27 | 1,39 → 1,53 | 59 → 59 % | 0 → 0 |
| 2015 | ≈ 20 | 15,26 → 19,63 | 17,35 → 16,94 | 13,11 → 13,68 | 2,11 → 2,27 | 63 → 58 % | 0 → 1 |
| 2020 | ≈ 27 | 21,92 → 22,85 | 25,69 → 24,94 | 18,94 → 20,52 | 3,10 → 3,29 | 67 → 57 % | 0 → 2 |
| 2022 | ≈ 29 | 27,45 → 26,87 | 24,19 → 29,41 | 20,14 → 20,52 | 2,91 → 3,19 | 73 → 80 % | 0 → 2 |
| 2026 | ≈ 28–30 | 36,02 → 37,74 | 32,61 → 39,72 | 28,54 → 30,46 | 4,07 → 4,69 | 63 → 63 % | 0 → 3 |

Dieser Lauf noch mit dem ersten Handgeld-Stand (ablösefrei ½–1 Jahresgehalt, ohne Deckel): ab 2015 einzelne Vereine
im Minus (bis 5 Vereine, tiefstes −20 % des Umsatzes 2027; vorher bis 3/−15 %). Danach Handgeld ablösefrei auf
¼–¾ Jahresgehalt gesenkt und für knappe KI-Vereine gedeckelt; Kontrolle siehe Start 2014.

**Neues Spiel 2026, 5 Saisons** (Startgehälter + KI-Haushalt; nachher mit Kurve/Deckel 1,4, vor dem Handgeld-Deckel):

| Jahr | Liga Top 1 | Liga Top 10 | Liga Median | Welt Top 10 | Welt Top 50 | Minus |
|---|---|---|---|---|---|---|
| 2026 (Start) | 30,3 → 31,4 | 16,7 → 17,6 | 3,1 → 3,1 | 25,0 → 25,5 | 17,9 → 18,2 | 0 → 0 |
| 2027 | 31,5 → 32,7 | 19,4 → 20,0 | 3,3 → 3,0 | 26,2 → 26,7 | 18,8 → 19,0 | 0 → 0 |
| 2028 | 39,2 → 38,3 | 27,6 → 28,6 | 5,0 → 5,0 | 31,3 → 31,3 | 23,1 → 23,6 | 0 → 0 |
| 2029 | 40,1 → 42,0 | 29,3 → 29,4 | 5,0 → 4,9 | 39,4 → 39,2 | 27,0 → 28,3 | 1 → 1 |
| 2030 | 41,3 → 52,2 | 30,9 → 31,3 | 5,3 → 5,4 | 39,3 → 42,1 | 30,1 → 31,1 | 1 → 1 |

**Spiel ab 2014, 13 Saisons** (Endstand mit Handgeld-Deckel):

| Jahr | Liga Top 1 | Liga Top 10 | Liga Median | Welt Top 10 | Quote | Minus (tiefstes) |
|---|---|---|---|---|---|---|
| 2014 | 10,02 → 13,00 | 6,55 → 7,50 | 1,31 → 1,24 | 8,68 → 10,73 | 0 → 0 % | 0 (0 %) → 0 (0 %) |
| 2016 | 14,63 → 16,22 | 12,01 → 12,93 | 2,49 → 2,44 | 12,35 → 14,08 | 41 → 39 % | 0 (0 %) → 0 (0 %) |
| 2018 | 19,04 → 26,60 | 16,62 → 17,21 | 3,51 → 3,26 | 17,74 → 17,52 | 63 → 65 % | 0 (0 %) → 0 (0 %) |
| 2020 | 28,33 → 32,37 | 19,52 → 23,68 | 4,18 → 3,57 | 20,78 → 23,85 | 70 → 66 % | 2 (-11 %) → 1 (-3 %) |
| 2022 | 27,39 → 34,50 | 22,17 → 21,98 | 3,72 → 3,30 | 25,58 → 26,10 | 81 → 79 % | 0 (0 %) → 0 (0 %) |
| 2024 | 32,45 → 45,30 | 28,75 → 29,30 | 5,04 → 4,38 | 31,82 → 30,00 | 65 → 63 % | 1 (-5 %) → 0 (0 %) |
| 2025 | 33,84 → 51,76 | 29,51 → 31,26 | 5,64 → 4,91 | 34,96 → 33,29 | 65 → 63 % | 1 (-12 %) → 1 (-5 %) |
| 2026 | 41,06 → 49,11 | 32,48 → 32,72 | 4,99 → 4,93 | 38,23 → 38,87 | 60 → 63 % | 0 (0 %) → 0 (0 %) |
| 2027 | 46,23 → 47,31 | 34,62 → 32,92 | 5,73 → 5,65 | 38,30 → 38,81 | 60 → 60 % | 0 (0 %) → 0 (0 %) |

Über alle 14 Saisons: höchstens 5 → 1 Vereine im Minus, tiefster Stand -20 → -5 % des Umsatzes – keine Pleitewelle.

Ergebnis:
- **Kurve**: Die Spitze liegt jetzt in jeder Epoche nahe an der Recherche – 1985 Welt Top 10 0,94 Mio. DM (Ziel ≈ 1),
  1995 3,5 Mio. DM, 2010 12,5 Mio. €, 2015 19,6 Mio. € (vorher 15,3). 2000 bleibt mit 8,9 Mio. DM etwas unter dem Ziel,
  2020 mit 22,9 Mio. € ebenfalls. Breite (Median) und Personalquote praktisch unverändert.
- **2026**: Im langen Spiel verdienen die Top 10 der Welt ≈ 38 Mio. €, der Bestverdiener der Liga ≈ 40 Mio. € – deutlich
  über 23 Mio. €. Im neuen Spiel 2026 liegen sie zum Start bei ≈ 25,5 Mio. € (Top 1 der Liga 31 Mio. €) – das
  entspricht der Wirklichkeit 2025/26 (Top 10 ≈ 23,5–25,6 Mio. €, Top 1 ≈ 32 Mio. €).
- **Spielerliga über der echten Bundesliga**: Liga Top 10 im langen Spiel 2026 ≈ 30 Mio. € (echte Bundesliga ≈ 15–17),
  Top 1 ≈ 40 Mio. € – große Vereine zahlen Stars bis 1,4 × Markt, solange der Umsatz reicht.

## 4. Befunde außerhalb des Gehaltsmodells (offen)

- **Sprung nach dem Start**: Im neuen Spiel 2026 steigt Welt Top 10 in drei Jahren von 25 auf 39–42 Mio. € – auch
  vorher (25 → 39). Ursache: Die Weltspieler starten mit Stärke höchstens 88 (Startdaten), im langen Spiel stehen die
  Besten bei 89–92 (Maßstab Weltspitze); dazu das bekannte zu hohe Umsatzniveau bei spätem Start (wages.md §4).
  Gehört zu Weltpool/Startdaten bzw. Finanzniveau, hier nicht geändert.
- Pascals Wunsch „2026 deutlich über 23 Mio.“ trifft im langen Spiel zu; im neuen Spiel 2026 liegt der Top-10-Schnitt
  zum Start bei ≈ 25 Mio. € (wie in der Wirklichkeit), höher nur über stärkere Startdaten der Weltstars.

## Quellen

1. fussball-geld.de, Gehaltsentwicklung in der Bundesliga: <https://fussball-geld.de/gehaltsentwicklung-in-der-bundesliga/>
2. bpb, Der lange Weg zum Profi: <https://www.bpb.de/themen/sport/bundesliga/160779/der-lange-weg-zum-profi/>
3. Calcio e Finanza, Quanto guadagnava Maradona al Napoli nel 1986: <https://www.calcioefinanza.it/2020/11/25/quanto-guadagnava-maradona-al-napoli-nel-1986/>
4. web.de nach Matthäus („Transfer-Insider“), frühere Gehälter: <https://web.de/magazine/sport/fussball/matthaeus-einblicke-frueheren-gehaelter-spieler-41342812>
5. inkl/FourFourTwo, Gehälter früherer Stars (Zidane 2001, Maradona 1990, Pelé 1975): <https://www.inkl.com/news/messi-and-ronaldo-s-monster-salaries-compared-to-zidane-maradona-and-past-stars>
6. SPORTbible, Bestbezahlte Spieler 1999 (Grafik nach Reddit, unbestätigt): <https://www.sportbible.com/football/football-news/highest-paid-players-premier-league-la-liga-1999-449515-20250327>
7. Khel Now nach Capology, Top 25 der Top-5-Ligen 2026: <https://khelnow.com/football/world-football-highest-paid-footballers-europes-top-five-leagues-in-202601>
8. SPORTbible nach Marca, Top 30 der Top-5-Ligen (2021/22): <https://www.sportbible.com/football/the-30-highestpaid-players-in-the-top-five-leagues-revealed-20220331>
9. SPORTbible nach L'Équipe, Europas Bestbezahlte 2022/23: <https://www.sportbible.com/football/europes-highest-paid-players-eden-hazard-erling-haaland-371821-20230504>
10. FootballTransfers nach L'Équipe, Europas Bestbezahlte 2026: <https://www.footballtransfers.com/en/transfer-news/uk-premier-league/2026/04/mbappe-vini-jr-edge-haaland-in-europe-salary-rankings>
