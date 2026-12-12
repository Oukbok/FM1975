// Realismus-Prüfung: Sieger der Nationalturniere und Weltrangliste in einem Spielstand.
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { tournamentEditions, titleCounts } from '../src/game/national/tournamentArchive';
import { rankingRows } from '../src/game/national/ranking';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
for (const k of ['WM', 'EM', 'SA'] as any[]) {
  try {
    const eds = tournamentEditions(g, k).filter((e) => e.year >= 1976 && e.winner);
    console.log(k, eds.map((e) => `${e.year}:${e.winner}`).reverse().join(' '));
  } catch (e) { console.log(k, 'Fehler', String(e).slice(0, 100)); }
}
try { console.log('Rangliste', rankingRows(g).slice(0, 15).map((r: any) => `${r.rank ?? ''}${r.code ?? r.nat ?? r.name}`).join(' ')); } catch (e) { console.log('Rangliste Fehler', String(e).slice(0, 120)); }
