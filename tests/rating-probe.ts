// Probe: Begründungen einer ganzen Saison aus einer Vorlage (Pfeile/Text je Grund).
//   node scripts/run-ts.mjs tests/rating-probe.ts   (SAVE=…, ROUNDS=…)
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { processDay, HEADLESS_UI } from '../src/game/day';
import type { RatingResult } from '../src/engine/development';
import type { Game } from '../src/game/state';

let seed = 4242;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const file = process.env.SAVE ?? 'public/saves/test-10-jahre.txt';
const txt = readFileSync(file, 'utf8');
const raw = JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4)) : txt);
const g: Game = raw.game ?? raw;
prepareLoadedGame(g);
if (g.briefing) g.briefing.pending = undefined;
const cer: { results: RatingResult[]; anlass: string }[] = [];
const ui = { ...HEADLESS_UI, onRatingCeremony: (c: { results: RatingResult[]; anlass: string }) => cer.push(c) };
const want = Number(process.env.ROUNDS ?? 4);
let guard = 0;
while (cer.length < want && guard++ < 500) processDay(g, ui as any);
const TRAIN = /^(grundtraining|training|anlagen|trainer|besetzung|spezial|fokus|plan|foerder|individuell|talentfoerderer|trainerniveau|trainer_schub|lager|fleiss|mentor)/;
let tp = 0, ap = 0;
for (const c of cer.slice(1)) for (const r of c.results) for (const x of r.reasons ?? []) if (x.v > 0 && x.k !== 'auszahlung' && x.k !== 'start') { ap += x.v; if (TRAIN.test(x.k)) tp += x.v; }
console.log(`Anteil Training: ${Math.round(tp / ap * 100)} %`);
for (const c of cer.slice(1)) {
  console.log(`\n== ${c.anlass} ${g.season}`);
  for (const r of c.results) {
    const d = r.newOverall - r.oldOverall;
    if (!d) continue;
    console.log(`${String(r.age).padStart(2)} ${r.oldOverall}→${r.newOverall}: ${r.reasons!.filter((x) => x.n).map((x) => `${x.n! > 0 ? '▲'.repeat(x.n!) : '▼'.repeat(-x.n!)} ${x.text}`).join(' | ')}`);
  }
}
