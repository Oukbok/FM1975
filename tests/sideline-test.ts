// Seitenlinie im Textmodus ohne UI:  npm run test:sideline
// Aufwärmen (Bonus beim Einwechseln), Co-Trainer-Wechsel, Verletzter wartet auf dich,
// Umstellung (Formation/Positionen), Einzelgespräche, Wechsel-Entwurf, KI-Spiele unverändert, Zurufe (Dauer/Pause/Wiederholung).
import { createNewGame } from '../src/game/newGame';
import { leagueClubs } from '../src/game/season';
import { setEraYear } from '../src/engine/positions';
import { MatchSim } from '../src/engine/match/sim';
import { bench, onPitch } from '../src/engine/match/state';
import { playerTalk, reshape, warmUp } from '../src/engine/match/sideline';
import { getFormation } from '../src/data/formations';
import { captainLead, leadFactor, repeatFactor, SHOUT_COOLDOWN, SHOUT_LIST, SHOUT_MINUTES, shoutStatus } from '../src/engine/match/shouts';
import { tacticMods } from '../src/engine/match/team';
import { applyDraft, changeFormation, draftDiff, initialDraft, swap } from '../src/screens/match/changes/draft';

let fails = 0;
const check = (ok: boolean, msg: string) => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FEHL'} ${msg}`); };

const g = createNewGame({
  managedClubId: 'mgl', manager: { name: 'T', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
const clubs = leagueClubs(g);
const P = g.players;
setEraYear(1995);
const run = (sim: MatchSim, until: number) => { let n = 0; while (!sim.finished && (sim.minute < until || sim.phase !== 'play') && n++ < 400) { sim.step(); if (sim.minute >= until && sim.phase === 'play') break; } };

// 1) Aufwärmen: nur Ticker, keine Wirkung (Wahl Pascal 6.12.2026)
{
  const sim = new MatchSim(clubs[0], clubs[1], P, { year: 1995, seed: 7, humanSides: ['home'], live: true });
  run(sim, 60);
  const t = sim.home;
  const [b1, b2] = bench(t);
  check(warmUp(sim, 'home', b1.id, true), 'Ersatzspieler wärmt sich auf');
  run(sim, 64);
  const e1 = b1.energy, d1 = b1.day ?? 1, e2 = b2.energy;
  const out1 = onPitch(t).find((m) => m.group !== 'GK')!, out2 = onPitch(t).filter((m) => m.group !== 'GK')[1];
  const n0 = sim.events.length;
  sim.substitute('home', out1.id, b1.id);
  sim.substitute('home', out2.id, b2.id);
  const warmEv = sim.events.slice(n0).filter((e) => e.kind === 'warmup').map((e) => e.player);
  check(b1.energy === e1 && (b1.day ?? 1) === d1 && b2.energy === e2, 'Aufwärmen ändert weder Energie noch Tagesleistung');
  check(warmEv.length === 1 && warmEv[0] === b2.id, 'Ticker meldet Warmmachen nur für den, der noch nicht warm war');
  check(t.layout!.map[Object.keys(t.layout!.map).find((k) => t.layout!.map[k] === b1.id)!] === b1.id, 'Einwechsler übernimmt den Slot');
}

// 2) Co-Trainer wechselt Erschöpfte (automatisch) – ohne ihn wechselt niemand
for (const auto of [true, false]) {
  let subs = 0;
  for (let s = 0; s < 30; s++) {
    const sim = new MatchSim(clubs[2], clubs[3], P, { year: 1995, seed: 100 + s, humanSides: ['home'], live: true });
    sim.home.coach = { autoSubs: auto };
    for (const m of sim.home.players) m.energy = Math.min(m.energy, 70);
    sim.runToEnd();
    subs += sim.home.subsUsed;
  }
  if (auto) check(subs >= 30, `Co-Trainer an: ${subs} Wechsel in 30 Spielen`);
  else check(subs <= 3, `Co-Trainer aus: ${subs} Wechsel (nur Verletzungen ohne Wechselrecht wären Abgänge)`);
}

// 3) Verletzter wartet auf dich (manuell)
{
  let waited = 0, ai = 0;
  for (let s = 0; s < 80 && !waited; s++) {
    const sim = new MatchSim(clubs[4], clubs[5], P, { year: 1995, seed: 300 + s, humanSides: ['home'], live: true });
    sim.runToEnd();
    for (const e of sim.events) {
      if (e.kind === 'injury' && e.side === 'home' && e.detail === 'wartet') waited++;
      if (e.kind === 'injury' && e.side === 'away' && e.detail === 'wartet') ai++;
    }
  }
  check(waited > 0, 'manuell: Verletzter bleibt auf dem Platz und wartet');
  check(ai === 0, 'KI-Seite wechselt Verletzte wie bisher');
}

// 4) Umstellung + Entwurf
{
  const sim = new MatchSim(clubs[6], clubs[7], P, { year: 1995, seed: 5, humanSides: ['home'], live: true });
  run(sim, 30);
  const d = initialDraft(sim, 'home');
  // Nach Platzverweis/Verletzung können es weniger als elf sein – jeder Feldspieler braucht einen Slot.
  const n0 = onPitch(sim.home).length;
  check(Object.keys(d.map).length === n0, `Entwurf: alle ${n0} Feldspieler auf Slots`);
  changeFormation(sim, 'home', d, '4-3-3');
  check(d.formation === '4-3-3' && Object.keys(d.map).length === n0, 'Formation 4-3-3 im Entwurf');
  const field = Object.values(d.map)[5];
  const b = bench(sim.home)[0];
  check(swap(sim, 'home', d, field, b.id) === null && draftDiff(sim, 'home', d).ins.length === 1, 'Wechsel im Entwurf geplant');
  applyDraft(sim, 'home', d);
  check(sim.home.formation === '4-3-3' && sim.home.subsUsed === 1 && b.onPitch, 'Entwurf angewendet: Wechsel + Formation');
  const f = getFormation('4-3-3');
  const ok = onPitch(sim.home).every((m) => f.slots.some((s) => sim.home.layout!.map[s.id] === m.id && s.position === m.pos));
  check(ok, 'Positionen folgen den Slots');
  check(reshape(sim, 'home', '4-3-3', sim.home.layout!.slots, sim.home.layout!.map) === 0, 'gleiche Aufstellung: keine Änderung');
  const m = onPitch(sim.home)[3];
  const before = m.day ?? 1;
  check(playerTalk(sim, 'home', m.id, 'fordern', 4.5) !== null && (m.day ?? 1) !== before, 'Einzelgespräch wirkt auf die Tagesleistung');
  check(playerTalk(sim, 'home', m.id, 'loben', 2) === null, 'nur ein Gespräch je Halbzeit');
  // Wechsel-Limit
  const d2 = initialDraft(sim, 'home');
  const ids = Object.values(d2.map).filter((id) => sim.players[id].naturalPosition !== 'TW');
  const bs = bench(sim.home);
  let err: string | null = null;
  for (let i = 0; i < bs.length && !err; i++) err = swap(sim, 'home', d2, ids[i], bs[i].id);
  check(!!err && draftDiff(sim, 'home', d2).ins.length === sim.subsLeft(sim.home), `Wechsel-Limit greift (${err})`);
}

// 4b) Taktik nur für dieses Spiel (Wechsel-Bildschirm „Taktik öffnen“, screens/match/changes/MatchTactics.tsx):
// Einzelanweisung und Gegenspieler im Fokus über den Entwurf; die gespeicherte Vereinstaktik bleibt unberührt.
{
  const sim = new MatchSim(clubs[6], clubs[7], P, { year: 1995, seed: 9, humanSides: ['home'], humanClubIds: [clubs[6].id], live: true }); // eigener Verein: Einzelanweisungen gelten nur dort
  run(sim, 20);
  const d = initialDraft(sim, 'home');
  const slot = d.slots.find((s) => s.position !== 'TW' && d.map[s.id] && !['IV', 'LIB'].includes(s.position))!;
  const pid = d.map[slot.id];
  const target = onPitch(sim.away).find((m) => m.pos === 'MS' || m.pos === 'HS') ?? onPitch(sim.away).find((m) => m.group !== 'GK')!;
  d.tactics = { playerInstr: { [slot.id]: { pa: 1, ru: 1 } }, oppFocus: { playerId: target.id, mode: 'both' } };
  const savedPi = JSON.stringify(clubs[6].tactics.playerInstr ?? {});
  applyDraft(sim, 'home', d);
  run(sim, sim.minute + 2);
  const m = onPitch(sim.home).find((x) => x.id === pid)!;
  check(m.ins?.pa === 1 && m.ins?.ru === 1, `Einzelanweisung im Spiel wirkt (${slot.position} ${m.p.lastName}: Passspiel riskant, Läufe oft)`);
  check(!!target.mkBy, `Gegenspieler im Fokus im Spiel: ${target.p.lastName} wird bewacht`);
  check(JSON.stringify(clubs[6].tactics.playerInstr ?? {}) === savedPi && !clubs[6].tactics.oppFocus, 'gespeicherte Vereinstaktik unverändert');
}

// 5) KI-Spiele unverändert (gleicher Seed = gleiches Ergebnis, keine Seitenlinien-Ereignisse)
{
  const a = new MatchSim(clubs[0], clubs[9], P, { year: 1995, seed: 42 }); a.runToEnd();
  const b = new MatchSim(clubs[0], clubs[9], P, { year: 1995, seed: 42 }); b.runToEnd();
  check(a.score().join() === b.score().join() && !a.events.some((e) => e.kind === 'warmup' || e.kind === 'reshape'), 'KI-Spiel reproduzierbar, ohne Seitenlinie');
}

// 6) Zurufe: 15 Minuten Wirkung, 21 Minuten bis zum nächsten, Wiederholung −30 %, Wirkung wie vor dem Umbau
{
  check(SHOUT_MINUTES === 15 && SHOUT_COOLDOWN === 21, `Zuruf ${SHOUT_MINUTES} Min., Abstand ${SHOUT_COOLDOWN} Min.`);
  const sim = new MatchSim(clubs[2], clubs[5], P, { year: 1995, seed: 11, humanSides: ['home'], live: true });
  run(sim, 20);
  const m0 = sim.minute;
  check(sim.shout('home', 'druck'), `Zuruf in der ${m0}. Minute`);
  const st = shoutStatus(sim, 'home');
  check(st.active === 'druck' && st.left === 15 && st.until === m0 + 15 && st.readyAt === m0 + 21, `Status: noch ${st.left} Min., bis ${st.until}., wieder ab ${st.readyAt}.`);
  run(sim, m0 + 14);
  check(sim.home.shout === 'druck' && shoutStatus(sim, 'home').left === 1, 'nach 14 Minuten wirkt er noch');
  check(!sim.shout('home', 'ruhe'), 'kein zweiter Zuruf, solange er wirkt');
  run(sim, m0 + 16);
  const s2 = shoutStatus(sim, 'home');
  check(!s2.active && s2.wait === 5 && sim.home.shout === null, `nach 15 Minuten vorbei, Pause noch ${s2.wait} Min.`);
  check(!sim.shout('home', 'ruhe'), 'in der Pause kein Zuruf');
  run(sim, m0 + 21);
  check(sim.shout('home', 'druck'), 'nach 21 Minuten wieder möglich');
  const lf = leadFactor(captainLead(sim.home));
  check(sim.home.shoutPower <= repeatFactor(1) * lf * 1.15 + 1e-9 && sim.home.shoutPower >= repeatFactor(1) * lf * 0.85 - 1e-9,
    `Wiederholung: Stärke ${sim.home.shoutPower.toFixed(2)} im Rahmen ${(0.7 * lf * 0.85).toFixed(2)}–${(0.7 * lf * 1.15).toFixed(2)}`);
  check(repeatFactor(0) === 1 && Math.abs(repeatFactor(1) - 0.7) < 1e-9 && Math.abs(repeatFactor(2) - 0.4) < 1e-9 && repeatFactor(3) === 0.2, 'Abschlag 0 / −30 / −60 / −80 %');
  // Wirkung je Zuruf = alte feste Formeln (Tabelle SHOUT_FX)
  const old = (id: string, s: number) => {
    const m = tacticMods(undefined, 0, null, 0, 1) as any;
    switch (id) {
      case 'druck': m.att *= 1 + 0.07 * s; m.rate *= 1 + 0.12 * s; m.def *= 1 - 0.03 * s; m.drain *= 1 + 0.3 * s; break;
      case 'ruhe': m.ctrl *= 1 + 0.07 * s; m.rate *= 1 - 0.08 * s; m.errors *= 1 - 0.3 * s; m.exposed *= 1 - 0.1 * s; break;
      case 'kompakt': m.def *= 1 + 0.07 * s; m.att *= 1 - 0.04 * s; m.exposed *= 1 - 0.15 * s; break;
      case 'fluegel': m.cross *= 1 + 0.6 * s; m.att *= 1 + 0.02 * s; break;
      case 'konzentration': m.def *= 1 + 0.035 * s; m.errors *= 1 - 0.45 * s; m.cards *= 1 - 0.4 * s; break;
      case 'zweikampf': m.duel *= 1 + 0.1 * s; m.def *= 1 + 0.035 * s; m.foul *= 1 + 0.45 * s; m.cards *= 1 + 0.25 * s; break;
    }
    return JSON.stringify(m);
  };
  const same = SHOUT_LIST.every(([id]) => [0.2, 0.83, 1.1].every((s) => JSON.stringify(tacticMods(undefined, 0, id, s, 1)) === old(id, s)));
  check(same, 'Wirkung der sechs Zurufe unverändert (bitgleich)');
  // KI ruft nie
  const ai = new MatchSim(clubs[2], clubs[5], P, { year: 1995, seed: 12, humanSides: ['home'], live: true });
  ai.runToEnd();
  check(!ai.events.some((e) => e.kind === 'shout'), 'KI-Seite gibt keine Zurufe');
}

console.log(fails ? `${fails} Prüfung(en) fehlgeschlagen.` : 'Seitenlinien-Test bestanden.');
if (fails) process.exit(1);
