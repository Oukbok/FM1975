# Spielerwerte, Positionen, Persönlichkeit (Umbau 12/2026)

Dauerhafte Beschreibung des Systems „Spielerwerte 2.0“ (Wunsch Pascal 01.12.2026: „Speichere dieses System irgendwo ab, damit es immer nachlesbar bleibt“). Grundlage ist das Konzept `konzepte/spielerwerte-und-positionen.md` (Projektordner) mit Pascals Entscheidungen. Umsetzung in Teilen; dieser Text beschreibt nur, was im Code **steht**. Offene Teile stehen am Ende.

## Grundsätze (Entscheidungen Pascal)

- Eigene Begriffe statt der eines bekannten Manager-Spiels: **Spielgespür** (Spiel lesen), **Laufwege** (Angriff ohne Ball), **Ablaufen** (Torwart kommt heraus), **Vorzeigeprofi** (Merkmal). „Rolle“ nur für die taktische Rolle auf einer Position; der Stand im Kader heißt **Kaderstatus**.
- Mehr als eine 99 ist eine Ausnahme. Stärke-Zahlen der Weltspitze bleiben (Nr. 1 ≈ 91–93, Nr. 10 ≈ 89).
- Persönlichkeit ändert sich nur mit Grund (Bewertungsrunde oder Nachricht in der Zentrale).
- Verdeckte Werte nie als Zahl; Merkmale ohne Zahlen.

## Teil 1 – Fuß, Schusskraft, Teambonus, Profil, Kaderstatus, Spielertyp (umgesetzt)

| Thema | Regel | Code |
|---|---|---|
| Starker Fuß | Zählt **nicht** in Positionseignung oder Vertrautheit. Seitenwechsel (RV → LV) kostet über `sideFactor` 15 % Lerntempo/Verwandtschaft, unabhängig vom Fuß. | `engine/positions.ts` `positionSuitability`, `engine/positionSkill.ts` `sideFactor` |
| Fuß im Spiel | Erwarteter Anteil schwacher Fuß je Aktion (Pass 22 %, Flanke zentral 30 % / starke Seite 10 % / andere Seite 60 %, Schuss zentral 30 % / starke Seite 35 % / andere Seite 20 %) × 12 % Abzug. Beidfüßig = kein Abzug. Kein Zufall → Zufallsfolge unverändert. | `engine/match/skills.ts` `footF`, `WEAK_FOOT` |
| Schusskraft | Jeder Schuss außer Kopfball/Elfmeter: Torchance × (1 + (Schusskraft − 72) / 300), begrenzt 0,85 … 1,12. | `engine/match/actions.ts` `powF`, `traits.ts` `REF.power` |
| Teambonus | Führungsspieler wirkt nur auf seinen Mannschaftsteil (TW/Abwehr → Abwehr, Mittelfeld → Kontrolle, Angriff → Angriff), Bronze 0,5 / Silber 1 / Gold 2 %, je Teil höchstens 3 %. | `engine/teamBoost.ts` `teamBoostOf`, `unitOfGroup` |
| Profil | Werte ohne Einfluss auf die gewählte Position grau (`pp-tier-none`); Kern dunkelgrün, wichtig hellgrün. | `components/player/SkillsPanel.tsx`, `28-positions.css` |
| Kaderstatus | Anzeige-Begriff für die Kader-Rolle (Schlüssel im Spielstand bleiben `role…`). | `engine/squadRoles.ts`, `data/wikiRoles.ts` |
| Spielertyp | Typ je Positionsrolle nach Werten **über dem Erwartbaren** (Stärke + Gewicht der Position) und Körper: Abwehrturm ≥ 185 cm, Kopfballungeheuer ≥ 186, Brecher ≥ 185, Wandspieler ≥ 182, Strafraumbeherrscher ≥ 188, Wusler ≤ 176, Dribbelkünstler ≤ 182; mitspielender Torwart erst ab 1992. Ohne klaren Typ: neutrale Positionsbezeichnung. Bei fremden Spielern erst mit Kenntnis. | `engine/playerType.ts`, Anzeige `components/player/shared.tsx` `playerTypeLabel` |

## Teil 2a – Paradewerte, Deckel, Aufwertung nach Gründen (umgesetzt)

**Paradewerte** (`engine/attrCaps.ts` `paradeAttrsOf`, Feld `Player.paradeAttrs`): 0–2 je Spieler (10 % keiner, 60 % einer, 30 % zwei), beim ersten Gebrauch fest aus der ID und den höchsten unter den fünf wichtigsten Werten der Stammposition. Nur Paradewerte erreichen 99 und wachsen bevorzugt (× 1,8). Im Profil **nicht** markiert. Datensatz-Starspieler: Feld `parade` (Editor › Ausnahmetalente, Profilnamen oder Schlüssel, `data/attrNames.ts` `attrKeyOf`).

**Deckel** (`attrCap`): übrige Werte höchstens Potenzial + 4 und 95; Werte ohne Bedeutung für die Position wachsen nebenbei (`naturalDrift`) höchstens bis 90. Professionalität (Stufen wie im Charakter-Reiter, `profTier`):

| Professionalität | höchster Einzelwert | Stärke-Wand (darüber 20 % Tempo) |
|---|---|---|
| sehr niedrig | 88 | 80 |
| niedrig | 91 | 84 |
| mittel | 94 | 88 |
| hoch | 97 | 91 |
| sehr hoch | 99 | keine |

Straßenfußballer: Paradewert in Dribbling oder Genius (flair) mindestens bis 97. Die Stärke-Wand sitzt in `eliteBrake` (`profOverallFactor`). Bestehende Werte werden nie gesenkt.

**Punktkosten** (`pointCost`): bis 74 → 1, 75–84 → 1,5, 85–89 → 2,5, 90–94 → 4, ab 95 → 7. Die Wahl teilt durch die Kosten; hohe Werte werden seltener gewählt.

**Aufwertung nach Gründen** (`engine/attrGrowth.ts` `pickGrowthKey`, aufgerufen von `development.ts` `applyOverallChange`): je Punkt Score = Gewicht × Alterskurve × (1 + 0,6 × Trainingsanteil) × (1 + 0,8 × Einsatzanteil) × Luft bis zum Deckel × Zufall / Kosten × Parade × 0,55^(schon in dieser Runde gewachsen). Gründe:
- `training`: Akkumulator `attributeProgress` (Wochentraining); nach jeder Aufwertung halbiert.
- `spiele`: `development.posMinutes` (Minuten je Position seit der letzten Bewertung, `notePosMinutes` aus `addPositionMinutes`), ab 270 Minuten; nach jeder Runde gelöscht.
- `alter`: `growthMul` (engine/attributeAging.ts).
- `rest`: kleiner Rest.

Anzeige: `RatingResult.gains` / `RatingLogEntry.gains` → Bühne der Bewertungsrunde (`screens/rating/RatingBoard.tsx`, `.rb2-gains`) und Profil › Statistiken › Bewertungen (`DevelopmentParts.tsx`), Texte `components/player/gainText.ts`.

**Messung:** `NINES=1 node scripts/sim.mjs 20` druckt je Saison die 99er je Stärke-Band (`tests/simNines.ts`). Ergebnis 20 Saisons ab 1975: Stärke 85+ mit mindestens einer 99 vorher 64–100 %, jetzt 6–14 %, mit zwei 99ern vorher 64–100 %, jetzt 0 %; alle Spieler vorher ≈ 24–29 %, jetzt < 1 %; Ø Liga, Top 10 und Zahl der 85er unverändert. Ziel laut Konzept: 85+ höchstens 15 % mit einer 99, höchstens 3 % mit zwei.

## Doppelte Systeme (Prüfung 12/2026)

| Bereich | bestehend | Umgang |
|---|---|---|
| Mentor | `engine/harmonyPersonal.ts` (Mentor-Harmonie zwischen Spielern), `randomEvents` Ereignis `mentor` | Teil 4 baut „Mentor zuweisen“ **auf** der Harmonie-Verbindung auf; das Zufallsereignis wird an die Zuweisung gekoppelt statt eigenständig zu bleiben. |
| Persönlichkeit | Charakterwerte `development.professionalism/ambition/adaptability` u. a. (`game/characterView.ts`) und verdeckte `engine/persona.ts` (Loyalität, Geld, Heimat …) | Bleiben getrennt: Charakter = Leistung/Entwicklung, Persona = Wünsche/Wechsel. Neue Merkmale (Teil 4) lesen beide, ersetzen keins. |
| Teambonus | `engine/teamBoost.ts` | einziges System für Führungsspieler; Merkmale wie „Führungsspieler“ nutzen es. |
| Verdeckte Werte | `game/hiddenTraits.ts` (Verletzungsanfälligkeit, Tempo, Frühreife, Langlebigkeit) | bleiben; Merkmale sind sichtbar und haben eigene Texte. |
| Spielertyp | `engine/playerType.ts` (Profil) und `LEGEND_TYPES` (Datensatz-Starspieler, Erzeugung) | `LEGEND_TYPES` steuert nur die Erzeugung; angezeigt wird immer `playerTypeOf`. |

## Offen (nächste Teile)

- **2b:** Werteset 37 (Spielgespür, Laufwege, Ablaufen neu; Abfangen, Ballkontrolle, Fitness/Erfahrung als Fähigkeit raus; Führung/Lauffreude/Aggressivität in die Persönlichkeit; Schusskraft bleibt), drei Stufen je Position (Kern ×3, Wichtig ×1,5, Ergänzend ×0,5), Skala-Streckung (Werte × 0,8 um 50, `DUEL_K` 21 → 16,8, Stärke × 1,25) mit Migration.
- **3:** fünf Positionsstufen, mildere Vertrautheitskurve, Spezialist/Allrounder.
- **4:** Persönlichkeit nur mit Grund, Vorbild optional, „Mentor zuweisen“, Jugendtrainer, 22 Merkmale (u. a. Edeljoker, Vorzeigeprofi), Tooltip nach 1 s.
- **5:** 12 neue Rollen, Textmodus mindestens 10 Varianten je Szene, Foul nach misslungenem Tackling im Dribbling.
