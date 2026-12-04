// =============================================================================
// Test-Vorlagen erzeugen (Wunsch Pascal 12/2026: nur noch diese drei, nur zum Testen):
//   Frankfurt Rot ab 1975, nach 10, 25 und 50 gespielten Saisons bis zum 10.12.
//   → public/saves/test-10-jahre.txt (1985/86), test-25-jahre.txt (2000/01), test-50-jahre.txt (2025/26)
//   und public/saves/index.json (genau diese drei Einträge; im Spiel unter Spiel laden › Vorlagen).
// Ein Simulationslauf (tests/sim.ts) mit Manager-Autopilot (MANAGER=1, tests/simManager.ts):
// Trainerteam einstellen/verlängern/ersetzen wie ein Mensch, Kader/Verträge/Transfers/Jugend/
// Stadion/Finanzen wie die KI. Dauert etwa 15–30 Minuten:  node scripts/make-test-saves.mjs
// =============================================================================
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const YEARS = [10, 25, 50];
const file = (n) => `test-${n}-jahre.txt`;
execFileSync('node', ['scripts/sim.mjs', String(Math.max(...YEARS))], {
  stdio: ['ignore', 'inherit', 'inherit'],
  env: { ...process.env, CLUB: 'fra', MANAGER: '1', DUMPS: YEARS.map((n) => `${n}:public/saves/${file(n)}`).join(','), SEED: process.env.SEED ?? '1975' },
});
const today = new Date().toISOString().slice(0, 10);
const list = YEARS.map((n) => {
  const y0 = 1975 + n;
  return { file: file(n), name: `Test ${n} Jahre`, clubName: 'Frankfurt Rot', season: `${y0}/${String((y0 + 1) % 100).padStart(2, '0')}`, gameDate: `${y0}-12-10`, generated: today, note: `erzeugt ${today}` };
});
writeFileSync('public/saves/index.json', JSON.stringify(list, null, 2) + '\n');
console.log('Vorlagen geschrieben:', YEARS.map(file).join(', '));
