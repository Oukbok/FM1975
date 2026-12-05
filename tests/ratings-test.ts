// Bewertungsrunden ohne UI: Ursachen-Protokoll (Summe der Beiträge = devPoints),
// Begründungen je Bewertung, Profil-Protokoll, alte Spielstände ohne Protokoll.
//   npm run test:ratings
import { createNewGame } from '../src/game/newGame';
import { processDay, HEADLESS_UI } from '../src/game/day';
import { CalendarEngine } from '../src/engine/calendar';
import { decompose } from '../src/engine/devLog';
import { applyOverallChange, baseWeeklyRate, type RatingResult } from '../src/engine/development';
import { naturalDrift } from '../src/engine/attributeAging';
import { weightsFor } from '../src/engine/positions';
import type { AttributeKey } from '../src/types';
import { MAX_ARROWS, arrowsFor } from '../src/engine/ratingReasons';
import type { Player } from '../src/types';

let seed = 1978;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function fail(msg: string): never { console.error('FEHLER:', msg); process.exit(1); }
const expect = (cond: unknown, msg: string) => { if (!cond) fail(msg); };

// 1) Zerlegung exakt: base · Π f = base + Σ Beiträge
for (const [base, fs] of [[0.11, [1.2, 0.8, 0.95, 1.3]], [-0.08, [0.7, 1.4]], [0.05, [1, 1]], [0.065, [0.3, 0.2, 1.1]]] as [number, number[]][]) {
  const parts = decompose(base, fs.map((f, i) => [`f${i}`, f] as [string, number]));
  const want = fs.reduce((a, f) => a * f, base);
  const got = parts.reduce((a, [, v]) => a + v, base);
  expect(Math.abs(want - got) < 1e-12, `Zerlegung ungenau: ${want} ≠ ${got}`);
}
expect(decompose(0.1, [['potenzial', 0], ['praxis', 1.2]])[0][1] === -0.1, 'Faktor 0 nimmt nicht die ganze Basis');

const g = createNewGame({
  managedClubId: 'fra',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
} as any);
if (g.briefing) g.briefing.pending = undefined;
const club = g.clubs[g.managedClubId];
const own = () => club.playerIds.map((id) => g.players[id]).filter(Boolean) as Player[];

const ceremonies: { results: RatingResult[]; anlass: string }[] = [];
const ui = { ...HEADLESS_UI, onRatingCeremony: (c: { results: RatingResult[]; anlass: string }) => ceremonies.push(c) };

// 2) Bis zur Herbst-Bewertung; dabei sonntags die Summenregel prüfen.
let checks = 0, maxErr = 0;
const checkSums = () => {
  for (const p of own()) {
    const log = p.development.devLog;
    if (!log) continue;
    const sum = Object.values(log.parts).reduce((a, v) => a + v, log.start);
    maxErr = Math.max(maxErr, Math.abs(sum - (p.development.devPoints ?? 0)));
    checks++;
  }
};
let guard = 0;
while (ceremonies.length < 2 && !CalendarEngine.isSeasonOver(g.calendar) && guard++ < 400) {
  processDay(g, ui as any);
  if (new Date(g.calendar.currentDate + 'T00:00:00Z').getUTCDay() === 1) checkSums();
}
expect(ceremonies.length === 2, `Nur ${ceremonies.length} Bewertungsrunden erreicht (${g.calendar.currentDate})`);
expect(checks > 200, `Zu wenige Prüfungen (${checks})`);
expect(maxErr < 1e-6, `Summe der Beiträge ≠ devPoints (Abweichung ${maxErr})`);
console.log(`Summenregel: ${checks} Prüfungen, größte Abweichung ${maxErr.toExponential(1)}`);

// Fremde Vereine protokollieren nicht.
const foreign = Object.values(g.players).filter((p) => p.clubId !== g.managedClubId && p.development.devLog);
expect(foreign.length === 0, `${foreign.length} Spieler fremder Vereine mit Protokoll`);

// 3) Begründungen: zweite Runde (vollständig protokolliert) – jede Auf-/Abwertung begründet.
const r2 = ceremonies[1].results;
expect(r2.length >= 15, 'Zu wenige Ergebnisse');
for (const r of r2) {
  expect(r.reasons && r.reasons.length > 0, `${r.playerName}: keine Begründung`);
  const weighted = r.reasons!.filter((x) => x.v !== 0);
  if (!r.generic) expect(weighted.length > 0, `${r.playerName}: keine gewichtete Ursache`);
  const d = r.newOverall - r.oldOverall;
  if (d !== 0 && !r.generic) {
    expect(weighted.some((x) => Math.sign(x.v) === Math.sign(d)), `${r.playerName}: keine Ursache in Richtung ${d}`);
    expect(Math.sign(weighted[0].v) === Math.sign(d), `${r.playerName}: erste Ursache nicht in Ergebnisrichtung`);
  }
  for (const x of r.reasons!) expect(x.text && !/undefined|NaN/.test(x.text), `${r.playerName}: kaputter Text „${x.text}“`);
}
const generic2 = r2.filter((r) => r.generic).length;
expect(generic2 <= 2, `${generic2} allgemeine Begründungen in der zweiten Runde`);
const sample = r2.filter((r) => r.newOverall !== r.oldOverall).slice(0, 4);
for (const r of sample) console.log(`  ${r.playerName} ${r.oldOverall}→${r.newOverall}: ${r.reasons!.map((x) => `${x.v > 0 ? '+' : x.v < 0 ? '−' : '·'} ${x.text}`).join(' | ')}`);

// 3b) Stimmigkeit Pfeile ↔ Text ↔ Effekt (Wunsch Pascal 12/2026: keine Ausreißer).
const TRAIN = /^(grundtraining|training|anlagen|trainer|besetzung|spezial|fokus|plan|foerder|individuell|talentfoerderer|trainerniveau|trainer_schub|lager|fleiss|mentor)/;
let trainPos = 0, agePos = 0, allPos = 0;
for (const { results } of ceremonies) for (const r of results) {
  if (r.generic) continue;
  const d = r.newOverall - r.oldOverall;
  const w = r.reasons!.filter((x) => x.v !== 0 && x.k !== 'teambonus');
  const sum = w.reduce((a, x) => a + (x.n ?? 0), 0);
  expect(w.every((x) => x.n != null), `${r.playerName}: Grund ohne Pfeilzahl`);
  expect(sum === d, `${r.playerName}: Pfeile ${sum} ≠ Veränderung ${d}`);
  const sumS = Math.round(w.reduce((a, x) => a + (x.s ?? 0), 0) * 10) / 10;
  expect(sumS === d, `${r.playerName}: Punkte ${sumS} ≠ Veränderung ${d} ${JSON.stringify(r.reasons)}`);
  for (const x of w) expect(Math.abs((x.n ?? 0) - (x.s ?? 0)) < 1, `${r.playerName}: ${x.n} Pfeile zu ${x.s} Punkten „${x.text}“`);
  for (const x of w) {
    const n = x.n ?? 0;
    expect(Math.abs(n) <= MAX_ARROWS, `${r.playerName}: ${n} Pfeile bei „${x.text}“`);
    expect(n === 0 || Math.sign(n) === Math.sign(x.v), `${r.playerName}: Pfeile gegen die Richtung bei „${x.text}“`);
    if (x.k === 'alter') {
      expect(x.v < 0 || r.age <= 20, `${r.playerName} (${r.age}): Alter als Wachstumsgrund mit über 20 „${x.text}“`);
      expect(!/leicht/.test(x.text) || Math.abs(n) <= 1, `${r.playerName}: „${x.text}“ mit ${n} Pfeilen`);
    }
    if (/^(alter|potenzial|feinschliff|reifegrad)$/.test(x.k)) {
      const strong = /deutlich|stockt|beste|sehr weit/.test(x.text);
      expect(strong === Math.abs(n) >= 2, `${r.playerName}: Textstufe passt nicht zu ${n} Pfeilen „${x.text}“`);
    }
    if (x.v > 0 && !x.k.startsWith('auszahlung')) {
      allPos += x.v;
      if (TRAIN.test(x.k)) trainPos += x.v;
      if (x.k === 'alter') agePos += x.v;
    }
  }
}
console.log(`Anteil Training an den positiven Beiträgen: ${Math.round(trainPos / allPos * 100)} % (Alter ${Math.round(agePos / allPos * 100)} %)`);
expect(trainPos / allPos >= 0.65 && trainPos / allPos <= 0.85, 'Training soll etwa drei Viertel der Entwicklung ausmachen (Wunsch Pascal)');
// Alter: Jüngere wachsen nie langsamer als Ältere.
for (let a = 17; a < 36; a++) expect(baseWeeklyRate(a, 0) >= baseWeeklyRate(a + 1, 0), `Alterskurve steigt von ${a} auf ${a + 1}`);
// Pfeilverteilung: Summe trifft die Veränderung, Skala begrenzt, keine Richtung umgedreht.
{
  const a = arrowsFor([2.4, -3.1, 0.6], 1, 0); expect(a.n.reduce((x, y) => x + y, 0) + a.rest === 0, 'arrowsFor Summe');
  const b = arrowsFor([9, 0.2], 1, 4); expect(b.n[0] === MAX_ARROWS && b.n[1] >= 0, 'arrowsFor Deckel');
}
for (const r of ceremonies[ceremonies.length - 1].results.filter((x) => x.newOverall !== x.oldOverall).slice(0, 8)) {
  console.log(`  ${r.playerName} (${r.age}) ${r.oldOverall}→${r.newOverall}: ${r.reasons!.filter((x) => x.n).map((x) => `${x.n! > 0 ? '▲'.repeat(x.n!) : '▼'.repeat(-x.n!)} ${x.text}`).join(' | ')}`);
}

// 3c) Trainingsschwerpunkt → Werte (Wunsch Pascal): gezielt trainierte Werte wachsen klar häufiger.
{
  const base = own().filter((p) => p.age <= 24 && p.naturalPosition !== 'TW').sort((a, b) => a.overall - b.overall)[0];
  expect(base, 'kein junger Feldspieler');
  const w = weightsFor(base.naturalPosition) as Partial<Record<AttributeKey, number>>;
  const posKeys = (Object.keys(w) as AttributeKey[]).filter((k) => (w[k] ?? 0) > 0 && (base.attributes[k] ?? 99) < 80);
  const target = posKeys[posKeys.length - 1];
  const foreign = (['longShots', 'finishing', 'heading', 'tackling', 'crossing'] as AttributeKey[]).find((k) => !(w[k] ?? 0) && (base.attributes[k] ?? 99) < 80);
  let hitT = 0, hitU = 0, hitF = 0, hitF0 = 0;
  for (let i = 0; i < 300; i++) {
    for (const trained of [true, false]) {
      const p: Player = JSON.parse(JSON.stringify(base));
      p.development.attributeProgress = trained ? { [target]: 4, ...(foreign ? { [foreign]: 4 } : {}) } : {};
      const before = p.attributes[target] ?? 0, fb = foreign ? p.attributes[foreign] ?? 0 : 0;
      if (foreign) naturalDrift(p, new Set(posKeys), 1, 0.5, Math.random, trained ? (k) => (k === foreign ? 1 : 0) : undefined);
      applyOverallChange(p, 2);
      if (trained) { hitT += (p.attributes[target] ?? 0) - before; if (foreign) hitF += (p.attributes[foreign] ?? 0) - fb; }
      else { hitU += (p.attributes[target] ?? 0) - before; if (foreign) hitF0 += (p.attributes[foreign] ?? 0) - fb; }
    }
  }
  console.log(`Trainingsschwerpunkt ${target}: trainiert ${(hitT / 300).toFixed(2)} vs. ohne ${(hitU / 300).toFixed(2)} Punkte je +2-Aufwertung`
    + (foreign ? ` | positionsfremd ${foreign}: ${(hitF / 300).toFixed(2)} vs. ${(hitF0 / 300).toFixed(2)}` : ''));
  expect(hitT >= hitU * 1.8, 'Trainingsschwerpunkt wirkt zu schwach auf den gewählten Wert');
  if (foreign) expect(hitF >= hitF0 * 2 && hitF > 0, 'positionsfremder trainierter Wert wächst nicht');
}

// 4) Profil: Protokoll je Bewertung am Spieler, neues Protokoll begonnen.
for (const p of own()) {
  const rl = p.development.ratingLog ?? [];
  expect(rl.length >= 1 && rl[rl.length - 1].label === ceremonies[1].anlass, `${p.fullName}: Bewertung fehlt im Profil-Protokoll`);
  const dl = p.development.devLog;
  expect(dl && dl.weeks === 0 && Math.abs(Object.values(dl.parts).reduce((a, v) => a + v, dl.start) - (p.development.devPoints ?? 0)) < 1e-9, `${p.fullName}: Protokoll nicht neu begonnen`);
}
expect((g.ratingRounds ?? []).length === 2, 'Bilanz der Runden fehlt');

// 5) Alter Spielstand: kein Protokoll → allgemeine Begründung, danach wieder vollständig.
for (const p of own()) delete p.development.devLog;
guard = 0;
while (ceremonies.length < 3 && !CalendarEngine.isSeasonOver(g.calendar) && guard++ < 400) processDay(g, ui as any);
const r3 = ceremonies[2]?.results ?? [];
expect(r3.length > 0, 'Dritte Runde fehlt');
const partialOrGeneric = r3.filter((r) => r.generic).length;
console.log(`Alter Spielstand: ${partialOrGeneric} von ${r3.length} mit allgemeiner Begründung (Rest: Protokoll ab Laden reicht)`);
for (const r of r3) expect(r.reasons && r.reasons.length > 0, `${r.playerName}: keine Begründung (alter Spielstand)`);
console.log('Bewertungsrunden: alles in Ordnung.');
