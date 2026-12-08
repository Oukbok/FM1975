// Erfolge als Tabelle für Steamworks (Stats & Achievements) ausgeben:
//   node scripts/run-ts.mjs scripts/steam-achievements.ts            → Markdown-Tabelle
//   node scripts/run-ts.mjs scripts/steam-achievements.ts --csv      → CSV (API-Name, Name/Beschreibung EN + DE, verdeckt)
import { ACHIEVEMENTS } from '../src/game/achievements/list';

const csv = process.argv.includes('--csv');
const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
if (csv) {
  console.log('api_name,name_en,desc_en,name_de,desc_de,hidden');
  for (const a of ACHIEVEMENTS) console.log([a.api, q(a.nameEn), q(a.descEn), q(a.name), q(a.desc), a.hidden ? 1 : 0].join(','));
} else {
  console.log('| API-Name | Englisch (Steam) | Deutsch | verdeckt |');
  console.log('|---|---|---|---|');
  for (const a of ACHIEVEMENTS) console.log(`| \`${a.api}\` | **${a.nameEn}** – ${a.descEn} | **${a.name}** – ${a.desc} | ${a.hidden ? 'ja' : ''} |`);
}
