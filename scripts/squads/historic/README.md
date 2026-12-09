# Real squads of the top 100 clubs, 1975–2021

Wish Pascal 8.12.2026: real squads of the world's top 100 clubs for every season since 1975, no generated extra players there.
Club list: `src/data/legends/squads/realClubs.ts`. In-game: `src/game/realSquads.ts`.

1. `tm-scrape.cjs` – reads squad + performance pages per club and season from Transfermarkt (slow, pauses; resumes).
   Writes `club-<tmId>.json` and `progress.json` into its output folder. Run only on Pascal's PC (raw data with real names never goes into the repo).
2. `export.ts` – work data from the repo (origins, countries, existing entries with careers, club strength per start year, TM club map).
3. `process.ts` – ratings, names (only resembling the real ones, `names.ts`), careers → `src/data/legends/squads/hist-*.ts`, `hist.ts`, `histPatch.ts`.
   The real-name mapping goes to the work folder only.

```
WORK=../tm-work node scripts/run-ts.mjs scripts/squads/historic/export.ts
WORK=../tm-work node scripts/run-ts.mjs scripts/squads/historic/process.ts "C:/Legacy FC/tm-data"
```
