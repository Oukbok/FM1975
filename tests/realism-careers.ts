// Realismus-Prüfung: Karriereende-Alter, Stationen, Spiele aus dem Archiv eines Spielstands.
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
const raw = readFileSync(process.argv[2], 'utf8');
const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game;
const arc: any[] = g.archive ?? [];
const by: Record<string, any[]> = {};
for (const a of arc) { const d = `${Math.floor(a.retired / 10) * 10}`; (by[d] ??= []).push(a); }
const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
for (const [d, xs] of Object.entries(by).sort()) {
  const age = xs.map((a) => a.retired - a.born);
  const top = xs.filter((a) => a.peak >= 85).map((a) => a.retired - a.born);
  const gk = xs.filter((a) => a.pos === 'TW').map((a) => a.retired - a.born);
  console.log(`${d}er n=${xs.length} Alter Ø ${(age.reduce((s, x) => s + x, 0) / age.length).toFixed(1)} Median ${med(age)} | ≥85er Ø ${top.length ? (top.reduce((s, x) => s + x, 0) / top.length).toFixed(1) : '-'} (n=${top.length}) | TW Ø ${gk.length ? (gk.reduce((s, x) => s + x, 0) / gk.length).toFixed(1) : '-'} | ≥36: ${(100 * age.filter((x) => x >= 36).length / age.length).toFixed(0)} % | ≤30: ${(100 * age.filter((x) => x <= 30).length / age.length).toFixed(0)} % | Stationen Ø ${(xs.reduce((s, a) => s + new Set(a.clubs).size, 0) / xs.length).toFixed(1)} | Spiele Ø ${(xs.reduce((s, a) => s + a.apps, 0) / xs.length).toFixed(0)}`);
}
// Aktive Spieler: Alter der ältesten Erstliga-Stammspieler
const ps = Object.values(g.players) as any[];
const yr = Number(String(g.season).slice(0, 4));
const ages = ps.map((p) => yr - Number(String(p.birthDate ?? p.born ?? '').slice(0, 4))).filter((x) => x > 10 && x < 50);
console.log('aktive Spieler', ps.length, 'Alter ≥35:', ages.filter((x) => x >= 35).length, 'max', Math.max(...ages));
