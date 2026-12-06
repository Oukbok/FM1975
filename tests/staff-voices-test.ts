// Stimmen des Stabs (components/player/staffVoices.ts): Vielfalt der Sätze messen.
//   node scripts/run-ts.mjs tests/staff-voices-test.ts   (SAVES=public/saves/test-10-jahre.txt,…)
// Prüft je Test-Vorlage den eigenen Kader (Ziel: kaum doppelte Sätze) und die ganze Liga (jeder Verein einmal als
// „eigener“ Verein), dazu: jede Lage in data/staffVoiceTexts.ts hat mindestens 10 Varianten, keine Platzhalter bleiben stehen.
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { staffVoices } from '../src/components/player/staffVoices';
import { BODY_TEXT, COACH_REMARK, COACH_STATUS, SKILL_TEXT } from '../src/data/staffVoiceTexts';

let fail = 0;
const bad = (m: string) => { fail++; console.log('FEHLER', m); };
for (const [name, set] of Object.entries({ COACH_STATUS, COACH_REMARK, SKILL_TEXT, BODY_TEXT })) {
  for (const [k, xs] of Object.entries(set)) {
    if (xs.length < 10) bad(`${name}.${k}: nur ${xs.length} Varianten`);
    if (new Set(xs).size !== xs.length) bad(`${name}.${k}: doppelte Varianten`);
  }
}

const files = (process.env.SAVES ?? 'public/saves/test-10-jahre.txt,public/saves/test-25-jahre.txt,public/saves/test-50-jahre.txt').split(',');
for (const file of files) {
  const txt = readFileSync(file, 'utf8');
  const raw = JSON.parse(txt.startsWith('LZ1:') ? decompressFromUTF16(txt.slice(4)) : txt);
  const g: Game = raw.game ?? raw;
  prepareLoadedGame(g);
  const human = g.managedClubId;
  const squadOf = (cid: string) => g.clubs[cid].playerIds.map((id) => g.players[id]).filter((p): p is Player => !!p && !p.isYouth);
  const measure = (cid: string) => {
    g.managedClubId = cid;
    const lines = squadOf(cid).map((p) => staffVoices(g, p));
    const out = [0, 1, 2].map((i) => {
      const xs = lines.map((l) => l[i]?.text ?? '');
      for (const x of xs) if (/\{\w+\}|undefined|NaN/.test(x)) bad(`${file} Platzhalter: ${x}`);
      return { n: xs.length, distinct: new Set(xs).size };
    });
    return { lines, out };
  };
  const own = measure(human);
  console.log(`\n== ${file} (${g.season}) eigener Kader: ${own.lines.length} Spieler`);
  ['Cheftrainer', 'Co-Trainer', 'Körper'].forEach((t, i) => console.log(`  ${t}: ${own.out[i].distinct} verschiedene Sätze bei ${own.out[i].n} Spielern`));
  for (const l of own.lines.slice(0, 6)) console.log('   - ' + l.map((x) => x.text).join(' | '));
  const lg = { clubIds: ((g as any).table?.rows ?? []).map((r: any) => r.clubId).filter((id: string) => g.clubs[id]) };
  if (lg.clubIds.length) {
    const tot = [0, 0, 0], dis = [0, 0, 0];
    for (const cid of lg.clubIds as string[]) {
      const m = measure(cid);
      m.out.forEach((o, i) => { tot[i] += o.n; dis[i] += o.distinct; });
    }
    console.log(`  Liga (${lg.clubIds.length} Vereine, je als eigener Verein): Anteil verschiedener Sätze je Kader ` +
      ['Cheftrainer', 'Co-Trainer', 'Körper'].map((t, i) => `${t} ${Math.round((dis[i] / tot[i]) * 100)} %`).join(', '));
  }
  g.managedClubId = human;
  const ownRatio = own.out.map((o) => o.distinct / Math.max(1, o.n));
  if (ownRatio.some((r) => r < 0.7)) bad(`${file}: im eigenen Kader zu viele gleiche Sätze (${ownRatio.map((r) => Math.round(r * 100)).join('/')} %)`);
}
console.log(fail ? `\n${fail} Fehler` : '\nOK');
process.exit(fail ? 1 : 0);
