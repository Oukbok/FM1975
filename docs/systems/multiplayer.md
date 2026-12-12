# Mehrspieler (Hot Seat, später online über Steam)

Wunsch Pascal 12/2026: erst Hot Seat (2–4 Personen an einem Rechner), später online über Steam. Bauplan mit Befund, Ablauf und Aufwand: Projektordner `konzepte/multiplayer-bauplan.md`. Entscheidungen Pascal (12.12.2026): Steam-Erfolge nur fürs angemeldete Konto; 2–4 Personen; die Zeit läuft, bis für irgendeine Person ein Halt fällig wird, der auch im Einzelspiel anhalten würde, dann hält sie für alle; jede Person führt einen eigenen Verein (im Spielstart für die anderen live ausgegraut).

## Stand

- **Schritt 1 „Wer ist Mensch“ (begonnen):** `game/humanData.ts` – `humanIds`, `activeHumanId`, `humanClubIds`, `isHumanClub`, `HumanBundle.clubId` (heute nur für weitere Menschen; der Verein am Zug bleibt `g.managedClubId`). KI-Ausschlüsse und „menschlich geführt“-Abfragen in `src/game` (Trainerkarussell, Weltinvestoren, Geschichtssteuerung, Reserve-Pyramide, Weltpool, Stäbe, Sponsoring, Ausländerregel, Buchungs-Detail …) und `engine/clubEconomy.ts` (`AiEconomyContext.humanClubIds`) fragen `isHumanClub`. Offen: `involvesPlayerClub`/eigene Spiele (Schritt 6) und Stellen, die beim Menschen Einzeldaten wie `g.staff` lesen (Schritt 2/3).
- **Schritt 2a (Zugriff gebündelt):** Felder des geführten Vereins (`staff`, `trainingPlan`, `budget`, `marketing*`, `activities`, `environment`, `youthCamps`, Jugend-Notizen …, Liste `ClubMgmtKey`) nur über `clubMgmt(g)` (`game/clubMgmt.ts`), Felder der Person (`manager`, `career`, `private`, Nationaltrainer, `scouting`, Merklisten, gespeicherte Taktiken, laufende Gespräche, Postfach `messages` …, Liste `PersonKey`) nur über `personOf(g)` (`game/person.ts`). - **Schritt 2b (Ablage, 12/2026):** Vereinsfelder liegen in `g.mgmt[clubId]` (Typ `ClubMgmtFields` in `game/state.ts`), Personenfelder in `humans[id]` (`PersonFields`, `HumanBundle` erweitert sie). `Game` kennt die Felder nicht mehr – direkter Zugriff fällt beim Typprüfen auf. Alte Stände: `bundlePerson`/`bundleClubMgmt` ganz am Anfang von `prepareLoadedGame` (idempotent), neue Spiele: gleich nach dem Aufbau in `createNewGame` (Literal als `FlatGame`). Vereinswechsel über `setManagedClub` (Bündel zieht mit um, wie vorher). Global geblieben (gehören nicht dem Menschen): `firedMilestones`, `unlockedFeatures`, `euphoria`, `transferInstallments`.
- Schritte 3–8 offen (Felder je Person/je Verein, Tagesablauf je Mensch + Postfach mit Empfänger, Spielstart, Zugwechsel, Spieltage, Mensch↔Mensch, Feinschliff).

## Regeln für neuen Code (ab 12/2026)

- „Ist das ein menschlich geführter Verein?“ nie über `=== g.managedClubId`, sondern `isHumanClub(g, id)`. `g.managedClubId` heißt „Verein der Person am Zug“ (Anzeige, eigene Seiten).
- Daten des Menschen gebündelt in `humans[id]` (`humanData(g)`), Daten des geführten Vereins je Verein, nicht lose im Spielstand. Bestehende Felder nur über `clubMgmt(g)` / `personOf(g)` lesen und schreiben, nie `g.staff`, `g.career` … direkt.
- Neuer Zufall über `engine/worldRandom.ts` `rng(seed)`, nicht `Math.random` (Online-Pfad braucht gleiche Rechnung auf allen Rechnern).

## Prüfen

- Unsichtbare Umbauten: `node scripts/run-ts.mjs tests/state-hash.ts 400` auf `main` und auf dem Zweig (auch `AUTO=1`, `YEAR=2005`), die HASH-Zeilen müssen gleich sein (Bündel werden vor dem Hash flach gelegt, Schlüssel sortiert). `GUARD=1` lässt jeden Zugriff auf alte flache Felder werfen.
- Tests und Skripte werden nicht von `npm run check` geprüft: vor Umbauten an Feldern einmal `tsc` mit `tests/**/*.ts` laufen lassen und mit `main` vergleichen. Dazu `npm run check`, `npm run test:season`.
