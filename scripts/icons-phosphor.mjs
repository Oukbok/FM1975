// Symbolsatz 4 (12/2026, Wunsch Pascal: modern, schlicht, passend zum Akte-Look):
// schreibt die Einträge in RAW von src/components/iconPaths.ts aus Phosphor Icons „regular“ (Linie, MIT-Lizenz) neu.
//   npm pack @phosphor-icons/core && tar xzf phosphor-icons-core-*.tgz   (irgendwo außerhalb des Repos)
//   node scripts/icons-phosphor.mjs <pfad/zu/package> scripts/icons-phosphor-map.json scripts/icons-phosphor-custom.json
// map.json: RAW-Schlüssel -> Phosphor-Name; custom.json: eigene Zeichnungen im selben Stil (viewBox 256), z. B. Stadion, Pfeife, Tor.
import { readFileSync, writeFileSync } from 'node:fs';
const [pkg, mapFile, customFile] = process.argv.slice(2);
const map = JSON.parse(readFileSync(mapFile, 'utf8'));
const custom = JSON.parse(readFileSync(customFile, 'utf8'));
const file = 'src/components/iconPaths.ts';
let src = readFileSync(file, 'utf8');
const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();
// Phosphor zeichnet auf 256er-Raster; <Icon> hat viewBox 24 -> Faktor 0.09375.
const wrap = (m) => `<g transform="scale(0.09375)" fill="currentColor">${m}</g>`;
let n = 0;
for (const [key, name] of Object.entries(map)) {
  const m = custom[name] ? custom[name].replace(/<[a-z]+ [^>]*opacity="0\.2"\/>/g, '') : inner(readFileSync(`${pkg}/assets/regular/${name}.svg`, 'utf8'));
  const re = new RegExp(`(\\n  ${key}:\\n    )'[^\\n]*',`);
  if (!re.test(src)) { console.log('nicht gefunden:', key); continue; }
  src = src.replace(re, (_, a) => `${a}'${wrap(m).replace(/'/g, "\\'")}',`);
  n++;
}
writeFileSync(file, src);
console.log(`${n} Symbole ersetzt`);
