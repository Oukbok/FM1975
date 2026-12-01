// Mentor & Charakter-Entwicklung (engine/characterGrowth.ts, game/mentorGame.ts).
//   node scripts/run-ts.mjs tests/mentor-test.ts
import { createNewGame } from '../src/game/newGame';
import { assignMentor, mentorOptions, monthlyCharacter, mentees } from '../src/game/mentorGame';
import { applyCharacterRound, MAX_SHIFT, mentorCapacity, monthlyCharacterFor, youthCoachTarget } from '../src/engine/characterGrowth';
import type { Player } from '../src/types';

let seed = 3;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fail = (m: string): never => { console.error('FEHLER:', m); process.exit(1); };
const g = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const young = mentees(g).sort((a, b) => a.age - b.age)[0] ?? fail('kein junger Spieler');
const opts = mentorOptions(g, young);
if (!opts.length) fail('keine Mentoren');
// bester Profi als Mentor, Professionalität künstlich hoch
const m = opts[0].p;
m.development.professionalism = 92;
young.development.professionalism = 45;
delete young.development.charPend; delete young.development.charShift;
if (assignMentor(g, young.id, m.id)) fail('Zuweisen schlägt fehl');
if (young.mentorId !== m.id) fail('mentorId fehlt');
// zweiter Junger zum selben Mentor ohne Merkmal Mentor → voll
const other = mentees(g).find((p) => p.id !== young.id);
if (other && mentorCapacity(m) === 1 && !assignMentor(g, other.id, m.id)) fail('Kapazität nicht geprüft');
const before = young.development.professionalism;
for (let i = 0; i < 4; i++) monthlyCharacter(g, `1975-${String(8 + i).padStart(2, '0')}-01`);
if (young.development.professionalism !== before) fail('Charakter ändert sich vor der Bewertung');
const ch = applyCharacterRound(young);
const after = young.development.professionalism;
console.log(`Mentor ${m.lastName} (Prof. 92) → ${young.lastName} (${young.age} J.): Professionalität ${before} → ${after} nach 4 Monaten`, ch.map((c) => c.src).join(', '));
if (!(after > before)) fail('Mentor wirkt nicht');
// Grenze ±25
const q = { ...young, age: 16, development: { ...young.development, professionalism: 30, charPend: undefined, charShift: undefined } } as Player;
for (let i = 0; i < 120; i++) { monthlyCharacterFor(q, m, null); if (i % 4 === 3) applyCharacterRound(q); }
if ((q.development.charShift?.professionalism ?? 0) > MAX_SHIFT) fail('Grenze ±25 überschritten');
console.log(`Grenze: nach 10 Jahren Prägung +${q.development.charShift?.professionalism} (max ${MAX_SHIFT})`);
// Jugendtrainer: nie über das Ziel
const y = { ...young, age: 16, development: { ...young.development, professionalism: 40, charPend: undefined, charShift: undefined } } as Player;
for (let i = 0; i < 48; i++) { monthlyCharacterFor(y, undefined, 85); if (i % 4 === 3) applyCharacterRound(y); }
const tgt = youthCoachTarget(85);
if (y.development.professionalism > Math.ceil(tgt)) fail(`Jugendtrainer hebt über das Ziel: ${y.development.professionalism} > ${tgt}`);
console.log(`Jugendtrainer Niveau 85: Professionalität 40 → ${y.development.professionalism} in 4 Jahren (Ziel ${tgt.toFixed(0)})`);
// Lösen
assignMentor(g, young.id, null);
if (young.mentorId) fail('Lösen geht nicht');
console.log('Mentor OK');
