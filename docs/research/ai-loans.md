# KI-Leihen: Ziele und Mengen je Epoche (12/2026)

Wunsch Pascal: KI-Vereine verleihen realistisch, auch ins Ausland, an Zweitligisten und an noch tiefer spielende Vereine.
Umsetzung `game/aiLoansWorld.ts` (Ziele), `game/aiLoans.ts` (Markttage), `game/worldTransfers.ts` (Leihen der Weltvereine).

## Quellen
- CIES Football Observatory, Monthly Report 48 (2019): Vereine der fünf großen Ligen nehmen im Schnitt 2,62 Leihspieler je Saison auf (2009–14), 3,09 (2014–19). https://football-observatory.com/IMG/sites/mr/mr48/en/
- CIES Monthly Report 83 (2023): 3 178 verliehene Spieler in 75 Ligen; je stärker ein Verein, desto mehr verleiht er (Spitze Arsenal 25). https://football-observatory.com/Global-analysis-of-player-loans
- Econofútbol (Transfermarkt-Daten 2013–2025, 8 Topligen): ≈ 39 % aller Wechsel sind Leihen (siehe docs/research/free-transfers.md).
- Vor den 90ern: Leihen in Deutschland selten (data/loanRules.ts `loanFrequency`, Begründung dort).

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
- Leihrunde und Sonntags-Einsätze kosten wenige Millisekunden (test:loans); die Spitzen über 0,8 s im Sim-Bericht gibt es gleich schon ohne die Änderung.
