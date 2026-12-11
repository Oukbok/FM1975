// Schreibt src/i18n/locales/<sprache>/index.ts neu (alle *.json der Sprache).
//   node scripts/i18n/index-gen.mjs [en]
import { readdirSync, writeFileSync } from 'node:fs';
const lang = process.argv[2] ?? 'en';
const dir = `src/i18n/locales/${lang}`;
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const id = (f) => '_' + f.replace(/\.json$/, '').replace(/[^a-zA-Z0-9]/g, '_');
writeFileSync(`${dir}/index.ts`, `// Wörterbuch ${lang} (Deutsch → ${lang}), aufgeteilt nach Bereichen. Erzeugt von scripts/i18n/index-gen.mjs.
import type { Dict } from '../../engine';
${files.map((f) => `import ${id(f)} from './${f}';`).join('\n')}
const dicts: Dict[] = [${files.map(id).join(', ')}];
export default dicts;
`);
console.log(`${dir}/index.ts: ${files.length} Dateien`);
