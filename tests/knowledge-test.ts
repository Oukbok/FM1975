// Ein Wissenssystem (game/knowledge.ts, Wunsch Pascal): derselbe Spieler zeigt überall dieselbe
// Kenntnis und dieselben Spannen – Kader-/Profilanzeige (ScoutStarBar = potentialSpan), Infokarte,
// Transfermarkt-Zeile (marketInfoRows), Spielerinfo-Box (marketInfoFor), Rechtsklick-Menü/
// Verhandlung (knowledgeView), Charakter (characterKnowledge), Verhandlung (scoutKnowledge).
// Dazu: eigener Spieler nach drei vollen Saisons genau, fremder Spieler ohne Scouting breit,
// nach einem Bericht schmaler; Anzeigen ändern den Spielstand nicht.
// Geschätzte Werte (Wunsch Pascal): Spannen für Stärke/Attribute/Eignung enthalten immer den
// wahren Wert, die Lage ist nicht immer die Mitte, schrumpft monoton mit der Kenntnis, eigener
// Kader genau, Sicht (`shownPlayer`) = Mitte der Spannen; Weltstars ab 1985 genau bekannt;
// verdeckte Werte eigener Spieler nach drei vollen Saisons genau.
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
import { readWorldPool } from '../src/game/worldPool';
import { seasonsAtClub } from '../src/game/potentialKnowledge';
import { KNOWN_AFTER_SEASONS } from '../src/engine/scouting';
import { attrSpan, knownSpans, ovSpan, shownPlayer, spansOf, suitSpan } from '../src/game/knowledge';
import { spanAround, knowCtx, knowledge } from '../src/game/playerPool';
import { hiddenKnowledge, estimateHidden } from '../src/game/hiddenTraits';
import { positionSuitability } from '../src/engine/positions';
import { HIDDEN_WORDS } from '../src/data/hiddenTraitWords';
import { checkSpans } from './knowledge-spans-checks';
import { personOf } from '../src/game/person';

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

const saves = process.env.SAVE ? [process.env.SAVE] : ['public/saves/test-10-jahre.txt', 'public/saves/test-50-jahre.txt', 'tests/fixtures/saves/liga1-2025_2026-12-01_3747c57.txt'];
for (const f of saves) {
  const g = load(f);
  // Alles darin liest nur (Scouting-Berichte zählen nicht zum Weltpool): ein Abgleich des Weltpools statt einer je
  // Aufruf – sonst lief der 50-Jahre-Stand über 20 Minuten (≈ 15 ms Abgleich × zehntausende Aufrufe).
  readWorldPool(() => checkSave(g, f));
}

function checkSave(g: Game, f: string): void {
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
  const hadScouting = !!personOf(g).scouting;
  const ctxRows = poolRows(g).rows.filter((r) => r.clubId !== g.managedClubId && !r.youth && !personOf(g).scouting?.reports[r.id]);
  const low = ctxRows.filter((r) => knowledgeOf(g, r.id) < 0.3).slice(0, 30);
  // Großer Verein mit voller Scouting-/Datenabteilung (Vorlage 50 Jahre) kennt jeden: dann prüft der eingefrorene Stand diesen Teil.
  if (!f.includes('test-50-jahre')) ok(low.length > 0, 'kein wenig bekannter fremder Spieler gefunden');
  let narrower = 0;
  for (const r of low) {
    const before = knowledgeView(g, r.id)!;
    const wOv0 = before.ovHi - before.ovLo, [a0, b0] = starSpan(before);
    ok(wOv0 >= 10, `${r.name}: ohne Scouting schon schmal (${before.ovLo}–${before.ovHi}, k ${before.k.toFixed(2)})`);
    (personOf(g).scouting ??= { v: 1, jobs: [], reports: {} }).reports[r.id] = { k: 0.85, date: g.calendar.currentDate };
    const after = knowledgeView(g, r.id)!;
    const [a1, b1] = starSpan(after);
    ok(after.k > before.k && after.ovHi - after.ovLo < wOv0 && b1 - a1 <= b0 - a0, `${r.name}: Bericht macht nicht schmaler`);
    if (b1 - a1 < b0 - a0) narrower++;
    // Nach dem Bericht sieht die Infokarte dasselbe wie der Markt.
    if (r.player) ok(same(potentialSpan(g, r.player), starSpan(after)), `${r.name}: Infokarte nach Bericht ≠ Markt`);
    delete personOf(g).scouting!.reports[r.id];
  }
  if (!hadScouting) delete personOf(g).scouting;
  console.log(`  ${low.length} kaum bekannte fremde Spieler: breit, nach Bericht schmaler (Potenzial schmaler bei ${narrower})`);


  // 6) Geschätzte Werte fremder Spieler: Spannen enthalten den wahren Wert, Lage gleichverteilt.
  {
    let spans = 0, low = 0, high = 0, midish = 0;
    const AK = ['passing', 'tackling', 'speed', 'shooting', 'vision', 'heading', 'stamina', 'experience'] as const;
    for (const p of foreign.slice(0, 400)) {
      const kp = knownSpans(g, p);
      const v = shownPlayer(g, p);
      if (!kp) { ok(v === p, `${p.fullName}: genau bekannt, aber Sicht ≠ Spieler`); continue; }
      ok(spansOf(v) === kp || !!spansOf(v), `${p.fullName}: Sicht ohne Spannen`);
      const o = ovSpan(v);
      ok(o.lo <= p.overall && p.overall <= o.hi, `${p.fullName}: Stärke ${p.overall} nicht in ${o.lo}–${o.hi}`);
      ok(v.overall === o.mid, `${p.fullName}: Sicht-Stärke ${v.overall} ≠ Mitte ${o.mid}`);
      for (const a of AK) {
        const t = Math.round(p.attributes[a]); const s = attrSpan(v, a);
        ok(s.lo <= t && t <= s.hi, `${p.fullName}: ${a} ${t} nicht in ${s.lo}–${s.hi}`);
        ok(v.attributes[a] === s.mid, `${p.fullName}: Sicht-${a} ≠ Mitte`);
        if (s.hi - s.lo >= 6) { spans++; const f = (t - s.lo) / (s.hi - s.lo); if (f < 0.3) low++; else if (f > 0.7) high++; else midish++; }
      }
      for (const pos of ['IV', 'ZM', 'MS'] as const) {
        const t = positionSuitability(p, pos); const s = suitSpan(v, pos);
        ok(s.lo <= t && t <= s.hi, `${p.fullName}: Eignung ${pos} ${t} nicht in ${s.lo}–${s.hi}`);
      }
      ok(ovSpan(p, g).lo === o.lo && ovSpan(p, g).hi === o.hi, `${p.fullName}: Spanne Spieler ≠ Sicht`);
      const kv = knowledgeView(g, p)!;
      ok(kv.ovLo === o.lo && kv.ovHi === o.hi, `${p.fullName}: Stärke-Spanne Profil ≠ Transfermarkt`);
    }
    ok(spans > 50, `zu wenige breite Spannen (${spans})`);
    ok(low > spans * 0.18 && high > spans * 0.18, `Lage nicht gleichverteilt: unten ${low}, Mitte ${midish}, oben ${high}`);
    console.log(`  ${spans} breite Attribut-Spannen: wahrer Wert unten ${low} · Mitte ${midish} · oben ${high} (nicht immer die Mitte)`);
    // Eigener Kader immer genau, Sicht = Spieler.
    for (const p of own) ok(shownPlayer(g, p) === p && ovSpan(p, g).exact && attrSpan(p, 'passing', g).exact, `${p.fullName}: eigener Spieler nicht genau`);
    // Schreiben durch die Sicht landet am Spieler; Lesen wahrer Werte nie über die Sicht.
    const fp = foreign.find((p) => knownSpans(g, p));
    if (fp) { const v = shownPlayer(g, fp); const old = fp.form; (v as { form: number }).form = old + 1; ok(fp.form === old + 1, 'Sicht schreibt nicht durch'); fp.form = old; }
  }
  // 7) Monotonie: steigende Kenntnis → Spanne schrumpft um den wahren Wert, nie ein Sprung; 0,97 = genau.
  {
    let bad = 0;
    for (let i = 0; i < 300; i++) {
      const id = `t${i}`, v = 30 + (i * 7) % 65;
      let prev = spanAround(id, 'ov', v, 0, 20, 20, 99);
      for (let k = 0.02; k <= 1.0001; k += 0.02) {
        const s = spanAround(id, 'ov', v, k, 20, 20, 99);
        if (s.lo < prev.lo || s.hi > prev.hi || s.lo > v || s.hi < v) bad++;
        prev = s;
      }
      const e = spanAround(id, 'ov', v, 0.97, 20, 20, 99);
      if (!(e.lo === v && e.hi === v)) bad++;
    }
    ok(bad === 0, `Spannen nicht monoton/genau (${bad} Fälle)`);
    console.log('  Spannen schrumpfen monoton um den wahren Wert, ab Kenntnis 0,97 genau');
  }
  // 8) Weltstars: ab 1985 praktisch genau bekannt (Top 20 der Welt außerhalb des eigenen Vereins).
  {
    const ctx = knowCtx(g);
    const rows = poolRows(g).rows.filter((r) => !r.youth && r.clubId !== g.managedClubId).sort((a, b) => b.ov - a.ov).slice(0, 20);
    const ks = rows.map((r) => knowledge(ctx, r));
    const year = Number(g.calendar.currentDate.slice(0, 4));
    const need = year >= 1985 ? 0.95 : 0.8;
    const share = ks.filter((k) => k >= need).length / ks.length;
    ok(share >= 0.85, `Weltstars ${year}: nur ${(share * 100).toFixed(0)} % mit Kenntnis ≥ ${need}`);
    console.log(`  Top 20 der Welt: ${(share * 100).toFixed(0)} % mit Kenntnis ≥ ${need} (Ø ${(ks.reduce((a, b) => a + b, 0) / ks.length).toFixed(2)})`);
  }
  // 9) Verdeckte Werte eigener Spieler: nach drei vollen Saisons genau (wie das Potenzial).
  {
    let n = 0;
    for (const p of own) {
      const hk = hiddenKnowledge(g, p);
      if (seasonsAtClub(g, p) >= KNOWN_AFTER_SEASONS) {
        n++;
        ok(hk === 1, `${p.fullName}: verdeckte Werte nach ${seasonsAtClub(g, p)} Saisons nicht genau (${hk})`);
        const e = estimateHidden(p, 'verletzung', hk, true);
        const words = HIDDEN_WORDS.verletzung; let lv = 0; words.forEach(([min], i) => { if ((p.development.injuryProneness ?? 30) >= min) lv = i; });
        ok(e.level === lv, `${p.fullName}: verdeckter Wert bei voller Kenntnis falsch eingestuft`);
      } else ok(hk < 1 && hk >= 0.25, `${p.fullName}: ${seasonsAtClub(g, p)} Saisons, verdeckte Kenntnis ${hk}`);
    }
    console.log(`  ${n} eigene Spieler ≥ ${KNOWN_AFTER_SEASONS} Saisons: verdeckte Werte genau`);
  }
  // 10) Stufe 3: je Attribut eigene Erkenntnis-Geschwindigkeit, Marktwert/Gehalt, Ø Elf, Vertrautheit.
  checkSpans(g, ok, foreign, own);
  // 5) Nur Anzeige: gespeicherte Spannen unverändert.
  ok(JSON.stringify(Object.values(g.players).map((p) => [p.id, p.scoutedPotentialMin, p.scoutedPotentialMax, p.potentialStars])) === snap, 'Anzeige hat gespeicherte Scout-Spannen verändert');
  // Die Wissensschicht selbst schreibt nichts (Spielerinfo-Box/Gespräche dürfen Hilfsfelder anlegen).
  const pure = JSON.stringify(g);
  for (const p of sample) { knowledgeOf(g, p); knowledgeView(g, p); potentialSpan(g, p); personaKnown(g, p); const v = shownPlayer(g, p); void [v.overall, v.attributes.passing, ovSpan(v), attrSpan(v, 'speed')]; }
  for (const r of world) { knowledgeOf(g, r.id); knowledgeView(g, r.id); }
  ok(JSON.stringify(g) === pure, 'game/knowledge.ts hat den Spielstand verändert');
}

console.log(`\n${checks} Prüfungen, ${fails} Fehler`);
if (fails) { console.error('Wissenssystem-Test FEHLGESCHLAGEN'); process.exit(1); }
console.log('Wissenssystem-Test bestanden.');
