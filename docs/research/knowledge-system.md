# Wissenssystem – wie gut kennt dein Verein einen Spieler?

Wunsch Pascal: „ein einziges Wissenssystem“. Vorher wurde die Kenntnis über einen Spieler an
drei Stellen unterschiedlich gerechnet; derselbe Spieler zeigte je nach Seite andere Spannen.

## Vorher (Bestandsaufnahme)

| System | Rechnung | Leser |
|---|---|---|
| (a) Scout-Spanne am Spieler | `engine/scouting.ts` `updateScoutEstimate` schreibt `scoutedPotentialMin/Max` (fremde: Qualität 0,2 beim Spielstart/Bewertungsrunde, fester `development.scoutBias`; eigene: `game/potentialKnowledge.ts` `refreshOwnEstimates` – Scouts/Trainerteam, Jahre im Verein, nach 3 Saisons genau; eigene Jugend: `engine/youthWeekly.ts`) | `scoutRange`/`ScoutStarBar`/`ScoutStars`/`scoutMid` (views/shared.tsx) in Kader, Profil (Kopf, Entwicklung, Scoutbericht), Infokarte, Vereinsprofil-Kader, Training, Reserve, Gespräch; Vertrags-/Bewertungsfenster; Engine: `youthWeekly`, `youthScouting`, `youthTeams`, `coachingGame`, `youthInvest`, `youthCamps`, `playerSearch` |
| (b) Pool-Kenntnis | `game/playerPool.ts` `knowledge` 0..1 (Liga, Medien je Epoche, Ruhm, Duelle 3 Jahre, Scouting-Stab, Software/Abos, Auslandsscouts, Gespräch, Bericht) + `estimate` (Spannen Stärke/Potenzial/Wert, fester Schätzfehler je ID; volle Spieler: Potenzial aus (a), ab k 0,75 auf ±0,25 verengt) | Transfermarkt-Tabelle (`marketView`), Spielerinfo-Box, Spielerpool, Scouting-Seite, Jugend fremder Vereine, Charakter (`characterView`), Rechtsklick-Menü/Verhandlung (`estimateFor`) |
| (c) `scoutKnowledge` | `game/transferTalks.ts`: 0,25 + Scouting × 2,5 + Transferliste + Gespräch – unabhängig von Liga/Ruhm/Bericht | Infokarte/Profilkopf (Charakter-Typ ab 0,35), Reiter Wünsche (ab 0,55), Verhandlungstisch (Schätzung der Forderung, Hebel, „Kenntnis deines Stabs“), verdeckte Werte (`hiddenTraits`, × 0,8) |

Folgen: Profil/Infokarte zeigten bei gut bekannten Ligaspielern die breite Spanne aus (a), der
Transfermarkt die verengte aus (b); die Infokarte sagte „Charakter noch unbekannt“, während die
Spielerinfo-Box die Charakterwerte schon zeigte; der Verhandlungstisch meldete „Kenntnis gering“
bei Spielern, die der Markt als „bekannt“ führte.

## Nachher (eine Quelle: `game/knowledge.ts`)

- `knowledgeOf(g, p | id)` – Kenntnis 0..1. Eigener (auch verliehener) Spieler = 1, sonst die
  Regeln aus `playerPool.ts` `knowledge` (unverändert, dazu je Gesprächsrunde mit dem Spieler
  +0,1, höchstens +0,2 – vorher nur in (c)). Spieler außerhalb des Pools (vereinslos, alte
  `w_*`-Kader) über eine erzeugte Zeile `rowForPlayer` (früher `rowsFor` in marketView.ts).
- `knowledgeView(g, p | id)` – Spannen Stärke/Potenzial/Wert = `estimate(zeile, k)`; Weltspieler
  bleiben Weltspieler-Zeilen, auch wenn für ein Gespräch ein voller Spieler angelegt ist.
- `potentialSpan(g, p)` / `starSpan(e)` – Sterne-Spanne in Viertelsternen wie im Transfermarkt;
  eigener Spieler = gespeicherte Spanne aus potentialKnowledge.ts (Regeln unverändert: Scouts/
  Trainerteam, Jahre im Verein inkl. Harmonie-Vorgeschichte, nach 3 Saisons genau). Ohne
  Spielstand (Editor) die gespeicherte Spanne.
- `personaKnown`, Schwellen `KNOW`: Charakter-Typ 0,35, Charakterwerte grob 0,45 / genau 0,9,
  Wünsche/Haltung 0,55.
- `scoutKnowledge` (transferTalks.ts) und `characterKnowledge` (characterView.ts) sind dünne
  Weiterleitungen; `estimateFor` (playerPool.ts) ist entfallen.
- Verdeckte Werte fremder Spieler (`hiddenTraits.ts`): Kenntnis × 0,45 (+ Karriere, höchstens
  0,7) – ungefähr das alte Niveau, damit nichts Verdecktes zusätzlich offenliegt.

Spielstand: keine neuen Felder, keine Migration. Die gespeicherten Scout-Spannen schreibt weiter
nur (a); Engine/KI lesen sie wie bisher (Fingerabdruck `FP=1` vorher/nachher identisch).

## Was sich sichtbar ändert

- Profil, Infokarte, Vereinsprofil-Kader, Rechtsklick-Menü und Verhandlungstisch zeigen beim
  Potenzial dieselbe Spanne wie Transfermarkt/Spielerinfo-Box (gut bekannte Ligaspieler:
  enger, Vorlage 1978: 321 von 750 fremden Spielern).
- Infokarte: Charakter-Typ nach derselben Kenntnis wie überall (vorher fast nie bekannt).
- Verhandlung/Reiter Wünsche: „Kenntnis deines Stabs“ = Markt-Kenntnis (Ø ≈ 0,25 → ≈ 0,6 bei
  Spielern mit vollem Kader); Schätzung der Forderung entsprechend enger.
- Verliehene eigene Spieler gelten im Transfermarkt als bekannt.

## Offen (Entscheidung Pascal)

Stärke, Attribute und Marktwert fremder Spieler stehen in Profil, Infokarte und Vereinsprofil
weiterhin exakt; nur Transfermarkt/Spielerpool/Spielerinfo-Box/Rechtsklick/Verhandlung zeigen
Spannen. Sollen sie überall Spannen sein, müssten auch die Attribute im Profil verdeckt werden.

Test: `npm run test:knowledge` (`tests/knowledge-test.ts`).
