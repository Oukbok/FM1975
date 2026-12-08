# Änderungen

Versionsnummer: `package.json` (einzige Quelle) → Hauptmenü unten links, Fenstertitel der Desktop-Fassung,
Dateinamen der Builds. Schema `GROSS.KLEIN.PATCH` (Wunsch Pascal: erste Version 0.1.x, Patches zählen die letzte Stelle hoch): PATCH = Fehlerbehebungen, KLEIN = neue Inhalte,
GROSS = Spielstände älterer Fassungen laden nicht mehr (soll nie nötig werden – `npm run test:savecompat`).
Ablauf für einen Patch: `docs/desktop.md`.

## Unveröffentlicht
- Erfolge: 28 Erfolge in vier Gruppen (Startbildschirm und Zahnrad › Erfolge, Hinweis beim Freischalten).
- Steam vorbereitet (aus bis zur App-ID): Erfolge, Overlay und Workshop für Datensätze in der Desktop-Fassung (`docs/steam.md`).

## 0.1.0 – erste Version, erster Desktop-Build (November 2026)
- Desktop-Fassung für Windows und Linux/Steam Deck (Electron, Ordner `desktop/`).
- Spielstände der Desktop-Fassung als Dateien im Benutzerordner (`saves/<slot>.fm1975save`, gzip, mit Sicherung
  der vorherigen Fassung); vorhandene Stände aus dem Browser-Speicher der Desktop-Fassung werden einmalig übernommen.
- Versionsnummer und Build-Kennung im Hauptmenü.
- Desktop: Fenster 1920 × 1080 (kleinere Bildschirme maximiert), Vollbild mit F11 oder Alt+Enter, Rückfrage beim Schließen im laufenden Spiel.
- Alle Schriften liegen im Spiel (Browser und Desktop, kein Google Fonts, läuft offline); Lizenzen in `fonts/LICENSES.md`.
- Windows-/Linux-Builds automatisch auf GitHub (Actions → Desktop-Build).
