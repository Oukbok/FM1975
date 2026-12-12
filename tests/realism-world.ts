// Realismus-Prüfung: Meister der Auslandsligen (Vielfalt, häufigster, Serien) aus world.history.
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const H: any[] = g.world?.history ?? [];
const name = (id: string) => g.world?.clubs?.[id]?.name ?? g.world?.countries ? (Object.values(g.world.countries) as any[]).flatMap((c: any) => c.clubs ?? []).find((c: any) => c.id === id)?.name ?? id : id;
const lands = ['England', 'Italien', 'Spanien', 'Frankreich', 'Niederlande', 'Portugal', 'Schottland'];
for (const L of lands) {
  const seq = H.filter((h) => Number(h.season.slice(0, 4)) >= 1975).map((h) => h.champions?.[L]).filter(Boolean);
  const cnt: Record<string, number> = {}; for (const c of seq) cnt[c] = (cnt[c] ?? 0) + 1;
  let best = 0, cur = 0; for (let i = 0; i < seq.length; i++) { cur = i && seq[i] === seq[i - 1] ? cur + 1 : 1; best = Math.max(best, cur); }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${String(name(k)).slice(0, 22)} ${v}`).join(', ');
  console.log(`${L.padEnd(11)} ${seq.length} Saisons, ${Object.keys(cnt).length} versch., Serie ${best} | ${top}`);
}
