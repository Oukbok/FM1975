// Echte Kader 1975–2021: Arbeitsdaten für process.py aus dem Repo erzeugen (Herkünfte, Länder, bestehende Einträge
// mit Laufbahn, Stärke der 100 Vereine je Spielstart 1975–2021, Zuordnung TM-Vereins-ID → Spiel-ID).
// Aufruf: WORK=<ordner> node scripts/run-ts.mjs scripts/squads/historic/export.ts
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { ORIGINS } from '../../../src/data/origins';
import { BUILTIN_LEGENDS, LEGEND_COUNTRIES } from '../../../src/data/legends';
import { createNewGame } from '../../../src/game/newGame';
import { REAL_SQUAD_CLUBS, REAL_SQUAD_ERA_IDS } from '../../../src/data/legends/squads/realClubs';
import { WP_FIELD as W } from '../../../src/game/worldPool';

const WORK = process.env.WORK ?? 'tm-work';
mkdirSync(WORK, { recursive: true });

// 1) Herkünfte, Länder, bestehende Einträge
const origins: Record<string, { nat: string; first: string[] }> = {};
const corigin: Record<string, string> = {};
for (const o of Object.values(ORIGINS) as any[]) { origins[o.id] = { nat: o.nationality, first: o.first }; corigin[o.nationality] ??= o.id; }
const legends = BUILTIN_LEGENDS.map((l: any) => ({ id: l.id, f: l.firstName, l: l.lastName, b: l.birth, c: l.country, sq: !!l.squad, car: (l.career ?? []).map((s: any) => [s.from, s.club]) }));
writeFileSync(`${WORK}/exp.json`, JSON.stringify({ origins, corigin, countries: LEGEND_COUNTRIES, legends }));

// 2) TM-Vereins-ID → Spiel-ID und TM-Spieler-ID → Starspieler (docs/research/legend-careers.md)
const doc = readFileSync('docs/research/legend-careers.md', 'utf8');
const tm2game: Record<string, string> = {};
for (const m of doc.matchAll(/(\d+) → `([^`]+)`/g)) tm2game[m[1]] = m[2];
const legendTm: Record<string, string> = {};
for (const m of doc.matchAll(/^\| `([^`]+)` \|[^|]*\|[^|]*\| [\d-]+ \| \[(\d+)\]/gm)) legendTm[m[2]] = m[1];
writeFileSync(`${WORK}/tmmaps.json`, JSON.stringify({ tm2game, legendTm }));

// 3) Vereinsstärke (Schnitt der 14 Besten) je Spielstart, ohne Starspieler
const ids = [...REAL_SQUAD_CLUBS, ...Object.keys(REAL_SQUAD_ERA_IDS)];
const top = (xs: number[]) => { const s = [...xs].sort((a, b) => b - a).slice(0, 14); return s.length ? Math.round(s.reduce((a, b) => a + b, 0) / s.length * 10) / 10 : 0; };
const out: Record<string, Record<string, number>> = {};
for (let y = 1975; y <= 2021; y++) {
  const g: any = createNewGame({ managedClubId: 'fra', startYear: y, manager: { name: 'T', nationality: 'GER', birthYear: 1950, style: 'balanced', background: 'newcomer' }, difficulty: 'normal', realisticSquads: true, injuriesEnabled: true, speedMs: 0, legends: false } as any);
  const r: Record<string, number> = {};
  for (const id of ids) {
    const c = g.clubs[id] ?? g.clubs['w_' + id];
    if (c) { r[id] = top(c.playerIds.map((p: string) => g.players[p]?.overall ?? 0)); continue; }
    r[id] = top((g.worldPool?.p ?? []).filter((w: any) => (w[W.club] === id || w[W.club] === 'w_' + id) && !w[W.youth]).map((w: any) => w[W.ov]));
  }
  out[y] = r;
  console.log('Vereinsstärke', y);
}
writeFileSync(`${WORK}/clubstr.json`, JSON.stringify(out));
