# Übergabe: Weiterarbeit auf Pascals PC (Stand 30.11.2026, 19:10)

Alle Arbeitsstände der Runde 3 liegen als Branches auf GitHub (`wip/<name>`), jeweils auf einem älteren main-Stand aufgesetzt. Vor dem Weiterarbeiten: Branch auschecken, auf `origin/main` rebasen, fertigstellen, testen, nach main mergen/pushen.

Regeln für die Arbeit: `docs/arbeitsregeln.md` (auf Windows: `flock` gibt es nicht – schwere Befehle einfach nacheinander laufen lassen, nicht mehrere Agenten parallel bauen/testen).

| Branch | Inhalt | Stand |
|---|---|---|
| wip/final | Kontrolllauf 11/2026, Bugfixes, volle Testrunde | 3 Commits; Kontrolllauf 2010/2025 und Testrunde noch offen, KEINE neuen Spielstände |
| wip/tmlist | Transfermarkt + Spielerpool nach freigegebenem Mockup (Vorlage: Design-Leinwand „Transfermarkt & Spielerpool – Mockup“) | 4 Commits; Prüfung 1920/1366 lief noch |
| wip/start | Neuer Spielstart (Charakter → Realismusgrad/Startjahr → Land → Verein/Nationalteam), Fix „Videozentrale am Main“ | 2 Commits; Feinschliff, Tests offen |
| wip/finui | Bilanz (Zahlen über Balken, runde Achsen, „läuft“), Kredit-Box, Aufteilung, Konto-Graph, Mehrheitseigner | 3 Commits; Tests/Screenshots offen |
| wip/rollen2 | Rollen per Gespräch mit Begründung, Teamstimmung ohne Zahlen im Spiel, −6 %-Prüfung, Spielzeit Ersatzspieler (recherchiert) | 4 Commits; Tests offen |
| wip/uipresse | Spielerpool-Cache, höhere Unterleiste für die Suche, wechselnde Presse-Rubriken, Liga bei Tabelle/Torjäger | 3 Commits (letzter = WIP) |
| wip/lager | Trainingslager-Buchung neu, Kalender mit Monaten, Konflikte | 2 Commits; Zwischenstand |
| wip/welt2 | Ligaansehen 100 schwer, viele Investoren je Einstellung, KI-Marke wie eigene, KI-Fehlentscheidungen, realistischer Start 2026 | 3 Commits; Messläufe offen |
| wip/stars3 | Sterne 5★=96–100 … 4★=85–89, Editor-Vereinsnamen aktualisieren, Überraschungsstars abhängig von Editor-Liste, keine Caps | 4 Commits; Messungen/Tests offen |

Empfohlene Reihenfolge zum Abschließen: tmlist → start → finui → rollen2 → uipresse → lager → stars3 → welt2 → final. Danach: neue Spielstände (scripts/make-league-saves.mjs, make-test-save.mjs, make-era-saves.mjs; nur 1–2 neue savecompat-Fixtures).

Offene Fragen an Pascal: siehe Chat (Spielname „Football Legacy“/„Legacy FC“ prüfen u. a.).
