// Pressekonferenz-Fragen (src/data/pressConf/pool/*.json) einheitlich formatieren:
// eine Frage je Block, Felder je Zeile, Antworten je Zeile. Prüft dabei, ob jede Datei gültiges JSON ist.
//   node scripts/press-pool-format.mjs
import { readdirSync, readFileSync, writeFileSync } from 'fs';
const dir = new URL('../src/data/pressConf/pool/', import.meta.url);
const j = (v) => JSON.stringify(v);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const list = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  const out = list.map((q) => {
    const lines = Object.entries(q).map(([k, v]) => k === 'answers'
      ? `  "answers": [\n${v.map((a) => `   ${j(a)}`).join(',\n')}\n  ]`
      : `  ${j(k)}: ${j(v)}`);
    return ` {\n${lines.join(',\n')}\n }`;
  });
  writeFileSync(new URL(f, dir), `[\n${out.join(',\n')}\n]\n`);
  console.log(`${f}: ${list.length} Fragen`);
}
