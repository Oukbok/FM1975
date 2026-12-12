import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const out: Record<string, string> = {};
for (const c of Object.values(g.clubs) as any[]) out[c.shortName] = 'GER';
for (const c of Object.values(g.euroClubs ?? {}) as any[]) out[c.shortName] ??= c.country ?? c.nation ?? '?';
for (const c of Object.values(g.simClubs ?? {}) as any[]) out[c.shortName] ??= 'GER';
console.log(JSON.stringify(out));
