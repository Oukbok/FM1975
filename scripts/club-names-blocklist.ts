// Erzeugt src/data/clubNames/blocked.ts: Prüfsummen (nameSig) aller echten Vereinsnamen aus docs/research
// (Tabellen „Echter Verein | Spielname“ und „Spielname → Vorbild“). Das Spiel enthält so keine echten Namen,
// erkennt aber, wenn ein erzeugter Heimatname einem echten Verein entspräche, und weicht aus.
//   node scripts/run-ts.mjs scripts/club-names-blocklist.ts
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { nameSig } from '../src/data/clubNames/core';

const real = new Set<string>();
for (const f of readdirSync('docs/research')) {
  if (!/^(world-clubs-|continents|overseas|world-leagues)/.test(f)) continue;
  for (const line of readFileSync('docs/research/' + f, 'utf8').split('\n')) {
    const m = line.match(/^\| ([^|]+) \|/);
    if (m && !/^(Echter|Spiel|Land|Kontinent|-)/.test(m[1].trim())) for (const p of m[1].split(/ \/ |, /)) real.add(p.replace(/\*\*/g, '').trim());
    for (const a of line.matchAll(/→ ([^·|\n]+?)(?= ·|$| \|)/g)) for (const p of a[1].split(/ \/ /)) real.add(p.replace(/\*\*|\(.*?\)/g, '').trim());
  }
}
const sigs = [...new Set([...real].map(nameSig).filter(Boolean))].sort((a, b) => a - b);
const out = `// Erzeugt von scripts/club-names-blocklist.ts – nicht von Hand ändern.\n// Prüfsummen echter Vereinsnamen (${sigs.length}); Heimatnamen mit gleicher Kennung weichen aus.\nexport const BLOCKED_SIGS: ReadonlySet<number> = new Set([\n${sigs.map(String).join(',').replace(/(.{1,118})(,|$)/g, '  $1$2\n')}]);\n`;
writeFileSync('src/data/clubNames/blocked.ts', out);
console.log('echte Namen', real.size, 'Kennungen', sigs.length);
