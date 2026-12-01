# Desktop-Fassung (Windows, Linux/Steam Deck – Ziel Steam)

Das Spiel läuft komplett ohne Server und ohne Netz. Die Hülle in `desktop/` verpackt den Build aus `dist/` mit
Electron. Name im Fenster, Startmenü, „Programme“ und Programmdatei: **Legacy FC** (`productName`, bis 12/2026
„1975 A Football Manager“). Der **Benutzerordner** (Spielstände, localStorage, IndexedDB) heißt absichtlich weiter
`1975 A Football Manager`: `desktop/main.cjs` setzt `userData` fest auf diesen Namen (`USER_DIR`), sonst würde
Electron ihn aus dem neuen `productName` ableiten und bestehende Spielstände nicht mehr finden. Ebenso bleiben
`appId` `de.fm1975.game` (Windows-Installer-Kennung/AppUserModelID – ein Wechsel würde neben der alten Fassung
installieren statt sie zu aktualisieren), Protokoll `app://fm1975/` (Ursprung von localStorage/IndexedDB) und die
Endung `.fm1975save`.

| Datei | Aufgabe |
|---|---|
| `desktop/main.cjs` | Hauptprozess: Fenster, Protokoll `app://fm1975/`, Tasten, IPC, Inhaltsrichtlinie (CSP), sperrt alle Netz-Anfragen |
| `desktop/preload.cjs` | Brücke zum Spiel (`window.fm1975Desktop`, Gegenstück `src/engine/saveStore.ts` `DesktopApi`) |
| `desktop/saves.cjs` | Spielstände als Dateien (gzip, atomar, Sicherung) |
| `desktop/sync-version.cjs` | übernimmt die Versionsnummer aus `package.json` |
| `desktop/build/icon.png` | Programmsymbol 512 × 512 (Platzhalter aus dem Logo – vor Steam ersetzen) |
| `fonts/` | Schriften des Spiels (woff2 + `fonts.css` + Lizenzen) – gelten für Browser **und** Desktop |
| `.github/workflows/desktop.yml` | baut Windows + Linux auf GitHub |

## Schriften
Alle Schriften liegen im Spiel (`fonts/`), nichts kommt von Google Fonts – nötig für Steam/offline und den
Flugmodus des Steam Decks. `src/styles/00-base.css` bindet `fonts/fonts.css` ein, esbuild kopiert die Dateien
mit Hash im Namen nach `dist/fonts/`, `scripts/build.mjs` lädt die Grundschnitte (Archivo 400/600/700, Antonio
600/700, Latin) in `index.html` vor. Familien: Antonio 500–700, Archivo 400–800, Roboto Serif variabel
(aufrecht + kursiv, alle Achsen – Briefing/Top-Transfers nutzen `font-stretch: 70%`), für Zentrale › Presse
UnifrakturMaguntia 400 (Zeitungskopf) und Libre Caslon Text 400/400 kursiv/700; nur Latin + Latin-Ext
(`unicode-range`, Latin-Ext lädt erst bei Bedarf). ≈ 2,7 MB, davon 2,4 MB Roboto Serif (Zeitungsschriften
werden nur auf diesen Seiten geladen). Lizenz: SIL Open Font License 1.1 – Weitergabe mit einem verkauften Spiel erlaubt,
Lizenztexte liegen bei (`fonts/LICENSES.md`, landen mit im Build). Andere Schnitte: `FONTS` in
`scripts/fonts-vendor.mjs` ändern, `node scripts/fonts-vendor.mjs` (holt die Fontsource-Pakete aus der
npm-Registry), Ergebnis einchecken.

## Bauen
```
npm ci                 # im Hauptordner (einmalig)
cd desktop && npm ci   # Electron + electron-builder (einmalig)
npm start              # Spiel bauen und unverpackt starten (mit Entwickler-Menü)
npm run dist:win       # Windows: Installer (NSIS) + portable .exe + ZIP   → desktop/release/
npm run dist:linux     # Linux: AppImage (+ release/linux-unpacked)         → desktop/release/
npm run dist:dir       # nur release/linux-unpacked (schnell, für den Test)
npm run dist:win:zip   # Windows-ZIP – geht auch unter Linux ohne Wine
```
- Der NSIS-Installer und die portable .exe brauchen Windows (oder funktionierendes Wine). Unter Linux ohne Wine
  entsteht nur das ZIP (entpacken, `Legacy FC.exe` starten).
- Steht `GH_TOKEN`/`GITHUB_TOKEN` in der Umgebung, hält electron-builder das für einen Veröffentlichungs-Lauf und
  bricht ohne Git-Repository mit „reading 'channel'“ ab → `env -u GH_TOKEN -u GITHUB_TOKEN npm run dist:linux`.
- `npm run game` (in allen `dist:*` enthalten) baut das Spiel im Hauptordner neu – danach
  `git checkout src/styles/34-compact-fonts.css`, die Datei wird nie eingecheckt.
- Nichts aus `desktop/release/` oder `node_modules/` wird eingecheckt.

## GitHub Actions (Windows-Build ohne eigenen Windows-Rechner)
`.github/workflows/desktop.yml` läuft bei jedem Push auf `main` (außer reinen Doku-Änderungen), bei einem Tag
`v*` und von Hand (Actions → Desktop-Build → Run workflow). Je Plattform: `npm ci`, Typprüfung, Bauen,
Desktop-Test (Windows nur als Hinweis), Artefakte:
- `LegacyFC-Windows-Installer-…` = `LegacyFC-<version>-Setup.exe` (Installer, legt Startmenü-/Desktop-Verknüpfung an)
- `LegacyFC-Windows-Portable-…` = `LegacyFC-<version>-portable.exe` (ohne Installation) + ZIP
- `LegacyFC-Linux-…` = AppImage

Artefakte bleiben 14 Tage (Tags 90 Tage). Ein neuer Push bricht den laufenden Build ab.

**Herunterladen (ohne Vorkenntnisse):** github.com/Oukbok/FM1975 öffnen (angemeldet) → oben „Actions“ →
links „Desktop-Build“ → obersten Lauf mit grünem Haken anklicken → ganz unten „Artifacts“ →
„LegacyFC-Windows-Installer-…“ anklicken (lädt eine ZIP) → ZIP entpacken → `LegacyFC-…-Setup.exe` doppelklicken.
Windows zeigt „Der Computer wurde durch Windows geschützt“ (Programm nicht signiert): „Weitere Informationen“ →
„Trotzdem ausführen“. Installer durchklicken, Spiel über Startmenü/Desktop „Legacy FC“ starten.

## Testen
`npm run test:desktop` (im Hauptordner):
1. Dateiablage ohne Electron (gzip, atomar, Sicherung, beschädigte Datei, Liste, ungültige Namen) – läuft immer.
2. App (nur wenn `release/linux-unpacked` bzw. `release/win-unpacked` oder Electron + `dist` vorhanden, sonst
   übersprungen; unter Linux ohne Bildschirm automatisch über `xvfb-run`; braucht `playwright`, z. B.
   `npm i --no-save playwright`): Start über `app://`, Version im Hauptmenü/Fenstertitel, Schriften aus
   `app://fm1975/fonts/`, CSP, Startgröße 1920 × 1080 (kleinerer Arbeitsbereich → maximiert), F11/Alt+Enter,
   1280×800, neues Spiel, Zeitlauf, Speichern, Beenden, Neustart mit Umzug alter Stände, Laden, Weiterspielen –
   ohne Konsolenfehler und ohne Anfrage nach außen. Screenshots `test-output/desktop/`.
   `APP=<datei>` testet einen anderen Build (AppImage ohne FUSE: zusätzlich `APPIMAGE_EXTRACT_AND_RUN=1`).

## Wo liegen die Spielstände?
Benutzerordner der App → Unterordner `saves` (im Hauptmenü unten links „Spielstand-Ordner öffnen“; Ordnername bleibt nach der Umbenennung in „Legacy FC“ unverändert):
- Windows `%APPDATA%\1975 A Football Manager\saves`
- Linux/Steam Deck `~/.config/1975 A Football Manager/saves`

| Datei | Inhalt |
|---|---|
| `<slot>.fm1975save` | Spielstand, gzip-komprimiertes JSON `{ meta, game }` (≈ 1/5 der JSON-Größe) |
| `<slot>.fm1975save.bak` | vorherige Fassung; wird automatisch geladen, wenn die Hauptdatei beschädigt ist |
| `<slot>.meta.json` | Metadaten für die Liste; fehlt sie, wird sie aus dem Stand neu erzeugt |

Geschrieben wird im Hauptprozess: erst `.tmp` vollständig (fsync), alte Datei nach `.bak`, dann umbenennen – ein
Absturz mitten im Speichern zerstört keinen Stand. Komprimieren läuft im Thread-Pool von Node, die Oberfläche
wartet nicht darauf (nur `JSON.stringify` läuft noch im Fenster). Einstellungen (localStorage) sowie Datensätze und
eigene Wappen (IndexedDB) liegen weiter im selben Benutzerordner. Stände, die eine frühere Desktop-Fassung in
IndexedDB/localStorage abgelegt hat, zieht `initSaveStore` beim ersten Start in Dateien um (Quelle wird erst nach
erfolgreichem Schreiben gelöscht). Die Browser-Fassung bleibt bei IndexedDB.
Zum Weitergeben reicht die `.fm1975save`-Datei: in den Ordner eines anderen Rechners legen, Spiel neu starten.

## Fenster und Sicherheit
- Start 1920 × 1080; passt das nicht in den Arbeitsbereich (Steam Deck 1280 × 800, Laptop, Taskleiste), maximiert.
  Mindestgröße 1280 × 720.
- F11 oder Alt+Enter: Vollbild ↔ Fenster. Die Einstellung „Anzeige-Modus“ im Spiel setzt den Zustand beim Start.
- Release ohne Menüband; `npm start` zeigt ein Entwickler-Menü (Alt). Nur eine laufende Instanz (zweiter Start
  holt das vorhandene Fenster nach vorn).
- `contextIsolation`, `sandbox`, kein `nodeIntegration`; IPC nur von `app://fm1975/`; Navigation nach außen
  gesperrt (Links öffnen den Standardbrowser); alle http(s)-Anfragen gesperrt; CSP im Protokoll-Handler
  (`script-src 'self'`, Stile auch inline, Bilder/Töne auch `data:`/`blob:`).
- Schließen im laufenden Spiel fragt nach („Nicht gespeicherter Fortschritt geht verloren“) – auch nach dem
  Speichern, die Hülle weiß nicht, ob seitdem etwas geändert wurde.

## Patch-Ablauf (= neuer Build)
Ein Patch ist immer ein vollständiger neuer Build; Steam verteilt davon nur die geänderten Dateien.
1. Version in `package.json` erhöhen (einzige Quelle), Eintrag in `CHANGELOG.md`.
2. `npm run check`, `npm run test:savecompat` (**alte Stände müssen laden** – eingefrorene Stände in
   `tests/fixtures/saves/`, nie überschreiben, neue Formate dort ergänzen), `npm run test:saves`.
3. `cd desktop && npm run sync` (übernimmt die Version; machen die `dist:*`-Befehle auch selbst), einchecken.
4. Tag `vX.Y.Z` setzen und pushen → Workflow baut und testet beide Plattformen (prüft Tag = Version).
5. Artefakte verteilen bzw. später die entpackten Ordner als Steam-Depots hochladen.
Spielstände liegen außerhalb des Programmordners und bleiben bei Updates und Neuinstallation erhalten
(Installer: `deleteAppDataOnUninstall: false`).

## Steam anbinden (noch nicht eingebaut)
- **Steamworks**: App-ID anlegen; `steamworks.js` (oder `greenworks`) nur im Hauptprozess `desktop/main.cjs`
  laden, `steam_appid.txt` neben die .exe (nur für Tests außerhalb von Steam). Erst damit: Start über Steam,
  Erfolge, Overlay (für das Overlay in Electron `--in-process-gpu`/`disable-direct-composition` prüfen). Neue
  Funktionen fürs Spiel wie gehabt über `preload.cjs` + `ipcMain` + `DesktopApi`.
- **Depots**: je eines für Windows (`desktop/release/win-unpacked`) und Linux (`desktop/release/linux-unpacked`);
  hochladen mit `steamcmd` + `app_build.vdf`/`depot_build_*.vdf` (z. B. Ordner `desktop/steam/`, Zugangsdaten
  nur als GitHub-Secret), am besten als weiterer Job im Workflow bei Tags. Für Steam die entpackten Ordner
  nehmen, nicht Installer/AppImage. Startoption Windows `Legacy FC.exe`, Linux `legacy-fc`.
- **Steam Cloud** (Auto-Cloud, ohne Code): Pfad `saves/` im Benutzerordner, Muster `*.fm1975save` (optional
  `*.meta.json`; `.bak`/`.tmp` nicht) – Windows-Wurzel `WinAppDataRoaming`, Linux `LinuxXdgConfigHome`,
  Unterordner `1975 A Football Manager/saves`. Ein Stand nach 60 Jahren ≈ 5 MB komprimiert → Kontingent z. B.
  1 GB / 200 Dateien.
- **Steam Deck**: läuft mit dem Linux-Build bei 1280 × 800 (Test). Offen: Bedienung per Controller/Trackpad,
  Bildschirmtastatur für Namensfelder, „Deck Verified“-Prüfliste.
- Programmsymbol ersetzen (`desktop/build/icon.png` ≥ 512 px, für Windows zusätzlich `build/icon.ico`),
  Windows-Signatur (sonst SmartScreen-Warnung beim Installer außerhalb von Steam).
- Größe: `dist/saves` (Spielstand-Vorlagen für Tests, ≈ 96 MB) und `dist/assets/faces` (≈ 58 MB) machen den
  Großteil aus; vor Steam prüfen, welche Vorlagen ins Spiel gehören.
- Rechte: Bilder (Wappen, Hintergründe, Gesichter) frei verwendbar, keine echten Namen (siehe CLAUDE.md);
  Schriften OFL (siehe oben).
- Speichern großer Stände: `JSON.stringify` in einen Worker verlegen, falls es bei 50+ Jahren spürbar hakt
  (Messwerte `docs/research/performance.md`).
