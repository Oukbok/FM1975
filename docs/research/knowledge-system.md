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

## Stufe 2 (Wunsch Pascal): internationale Präsenz, Spannen überall, verdeckte Werte eigener Spieler

### Internationale Präsenz (`game/fameIndex.ts`)

„Andere Ligen umfassender simulieren, sodass man die Top-Clubs genauso kennt wie Vereine, die in
der Champions League spielen und oft in den Medien sind; international bekannte Spieler sehr
bekannt.“ Der frühere Ruhm-Zuschlag (nur Stärke ≥ 72) ist ersetzt durch eine Präsenz P 0..1 je
Spieler:

- Verein: Größe (`world.meta.size` bzw. Ruf), Stärke, Europapokal der laufenden + vier
  archivierten Saisons (Teilnahme, erreichte Runden, Titel; Landesmeister 1, Pokalsieger 0,75,
  UEFA 0,65; jüngere Saisons zählen mehr – auch die Hintergrund-Spiele aus `engine/euroLight.ts`).
- Spieler: Stärke im Weltvergleich (Top 20 = 1, Platz 400 = 0), Nationalspieler (Platz unter den
  besten 23 seiner Nation, gewichtet mit der Stärke der Nation; volle Spieler auch Länderspiele/
  Turniere), Auszeichnungen (Kristallstern Top 3/10, Goldener Schuh Top 3, Elf der Saison).
- Epoche `intlEra`: Höchstwert aus der Präsenz 0,85 (1975) → 0,97 (ab 1985 = genau),
  halb bekannte Spieler profitieren 1975 zu 45 %, 1990 (Fernsehen) 70 %, 2005 (Internet) 85 %,
  ab 2015 voll.
- Kenntnis = 1 − (1 − bisherige Kenntnis ohne Ruhm) × (1 − Präsenz-Kenntnis).

Messung `node scripts/run-ts.mjs tests/knowledge-fame.ts` (fremde Erwachsene; Top 50 = stärkste
außerhalb des eigenen Vereins; Europapokal = Spieler der laufenden Teilnehmer ohne Top 50).
Ø Kenntnis (Anteil ≥ 0,9), vorher → nachher:

| Stand | Top 50 der Welt | Europapokal-Teilnehmer | eigene Liga | Rest |
|---|---|---|---|---|
| 1975 (neues Spiel) | 0,54 (0 %) → 0,87 (36 %) | 0,13 → 0,20 | 0,52 → 0,54 | 0,07 → 0,08 |
| 1978 (Test 3 Jahre) | 0,64 (50 %) → 0,93 (52 %) | 0,21 → 0,36 | 0,74 → 0,74 | 0,10 → 0,11 |
| 1985 (Test 10 Jahre) | 0,60 (36 %) → 0,94 (82 %) | 0,24 → 0,40 | 0,80 → 0,81 | 0,13 → 0,15 |
| 1995 (Test 20 Jahre) | 0,67 (38 %) → 0,95 (88 %) | 0,30 → 0,46 | 0,81 → 0,83 | 0,19 → 0,21 |
| 2005 (Test 30 Jahre) | 0,66 (18 %) → 0,96 (94 %) | 0,38 → 0,55 | 0,84 → 0,85 | 0,25 → 0,26 |
| 2025 (Test 50 Jahre) | 0,78 (20 %) → 0,96 (100 %) | 0,47 → 0,60 | 0,88 → 0,88 | 0,35 → 0,36 |

Vorher kannte man ausländische Weltstars kaum (1985: 0,46; 2005: 0,63), deutsche dagegen ganz;
jetzt sind die Top 50 ab Mitte der 80er praktisch genau bekannt, Spieler kleiner Auslandsvereine
bleiben fast unverändert wenig bekannt.

### Spannen für Stärke, Attribute und Eignung

`spanAround` (playerPool.ts): Breite B = 20 (Attribute 24) × (0,97 − k)/0,94, Lage f ∈ [0, 1)
fest je Spieler und Wert aus der ID (gleichverteilt): lo = v − round(f·B), hi = v + round((1−f)·B).
Steigt die Kenntnis, wandern beide Enden monoton zum wahren Wert; er liegt immer in der Spanne;
ab k 0,97 genau. Die Stärke-Spanne des Transfermarkts (`estimate`) nutzt dieselbe Rechnung –
vorher lag die Spanne um einen verschobenen Mittelwert, der wahre Wert konnte außerhalb liegen.

Anzeige über `shownPlayer` (Proxy mit den Mitten) in Profil (alle Reiter; Verlauf, Bewertungen,
Attribut-Veränderungen und Trendpfeile nur bei eigenen/genau bekannten Spielern), Infokarte,
Vereinsprofil (Reihenfolge, Mannschaftsteile, Stärkste Spieler), Gegner-Seite, Leihen,
Verhandlungstisch Leihe, Textmodus-Bank des Gegners, Transferfenster-Popup, Newscenter.

### Verdeckte Werte eigener Spieler

`hiddenKnowledge` (hiddenTraits.ts): eigene Spieler 0,25 + 0,4 × Genauigkeit des Stabs (wie beim
Potenzial: Scouts/Trainerteam/Torwarttrainer), je volle Saison im Verein ein Drittel der Lücke bis
0,95, nach drei vollen Saisons 1 (kein Schätzfehler). Zugehörigkeit wie beim Potenzial
(`seasonsAtClub`: Harmonie-Vorgeschichte, Jugend zählt mit). Vorher: 0,25 + 0,3 je Jahr, höchstens
0,95 – nie genau.

## Stufe 3 (Wunsch Pascal): Geschwindigkeit je Attribut, Geld, Ø Elf, Positionsvertrautheit

- **Attribute** (`data/attrKnowledge.ts`, `attrRule` in knowledge.ts): Klasse *sichtbar* (Abschluss,
  Tempo, Antritt, Kopfball, Technik, Dribbling, Flanken, Standards, Reflexe, Abschlag) genau ab
  Kenntnis ≈ 0,66, Breite 18; *mittel* (Passspiel, Zweikampf, Körperkraft, Ballannahme …) ab 0,82,
  Breite 24; *verdeckt* (Ausdauer, Konzentration, Entscheidungen, Nervenstärke, Stellungsspiel,
  Einsatz, Teamgeist, Führung …) ab 0,95, Breite 30. Je Spieler und Attribut fester Zufall ±0,07
  auf die Schwelle, ×0,8–1,2 auf die Breite (Schwelle höchstens 0,97). Breite = scale × (thr − k) /
  (thr − 0,03): monoton fallend, ab der Schwelle genau, wahrer Wert immer drin (`spanAround(…, thr)`).
  Messung (fremde Spieler mit Kenntnis 0,7–0,88): Abschluss genau 223 / Ausdauer genau 5 von 223
  (Test 3 Jahre), 130 / 2 von 131 (liga1-2025).
- **Marktwert/Gehalt** (`game/knownMoney.ts`): Geld-Kenntnis m = 1 − (1 − k) × (eigene Liga 0,3,
  sonst 1) × (1 − Präsenz-Kenntnis); Breite W = (0,93 − m)/0,9, unter ±2 % genau; lo = v/(1 + f·W),
  hi = v·(1 + (1 − f)·W). Eigene Liga: 228/228 (1978) bzw. 278/292 (2025) innerhalb ±12 %, meist
  genau; Top 20 der Welt genau 20/20; übrige fremde Spieler Spanne. Transfermarkt nutzt dieselbe
  Rechnung (vorher: verschobener Mittelwert, wahrer Wert nicht immer drin).
- **Ø Stärke** (`bestEleven`): Ø der stärksten Elf nach Schätzung; „≈“ mit Tooltip, wenn mehr als
  die Hälfte Kenntnis < 0,45 hat (1978: 16 von 34 fremden Vereinen, 2025: 0 von 31).
- **Positionsvertrautheit** (`famSpan`): Stammposition genau, andere Positionen Spanne (genau ab
  ≈ 0,86 ± 0,07, Breite 40); Anzeige sichere Stufe (Untergrenze) + weißer Anteil (`--star-est`).

Verläufe (Stärke-Kurve, Bewertungen) bleiben eigenen/genau bekannten Spielern vorbehalten.

Test: `npm run test:knowledge` (`tests/knowledge-test.ts`).
