// Probe: welche Nachrichten landen in einer Saison im Posteingang? (Paket 8, weniger Füllnachrichten)
// node scripts/run-ts.mjs tests/msg-count-probe.ts [vorlage|neu] [tage]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { createNewGame } from '../src/game/newGame';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { processDay, HEADLESS_UI } from '../src/game/day';
import type { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

let seed = 4711;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const name = process.argv[2] ?? 'neu';
const days = Number(process.argv[3] ?? 365);
let g: Game;
if (name === 'neu') {
  g = createNewGame({ managedClubId: 'mgl', manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300 });
} else {
  const txt = readFileSync(`public/saves/${name}.txt`, 'utf8');
  g = (JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4))! : txt) as { game: Game }).game;
  prepareLoadedGame(g);
}
const seen = new Set(personOf(g).messages.map((m) => m.id));
const fresh: import('../src/types').InboxMessage[] = [];
const clearXI = () => { const t = g.clubs[g.managedClubId]?.tactics; if (t?.startingXI?.length) { t.startingXI = []; t.lineupMap = undefined; } };
const start = g.calendar.currentDate;
// Posteingang hält nur 80 (pushMessage) – deshalb nach jedem Tag einsammeln
for (let d = 0; d < days; d++) { clearXI(); processDay(g, HEADLESS_UI); for (const m of personOf(g).messages) if (!seen.has(m.id)) { seen.add(m.id); fresh.push(m); } }
const pat = (s: string) => s.replace(/\d+([.,]\d+)*/g, '0').replace(/[A-ZÄÖÜ][a-zäöüß]+(?: [A-ZÄÖÜ][a-zäöüß]+)*/g, (w) => (/^(Monatsabschluss|Trainingsbericht|Länderspiele|Spieltag|Auslosung|Kontostand|DM|Mio|Tsd)$/.test(w) ? w : '§'));
const by = new Map<string, { n: number; ex: string; act: number }>();
for (const m of fresh) {
  const k = `${m.category} | ${m.from} | ${pat(m.subject)}`;
  const e = by.get(k) ?? { n: 0, ex: m.subject, act: 0 };
  e.n++; if ((m as any).choices?.length || (m as any).action || (m as any).decision) e.act++;
  by.set(k, e);
}
console.log(`${name}: ${start} → ${g.calendar.currentDate}, ${fresh.length} neue Nachrichten`);
const cat = new Map<string, number>();
for (const m of fresh) cat.set(m.category, (cat.get(m.category) ?? 0) + 1);
console.log('Kategorien:', [...cat.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
for (const [k, v] of [...by.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 60)) console.log(String(v.n).padStart(4), v.act ? `(${v.act} mit Wahl)` : '', k, '  ⟶', v.ex.slice(0, 80));
