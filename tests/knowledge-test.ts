// Ein Wissenssystem (game/knowledge.ts, Wunsch Pascal): derselbe Spieler zeigt überall dieselbe
// Kenntnis und dieselben Spannen – Kader-/Profilanzeige (ScoutStarBar = potentialSpan), Infokarte,
// Transfermarkt-Zeile (marketInfoRows), Spielerinfo-Box (marketInfoFor), Rechtsklick-Menü/
// Verhandlung (knowledgeView), Charakter (characterKnowledge), Verhandlung (scoutKnowledge).
// Dazu: eigener Spieler nach drei vollen Saisons genau, fremder Spieler ohne Scouting breit,
// nach einem Bericht schmaler; Anzeigen ändern den Spielstand nicht.
//   node scripts/run-ts.mjs tests/knowledge-test.ts   (SAVE=… anderer Stand)
import { readFileSync } from 'node:fs';
import { decompressFromUTF16 } from 'lz-string';
import { prepareLoadedGame } from '../src/game/loadMigrations';
import { setDisplayYear } from '../src/ui/format';
import type { Game } from '../src/game/state';
import type { Player } from '../src/types';
import { knowledgeOf, knowledgeView, potentialSpan, starSpan, personaKnown, KNOW } from '../src/game/knowledge';
import { marketInfoRows, rowsFor } from '../src/game/marketView';
import { marketInfoFor } from '../src/game/marketInfoBox';
import { characterKnowledge } from '../src/game/characterView';
import { scoutKnowledge } from '../src/game/transferTalks';
import { poolRows } from '../src/game/playerPool';
import { seasonsAtClub } from '../src/game/potentialKnowledge';
import { KNOWN_AFTER_SEASONS } from '../src/engine/scouting';

let fails = 0, checks = 0;
const ok = (c: unknown, msg: string) => { checks++; if (!c) { fails++; console.error('FEHLER:', msg); } };
const same = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1];
const txt = (a: [number, number]) => `${a[0]}–${a[1]}`;

function load(f: string): Game {
  const raw = readFileSync(f, 'utf8');
  const g = JSON.parse(raw.startsWith('LZ1:') ? decompressFromUTF16(raw.slice(4))! : raw).game as Game;
  prepareLoadedGame(g);
  setDisplayYear(Number(g.calendar.currentDate.slice(0, 4)));
  return g;
}

const saves = process.env.SAVE ? [process.env.SAVE] : ['public/saves/test-3-jahre.txt', 'public/saves/liga1-2025.txt'];
for (const f of saves) {
  const g = load(f);
  console.log(`\n== ${f} (${g.calendar.currentDate})`);
  const snap = JSON.stringify(Object.values(g.players).map((p) => [p.id, p.scoutedPotentialMin, p.scoutedPotentialMax, p.potentialStars]));

  // 1) Volle Spieler: fremde (Liga, andere), eigene – alle Wege gleich.
  const all = Object.values(g.players).filter((p) => p.clubId && !p.isYouth);
  const own = all.filter((p) => p.clubId === g.managedClubId);
  const foreign = all.filter((p) => p.clubId !== g.managedClubId);
  const sample: Player[] = [...own, ...foreign.filter((_, i) => i % 7 === 0).slice(0, 160)];
  const rows = rowsFor(g, sample);
  const info = marketInfoRows(g, rows);
  let n = 0;
  for (const p of sample) {
    const m = info.get(p.id)!;
    const box = marketInfoFor(g, p.id)!;
    const view = knowledgeView(g, p)!;
    const k = knowledgeOf(g, p);
    const card = potentialSpan(g, p); // ScoutStarBar (Kader, Profil, Infokarte)
    const market: [number, number] = [m.potential.lo, m.potential.hi];
    const boxPot: [number, number] = [box.potential.lo, box.potential.hi];
    ok(Math.abs(m.k - k) < 1e-9 && Math.abs(box.k - k) < 1e-9, `${p.fullName}: Kenntnis Markt ${m.k} / Box ${box.k} / knowledgeOf ${k}`);
    ok(Math.abs(characterKnowledge(g, p) - k) < 1e-9, `${p.fullName}: Charakter-Kenntnis ${characterKnowledge(g, p)} ≠ ${k}`);
    ok(Math.abs(scoutKnowledge(g, p) - k) < 1e-9, `${p.fullName}: Verhandlungs-Kenntnis ${scoutKnowledge(g, p)} ≠ ${k}`);
    ok(same(card, market) && same(card, boxPot) && same(card, starSpan(view)), `${p.fullName}: Potenzial Karte ${txt(card)} / Markt ${txt(market)} / Box ${txt(boxPot)} / Sicht ${txt(starSpan(view))}`);
    ok(box.strength.lo === view.ovLo && box.strength.hi === view.ovHi && m.est.ovLo === view.ovLo && m.est.ovHi === view.ovHi, `${p.fullName}: Stärke Box ${box.strength.lo}–${box.strength.hi} ≠ ${view.ovLo}–${view.ovHi}`);
    ok(personaKnown(g, p) === (p.clubId === g.managedClubId || k >= KNOW.persona), `${p.fullName}: Charakter-Typ-Schwelle`);
    n++;
  }
  console.log(`  ${n} volle Spieler: Kenntnis, Potenzial- und Stärke-Spanne überall gleich (${own.length} eigene)`);

  // 2) Weltspieler (nur ID): Box = Pool-Sicht.
  const world = poolRows(g).rows.filter((r) => r.kind === 'world').filter((_, i) => i % 97 === 0).slice(0, 80);
  for (const r of world) {
    const box = marketInfoFor(g, r.id)!;
    const view = knowledgeView(g, r.id)!;
    ok(same([box.potential.lo, box.potential.hi], starSpan(view)) && box.strength.lo === view.ovLo && box.strength.hi === view.ovHi && Math.abs(box.k - knowledgeOf(g, r.id)) < 1e-9, `Weltspieler ${r.name}: Box ≠ Sicht`);
  }
  console.log(`  ${world.length} Weltspieler: Spielerinfo-Box = Wissenssystem`);

  // 3) Eigener Spieler: nach drei vollen Saisons genau, sonst Spanne aus potentialKnowledge.
  const long = own.filter((p) => seasonsAtClub(g, p) >= KNOWN_AFTER_SEASONS);
  for (const p of long) {
    const s = potentialSpan(g, p);
    ok(s[0] === s[1] && s[0] === p.potentialStars, `${p.fullName}: ${seasonsAtClub(g, p)} Saisons, aber Spanne ${txt(s)} (wahr ${p.potentialStars})`);
    ok(knowledgeOf(g, p) === 1, `${p.fullName}: eigener Spieler nicht voll bekannt`);
  }
  console.log(`  ${long.length} eigene Spieler ≥ ${KNOWN_AFTER_SEASONS} Saisons im Verein: Potenzial genau`);

  // 4) Fremder Spieler ohne Scouting breit, nach Bericht schmaler.
  const hadScouting = !!g.scouting;
  const ctxRows = poolRows(g).rows.filter((r) => r.clubId !== g.managedClubId && !r.youth && !g.scouting?.reports[r.id]);
  const low = ctxRows.filter((r) => knowledgeOf(g, r.id) < 0.3).slice(0, 30);
  ok(low.length > 0, 'kein wenig bekannter fremder Spieler gefunden');
  let narrower = 0;
  for (const r of low) {
    const before = knowledgeView(g, r.id)!;
    const wOv0 = before.ovHi - before.ovLo, [a0, b0] = starSpan(before);
    ok(wOv0 >= 10, `${r.name}: ohne Scouting schon schmal (${before.ovLo}–${before.ovHi}, k ${before.k.toFixed(2)})`);
    (g.scouting ??= { v: 1, jobs: [], reports: {} }).reports[r.id] = { k: 0.85, date: g.calendar.currentDate };
    const after = knowledgeView(g, r.id)!;
    const [a1, b1] = starSpan(after);
    ok(after.k > before.k && after.ovHi - after.ovLo < wOv0 && b1 - a1 <= b0 - a0, `${r.name}: Bericht macht nicht schmaler`);
    if (b1 - a1 < b0 - a0) narrower++;
    // Nach dem Bericht sieht die Infokarte dasselbe wie der Markt.
    if (r.player) ok(same(potentialSpan(g, r.player), starSpan(after)), `${r.name}: Infokarte nach Bericht ≠ Markt`);
    delete g.scouting!.reports[r.id];
  }
  if (!hadScouting) delete g.scouting;
  console.log(`  ${low.length} kaum bekannte fremde Spieler: breit, nach Bericht schmaler (Potenzial schmaler bei ${narrower})`);

  // 5) Nur Anzeige: gespeicherte Spannen unverändert.
  ok(JSON.stringify(Object.values(g.players).map((p) => [p.id, p.scoutedPotentialMin, p.scoutedPotentialMax, p.potentialStars])) === snap, 'Anzeige hat gespeicherte Scout-Spannen verändert');
  // Die Wissensschicht selbst schreibt nichts (Spielerinfo-Box/Gespräche dürfen Hilfsfelder anlegen).
  const pure = JSON.stringify(g);
  for (const p of sample) { knowledgeOf(g, p); knowledgeView(g, p); potentialSpan(g, p); personaKnown(g, p); }
  for (const r of world) { knowledgeOf(g, r.id); knowledgeView(g, r.id); }
  ok(JSON.stringify(g) === pure, 'game/knowledge.ts hat den Spielstand verändert');
}

console.log(`\n${checks} Prüfungen, ${fails} Fehler`);
if (fails) { console.error('Wissenssystem-Test FEHLGESCHLAGEN'); process.exit(1); }
console.log('Wissenssystem-Test bestanden.');
