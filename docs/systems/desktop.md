# Desktop-Fassung (Electron)

Aus `CLAUDE.md` ausgelagert (12/2026), Inhalt unverändert. Inhalt: Fenster, Spielstände als Dateien, Version, Befehle/CI.

## Desktop-Fassung (Electron, Ordner `desktop/` – Windows + Linux/Steam Deck, Ziel Steam)

- Alles Nähere in `docs/desktop.md` (Bauen, GitHub-Build + Herunterladen, Testen, Spielstand-Ordner, Fenster/Sicherheit, Patch-Ablauf, Steam anbinden). Eigene `desktop/package.json` + `package-lock.json` (Electron, electron-builder); `desktop/node_modules` und `desktop/release` nie einchecken. Name „1975 – A Football Manager“ (Fenster, Verknüpfung), `productName` bewusst ohne Gedankenstrich = Ordner der Spielstände.
- `desktop/main.cjs` (Fenster 1920×1080, kleiner Arbeitsbereich → maximiert, `app://fm1975/`, CSP im Protokoll-Handler, F11/Alt+Enter, kein Menüband im Release, Einzelinstanz, Rückfrage beim Schließen im Spiel, sperrt Netz-Anfragen), `preload.cjs` (`window.fm1975Desktop`), `saves.cjs` (Dateien `<userData>/saves/<slot>.fm1975save` gzip + `.bak` + `.meta.json`, atomar), `sync-version.cjs`.
- Im Spiel: `desktopApi()` aus `engine/saveStore.ts` (null im Browser) – genutzt in `engine/save.ts` (Speicherort, Umzug IndexedDB/localStorage → Dateien), `ui/DisplayFrame.tsx` (Vollbild), `App.tsx` (`setInGame`), `screens/MainMenu.tsx` (Beenden, Spielstand-Ordner). Neue Desktop-Funktion: `preload.cjs` + `ipcMain` in `main.cjs` + `DesktopApi`-Typ.
- **Version**: einzige Quelle `package.json` → `scripts/build.mjs` setzt `__APP_VERSION__`/`__APP_BUILD__` (Git-Kurzhash · Datum) → `engine/appVersion.ts` → Hauptmenü unten links (`.st-version`), `dist/version.json`; Desktop übernimmt sie mit `npm run sync`. Änderungen je Version in `CHANGELOG.md`.
- Befehle: `cd desktop && npm ci && npm run dist:win | dist:linux | dist:dir | dist:win:zip | start`; `npm run test:desktop` (Hauptordner; Dateiablage immer, App-Teil nur mit Build/Electron, sonst übersprungen; ≈ 1 min). CI `.github/workflows/desktop.yml` (jeder Push auf main außer Doku, Tag `v*`, von Hand; Artefakte Windows-Installer/-Portable/Linux, 14 Tage). App-Teil des Tests braucht `playwright` (`npm i --no-save playwright`).
