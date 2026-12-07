// KI-Vereinswappen (data/aiCrests.ts, scripts/crests-import.py):  npm run test:crests
// 1. Jede Datei der Zuordnung liegt in images/crests/ai/.
// 2. Neue Spiele 1975 und 2025: wie viele Vereine je Land ein KI-Wappen finden; kein Wappen doppelt
//    an zwei Vereinen desselben Spiels (Zeichen einer falschen Namenszuordnung).
import { existsSync } from 'node:fs';
import { createNewGame } from '../src/game/newGame';
import { AI_CREST_FILES, AI_CREST_IDS } from '../src/data/aiCrests';
import { aiCrestFor } from '../src/data/aiCrestLookup';

const errors: string[] = [];
let files = 0;
for (const [cc, list] of Object.entries(AI_CREST_FILES)) for (const s of list.split(' ')) {
  files++;
  if (!existsSync(`images/crests/ai/${cc}/${s}.webp`)) errors.push(`fehlt: ${cc}/${s}.webp`);
}
for (const k of Object.values(AI_CREST_IDS)) {
  const [cc, s] = k.split('/');
  if (!AI_CREST_FILES[cc]?.split(' ').includes(s)) errors.push(`ID zeigt auf unbekannte Datei ${k}`);
}

const only = process.argv[2];
for (const startYear of only ? [Number(only)] : [1975, 2025]) {
  let seed = 1975;
  Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g: any = createNewGame({ managedClubId: 'fra', manager: { name: 'X', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300, startYear } as any);
  const where = new Map<string, string>();
  for (const [key, c] of Object.entries<any>(g.world?.countries ?? {})) c.tiers?.forEach((ids: string[]) => ids.forEach(id => where.set(id, key)));
  const per = new Map<string, [number, number]>();
  const used = new Map<string, string>();
  const all = [...Object.values<any>(g.clubs ?? {}), ...Object.values<any>(g.simClubs ?? {}), ...Object.values<any>(g.euroClubs ?? {})];
  for (const c of all) {
    if (!c?.id || c.id.startsWith('res-') || c.guest) continue;
    const land = where.get(c.id) ?? (c.id.startsWith('ddr') ? 'DDR' : g.clubs?.[c.id] || g.simClubs?.[c.id] ? 'Deutschland' : '?');
    const p = aiCrestFor(c);
    const e = per.get(land) ?? [0, 0]; e[1]++; if (p) e[0]++; per.set(land, e);
    if (p) {
      const prev = used.get(p);
      if (prev && prev !== c.name) errors.push(`${startYear}: ${p} an „${prev}“ und „${c.name}“`);
      used.set(p, c.name);
    }
  }
  const rows = [...per].filter(([, [n]]) => n > 0).sort((a, b) => b[1][0] - a[1][0]);
  const tot = [...per.values()].reduce((a, [n, m]) => [a[0] + n, a[1] + m], [0, 0]);
  console.log(`${startYear}: ${tot[0]} von ${tot[1]} Vereinen mit KI-Wappen`);
  console.log('  ' + rows.map(([l, [n, m]]) => `${l} ${n}/${m}`).join(', '));
}
console.log(`${files} Wappen-Dateien`);
if (errors.length) { console.error(errors.slice(0, 40).join('\n')); console.error(`${errors.length} Fehler`); process.exit(1); }
console.log('OK');
