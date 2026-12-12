# KI-Leihen: Ziele und Mengen je Epoche (12/2026)

Wunsch Pascal: KI-Vereine verleihen realistisch, auch ins Ausland, an Zweitligisten und an noch tiefer spielende Vereine.
Umsetzung `game/aiLoansWorld.ts` (Ziele), `game/aiLoans.ts` (Markttage), `game/worldTransfers.ts` (Leihen der Weltvereine).

## Quellen
- CIES Football Observatory, Monthly Report 48 (2019): Vereine der fünf großen Ligen nehmen im Schnitt 2,62 Leihspieler je Saison auf (2009–14), 3,09 (2014–19). https://football-observatory.com/IMG/sites/mr/mr48/en/
- CIES Monthly Report 83 (2023): 3 178 verliehene Spieler in 75 Ligen; je stärker ein Verein, desto mehr verleiht er (Spitze Arsenal 25). https://football-observatory.com/Global-analysis-of-player-loans
- Econofútbol (Transfermarkt-Daten 2013–2025, 8 Topligen): ≈ 39 % aller Wechsel sind Leihen (siehe docs/research/free-transfers.md).
- Vor den 90ern: Leihen in Deutschland selten (data/loanRules.ts `loanFrequency`, Begründung dort).
- CIES MR48: Leihspieler je Verein und Saison Serie A 4,87, La Liga 3,85; Höchstwerte je Verein 1. Liga 7, Ligue 1 8; Alter der Leihspieler 1. Liga Ø 23,1; nach der Leihe 29,6 % zurück, 27 % erneut verliehen, 43,4 % fest gewechselt.
- Wilke (2024): Stichprobe 1. Liga 2017/18 + 2018/19: 227 Leihen, davon 160 verliehen und 67 ausgeliehen (je Saison ≈ 4,4 raus und ≈ 1,9 rein je Verein); 2023/24 228 Leihen (beide Seiten gezählt).
- FourFourTwo „A bizarre history of loans“: England ab 1966 Leihen nur zwischen verschiedenen Ligen (anfangs zwei je Saison), Beschränkung fiel 2003. https://www.fourfourtwo.com/features/a-bizarre-history-loans-where-did-it-really-all-begin

## Soll (Erstligist, verliehene Spieler je Saison, grob)
| Epoche | je Verein | Ziele |
|---|---|---|
| 1975–84 | 0,3–0,6 | fast nur im Land, meist eine Klasse tiefer |
| 1985–94 | 0,6–1,2 | im Land, vereinzelt Nachbarländer |
| 1995–2004 | 1–2 | jede fünfte ins Ausland |
| ab 2005 | 2,5–4 | gut jede vierte ins Ausland (AT/CH/NL/BE bevorzugt), 2. Liga bleibt Hauptziel |

Zielmix `loanDestMix` (Liga / Klasse tiefer / noch tiefer / Ausland): vor 1990 30/47/17/6, 1990–2004 22/42/16/20, ab 2005 14/38/18/30.
Vereinfachung: Die Anteile sind Schätzungen aus Einzelsaisons, keine Zählung.

## Messung
`AI=1 SPEED=1 node scripts/sim.mjs 12` und `AI=1 SPEED=1 START=2005 node scripts/sim.mjs 6`: Zeile „Leihen … (Liga, Klasse tiefer, noch tiefer, Ausland …) | Welt-Leihen n (Ausland x %)“.
Ergebnis 12/2026 (Seed 1975, 18 Erstligisten, Leihen je Saison in der Spielerliga):
- 1975–84: Ø 8 (0,45 je Verein), fast alle eine Klasse tiefer, Ausland 0–1; Welt-Leihen ≈ 250, 5 % über die Grenze.
- 1995–2000: Ø 23 (1,3 je Verein), Ausland ≈ 30 %; Welt-Leihen ≈ 1 200–1 800, ≈ 20 % über die Grenze.
- 2005–10: Ø 54 (3 je Verein), Klasse tiefer ≈ 38 %, noch tiefer ≈ 15 %, Ausland ≈ 37 %, eigene Liga ≈ 10 %; Welt-Leihen ≈ 1 400–2 300, ≈ 38 % über die Grenze.
- Leihrunde und Sonntags-Einsätze kosten wenige Millisekunden (test:loans); die Spitzen über 0,8 s im Sim-Bericht gibt es auch schon ohne die Änderung.

## Kalibrierung 12/2026 (Ausleihen, Kaufpflicht, Mengen)
Vorher verliehen die Vereine der Spielerliga ab 2010 ≈ 2,3 Spieler je Saison, ausgeliehen haben sie fast nie (≈ 0,1 je Verein, nur innerhalb der Liga). Neu:
- `game/aiLoansIn.ts`: Ausleihen aus dem Ausland (bzw. von höherklassigen Heimatvereinen), Soll `loanInTarget` je Epoche × Land.
- Verleihen ab 2005 bis 2, ab 2015 bis 3 Spieler unter die Mindestgröße (`lendBelowMin`), je Markttag bis 4 (ab 2015); nie unter die Pflichtzahl Einheimischer.
- Kaufpflicht ab 2010 (≈ 12–14 % der Leihen), ab 1990 vereinzelt zwei Spielzeiten, England bis 2002/03 keine Leihen innerhalb der Liga.
- Engpass, der die Ausleihen bremst: Ab 2006 mindestens zwölf Einheimische – viele KI-Kader liegen knapp darüber und dürfen dann nur Landsleute ausleihen.

Messung `AI=1 node scripts/sim.mjs 50` (Seed 1975) und `AI=1 START=2010 node scripts/sim.mjs 15`, Zeile „LEIHSTAND 1.2.“ (18 Erstligisten, je Saison):
| Epoche | neu verliehen (vorher → nachher) | ausgeliehen im Kader 1.2. (vorher → nachher) | Soll raus / rein je Verein |
|---|---|---|---|
| 1975–84 | 9 → 8 | 1,4 → 0,6 | 0,3–0,6 / fast 0 |
| 1985–94 | 13 → 17 | 1,3 → 1,5 | 0,6–1,2 / ≈ 0,1 |
| 1995–2004 | 32 → 33 | 1,3 → 7,6 | 1–2 / ≈ 0,5 |
| 2005–14 | 40 → 66–78 (3,7–4,3 je Verein) | 1,8 → 19–24 (1,1–1,4 je Verein) | ≈ 4 / ≈ 1,5–2 |
| ab 2015 | 40 → 67–85 (3,7–4,7 je Verein) | 1,8 → 22–28 (1,3–1,6 je Verein) | 4–5 / ≈ 2 |
Kaufpflicht ab 2010 ≈ 5–11 laufende je Saison; fest übernommen (Option/Pflicht) ≈ 10–16 je Saison.
