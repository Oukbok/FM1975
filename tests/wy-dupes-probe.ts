// Prüfung „doppelt vergebene Spielernummern in der Weltjugend“ (game/worldYouth.ts):
// jede Nummer n (ID `wy<n>`) höchstens einmal in `c` + `k`, nie ≥ `next`, nicht zugleich als volle Jugend
// `<verein>_y_wy<n>` (n dezimal, game/youthCarry.ts) bzw. Weltspieler; Weltspieler-IDs (`wp…`) eindeutig. Lädt Spielstände und spielt `DAYS` Tage
// (Standard 0) bzw. `SEASONS` Saisonwechsel weiter.
//   node scripts/run-ts.mjs tests/wy-dupes-probe.ts public/saves/test-50-jahre.txt [...]
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { startNextSeason } from '../src/game/season';
import { CalendarEngine } from '../src/engine/calendar';
import type { Game } from '../src/game/state';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };

export function wyDupes(g: Game): string[] {
  const out: string[] = [];
  const ys = g.worldYouth;
  if (!ys) return out;
  const seen = new Map<number, string>();
  for (const [part, m] of [['c', ys.c], ['k', ys.k ?? {}]] as const) {
    for (const [cid, a] of Object.entries(m)) for (let i = 0; i < a.length; i += 3) {
      const n = a[i];
      if (seen.has(n)) out.push(`wy${n.toString(36)} doppelt: ${seen.get(n)} und ${part}:${cid}`);
      else seen.set(n, `${part}:${cid}`);
      if (n >= ys.next) out.push(`wy${n.toString(36)} ≥ next ${ys.next} (${part}:${cid})`);
    }
  }
  const full = new Set(Object.keys(g.youthPlayers ?? {}).concat(Object.keys(g.players ?? {})));
  for (const id of full) {
    const m = /_y_wy([0-9]+)$/.exec(id);
    if (m && seen.has(Number(m[1]))) out.push(`${id} zugleich Weltjugend (${seen.get(Number(m[1]))})`);
    if (id.startsWith('wy') && seen.has(parseInt(id.slice(2), 36)) && (g.players[id] || g.youthPlayers[id])) out.push(`${id} als voller Spieler und Weltjugend`);
  }
  const wp = new Map<string, string>();
  for (const w of g.worldPool?.p ?? []) { if (wp.has(w[0])) out.push(`Weltspieler ${w[0]} doppelt (${wp.get(w[0])}, ${w[1]})`); wp.set(w[0], w[1]); }
  // Rückennummern je Kader (volle Kader + Weltspieler, engine/shirtNumbers.ts): keine Nummer doppelt
  for (const c of Object.values(g.clubs)) {
    const nums = new Map<number, string>();
    for (const id of c.playerIds) { const p = g.players[id]; const n = p?.shirtNumber ?? 0; if (!n) continue; if (nums.has(n)) out.push(`Nummer ${n} doppelt bei ${c.id}: ${nums.get(n)}, ${id}`); else nums.set(n, id); }
  }
  const wn = new Map<string, string>();
  for (const w of g.worldPool?.p ?? []) { const n = w[13]; if (!n) continue; const k = `${w[1]}|${n}`; if (wn.has(k)) out.push(`Weltspieler-Nummer ${n} doppelt bei ${w[1]}: ${wn.get(k)}, ${w[0]}`); else wn.set(k, w[0]); }
  return out;
}

const DAYS = Number(process.env.DAYS ?? 0), SEASONS = Number(process.env.SEASONS ?? 0);
let fails = 0;
for (const file of process.argv.slice(2)) {
  const raw = readFileSync(file, 'utf8');
  const json = raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4)) : raw;
  const data = JSON.parse(json) as { game: Game };
  const g: Game = data.game;
  prepareLoadedGame(g);
  const report = (when: string) => {
    const d = wyDupes(g);
    console.log(`${d.length ? 'FEHL' : 'OK  '} ${file} ${when} ${g.calendar.currentDate}: Weltjugend ${Object.values(g.worldYouth?.c ?? {}).reduce((s, a) => s + a.length / 3, 0)}, next ${g.worldYouth?.next}${d.length ? ' – ' + d.slice(0, 6).join('; ') + (d.length > 6 ? ` … (${d.length})` : '') : ''}`);
    if (d.length) fails++;
  };
  report('geladen');
  for (let i = 0; i < DAYS; i++) processDay(g, HEADLESS_UI);
  if (DAYS) report(`+${DAYS} Tage`);
  for (let s = 0; s < SEASONS; s++) {
    (g as any).simAutoManage = true;
    let guard = 0;
    while (!CalendarEngine.isSeasonOver(g.calendar) && guard++ < 1000) processDay(g, HEADLESS_UI);
    startNextSeason(g);
    processDay(g, HEADLESS_UI); // Rückennummern werden täglich nachgezogen (fixDuplicateShirts in day.ts)
    report(`Saisonwechsel ${s + 1}`);
  }
}
process.exit(fails ? 1 : 0);
