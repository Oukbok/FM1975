// Bereitet einen Spielstand für Screenshots von Verein › Fans (Rivalitäten, Fanszene) vor:
// lädt eine Vorlage, legt Fanszene/Lieblinge an und trägt Beispiel-Anlässe ein
// (verlorenes Finale, Idol zum Rivalen, Titelkampf, hohe Niederlage) – nur für Bilder.
//   node scripts/run-ts.mjs tests/fans-prep.ts public/saves/test-25-jahre.txt test-output/fans/fans.txt
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import { migratePositions2 } from '../src/game/positions2Migration';
import { ensureEnvironment } from '../src/game/environmentGame';
import { ensureFanState } from '../src/game/rivalryGame';
import { addFeudEvent } from '../src/engine/rivalry';

const [inp, out] = process.argv.slice(2);
const raw = readFileSync(inp, 'utf8');
const data = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw);
const g = data.game;
migratePositions2(g);
const env = ensureEnvironment(g);
const st = ensureFanState(g, env);
const y = Number(g.season.slice(0, 4));
const others = Object.values<any>(g.clubs).filter((c) => c.id !== g.managedClubId && !c.guest && c.playerIds.length > 15 && !env.rivals.includes(c.id))
  .sort((a, b) => b.reputation - a.reputation);
const [a, b, c] = others;
const nm = (x: any) => x.name;
addFeudEvent(st.feuds, a.id, { date: `${y - 6}-05-20`, reason: 'finaleVerloren', text: `Im Pokalfinale ${y - 7}/${String(y - 6).slice(2)} an ${nm(a)} gescheitert` });
addFeudEvent(st.feuds, a.id, { date: `${y - 3}-05-30`, reason: 'titelkampf', text: `Titelkampf ${y - 4}/${String(y - 3).slice(2)} mit ${nm(a)} (verloren)` });
addFeudEvent(st.feuds, a.id, { date: `${y - 1}-08-12`, reason: 'idolWechsel', text: `Unser Kapitän wechselte zu ${nm(a)}` });
addFeudEvent(st.feuds, b.id, { date: `${y - 2}-03-14`, reason: 'pokalAus', text: `Viertelfinale ${y - 3}/${String(y - 2).slice(2)}: Aus gegen ${nm(b)}` });
addFeudEvent(st.feuds, b.id, { date: `${y - 1}-11-02`, reason: 'klatsche', text: `0:5-Niederlage gegen ${nm(b)}` });
addFeudEvent(st.feuds, c.id, { date: `${y - 1}-04-21`, reason: 'idolGeholt', text: `Den Liebling von ${nm(c)} geholt` });
if (env.rivals[0]) addFeudEvent(st.feuds, env.rivals[0], { date: `${y - 1}-10-05`, reason: 'kantersieg', text: `5:1-Sieg im Derby` });
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, 'LZ1:' + compressToUTF16(JSON.stringify(data)));
console.log(`${g.season} ${g.clubs[g.managedClubId].name}: ${st.feuds.map((f) => `${g.clubs[f.clubId]?.name} ${f.heat}`).join(', ')}; Szene ${st.scene.groups.map((x) => x.name).join(', ')} → ${out}`);
