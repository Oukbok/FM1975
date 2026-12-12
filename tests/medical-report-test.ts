// Medizincheck vor Transfers + Gegnerbericht je Epoche (ohne UI):  npm run test:medreport
// 1) Medizincheck: Stufe je Epoche, aktuelle Verletzung sieht jeder, vorgemerkter Rückfall findet 1975 selten,
//    ab 2012 fast immer; Befund bleibt beim erneuten Öffnen gleich; Nachverhandlung einmal, senkt die Ablöse
//    oder wird abgelehnt; ohne Ack wartet das Spielergespräch (medicalPending), alte Gespräche mit Runden nicht.
// 2) Gegnerbericht: Stufe nach Jahr und Stab (Tribüne → Video → Daten), Inhalt wächst je Stufe.
// 3) Wirkung: Empfehlungen prüfen die eigene Taktik, Vorteil nur gelesen + umgesetzt, wächst mit Stufe/Analyse,
//    Match-Engine hebt die Tagesform der Seite an (gleicher Zufall), über viele Spiele ein kleines Plus.
import { createNewGame } from '../src/game/newGame';
import { canRenegotiate, ensureMedical, medicalPending, medTierOf, renegotiateAfterMedical, runMedical, acceptMedical } from '../src/game/medicalCheck';
import { buildOppReport, markReport, prepBonusOf, prepFitOf, prepMax, reportSeen, reportTierOf, tipFits } from '../src/game/oppReport';
import { createMatchSim } from '../src/engine/match';
import { ensureStaff } from '../src/game/staffGame';
import { Game } from '../src/game/state';
import { startTalk, TransferTalk } from '../src/game/transferTalks';
import { INJURY_DEFS } from '../src/data/injuryCatalog';

let seed = 41;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) fails++; console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); };

function fresh(date = '1975-07-10'): Game {
  const g = createNewGame({
    managedClubId: 'mgl',
    manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
    difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
  });
  g.calendar.currentDate = date;
  const own = g.clubs[g.managedClubId];
  own.finances.transferBudget = 50_000_000;
  own.finances.wageBudget = 10_000_000;
  return g;
}

// ---------------------------------------------------------------- 1) Medizincheck
{
  ok(medTierOf(1975, true) === 1 && medTierOf(1990, true) === 2 && medTierOf(2005, true) === 3 && medTierOf(2020, true) === 4, 'Stufe je Epoche: 1975 Arzt, 1990 Röntgen, 2005 MRT, 2020 Komplettcheck');
  ok(medTierOf(2020, false) === 3 && medTierOf(1975, false) === 1, 'Ohne Mannschaftsarzt eine Stufe weniger (nie unter 1)');

  const g = fresh();
  const own = g.clubs[g.managedClubId];
  const cands = Object.values(g.players).filter((p) => p.clubId !== own.id && g.clubs[p.clubId] && !p.isYouth && p.age <= 29 && g.clubs[p.clubId].reputation < own.reputation - 5)
    .sort((a, b) => b.overall - a.overall);
  const target = cands[3];
  const t = startTalk(g, target.id) as TransferTalk;
  ok(typeof t === 'object' && t.phase === 'club', 'Gespräch beginnt beim Verein');
  ok(ensureMedical(g, t) === null && !medicalPending(t), 'Kein Medizincheck vor der Einigung mit dem Verein');
  t.phase = 'player';
  t.pkg = { fee: 400_000, installments: false, sellOn: 0, bonus: 0 };
  ok(medicalPending(t), 'Nach der Einigung wartet das Spielergespräch auf den Medizincheck');
  const r = ensureMedical(g, t)!;
  ok(!!r && r.tier === 1 && r.lines.length >= 3, `Befund 1975: ${r.lines.map((l) => `${l.k}=${l.v}`).join(' | ')}`);
  ok(ensureMedical(g, t) === r && JSON.stringify(runMedical(g, t)!.lines) === JSON.stringify(r.lines), 'Befund bleibt beim erneuten Öffnen gleich');
  acceptMedical(t);
  ok(!medicalPending(t), 'Weiter zum Spielergespräch');

  // Alte Gespräche mitten im Spielergespräch: kein Medizincheck mehr dazwischen.
  const old = { ...t, medical: undefined, pRound: 2 } as TransferTalk;
  ok(!medicalPending(old), 'Altes Gespräch mit Runden: kein Medizincheck dazwischen');

  // Aktuelle Verletzung sieht jeder Arzt.
  const def = INJURY_DEFS.find((d) => d.id === 'kreuz') ?? INJURY_DEFS[0];
  target.injury = { id: 'x', type: def.type, severity: 'severe', description: def.name, startDate: '1975-07-01', expectedReturnDate: '1975-12-01', daysRemaining: 140, totalDays: 150, code: def.id, fromTraining: false };
  const rInj = runMedical(g, t)!;
  ok(rInj.lines[0].flag === 'bad' && rInj.risk >= 2, `Verletzung erkannt: ${rInj.lines[0].v}`);
  target.injury = null;

  // Vorgemerkter Rückfall: 1975 selten, ab 2012 fast immer gefunden (über viele Gespräche gezählt).
  const findRate = (date: string) => {
    let found = 0, n = 0;
    for (const p of cands.slice(0, 60)) {
      g.calendar.currentDate = date;
      const tt = { ...t, id: `tt_${p.id}_${date}`, playerId: p.id, medical: undefined } as TransferTalk;
      p.injuryRecur = { c: def.id, d: '2030-01-01' };
      const rr = runMedical(g, tt)!;
      if (rr.lines.some((l) => l.flag === 'bad' && /nicht ausgeheilt/.test(l.v))) found++;
      n++;
      delete p.injuryRecur;
    }
    return found / n;
  };
  const f75 = findRate('1975-07-10'), f20 = findRate('2020-07-10');
  ok(f75 < 0.35 && f20 > 0.65, `Versteckter Rückfall gefunden: 1975 ${Math.round(f75 * 100)} %, 2020 ${Math.round(f20 * 100)} % (mit Arzt im Stab: ${ensureStaff(g).some((m) => m.roleId === 'mannschaftsarzt')})`);
  g.calendar.currentDate = '1975-07-10';

  // Nachverhandlung: nur bei bedenklichem Befund, einmal (2020: Komplettcheck findet den Schaden).
  g.calendar.currentDate = '2020-07-10';
  const t2 = { ...t, id: 't2', medical: undefined, pkg: { fee: 600_000, installments: false, sellOn: 0, bonus: 0 }, log: [] } as TransferTalk;
  target.injuryRecur = { c: def.id, d: '2030-01-01' };
  target.injuryCareerEnd = '1976-06-30';
  ensureMedical(g, t2);
  const m2 = t2.medical!;
  if (m2.risk >= 2) {
    ok(canRenegotiate(t2), 'Bedenklicher Befund: Nachverhandlung möglich');
    renegotiateAfterMedical(g, t2);
    ok(m2.ack === 'renego' && (m2.renego === 0 ? t2.pkg!.fee === 600_000 : t2.pkg!.fee < 600_000), `Nachverhandlung: ${m2.renego ? `Ablöse ${t2.pkg!.fee}` : 'abgelehnt'}`);
    ok(!canRenegotiate(t2) && !medicalPending(t2), 'Nur ein Versuch, danach weiter');
  } else {
    ok(!canRenegotiate(t2), `Unauffälliger Befund (1975 übersehen): keine Nachverhandlung (Risiko ${m2.risk})`);
  }
  ok(m2.risk >= 2, `2020 findet der Komplettcheck den verdeckten Schaden (Risiko ${m2.risk})`);
  delete target.injuryRecur; delete target.injuryCareerEnd;
  g.calendar.currentDate = '1975-07-10';
}

// ---------------------------------------------------------------- 2) Gegnerbericht
{
  ok(reportTierOf(1980, new Set(['videoanalyst'])) === 1, 'Vor 1993 immer Tribüne');
  ok(reportTierOf(2000, new Set(['videoanalyst'])) === 2 && reportTierOf(2000, new Set(['gegnerbeobachter'])) === 1, 'Ab 1993 Video nur mit Analyst');
  ok(reportTierOf(2020, new Set(['datenanalyst'])) === 3 && reportTierOf(2020, new Set(['videoanalyst'])) === 2, 'Ab 2013 Daten nur mit Daten-/Spielanalyst');

  const g = fresh('1975-09-01');
  const opp = Object.values(g.clubs).find((c) => c.id !== g.managedClubId && c.playerIds.length > 15)!;
  const r1 = buildOppReport(g, opp.id)!;
  ok(!!r1 && r1.tier === 1 && r1.danger.length === 2 && !r1.numbers, `1975: ${r1.title}, ${r1.basis}, Formation ${r1.formation.sure ? '' : 'vermutlich '}${r1.formation.label}, ${r1.danger.map((d) => `${d.name} (${d.note})`).join(', ')}`);
  ok(r1.style.length >= 1, `Spielweise: ${r1.style.join(' ')}`);

  // Spätere Epoche mit Analysten im Stab.
  const staff = ensureStaff(g);
  const base = staff[0];
  g.calendar.currentDate = '2020-09-01';
  staff.push({ ...base, id: 'st_test_da', roleId: 'datenanalyst', name: 'Test Daten' });
  for (const id of opp.playerIds) { const p = g.players[id]; if (p?.seasonStats) { p.seasonStats.appearances = 12; p.seasonStats.goals = 3; } }
  const r3 = buildOppReport(g, opp.id)!;
  ok(r3.tier === 3 && r3.danger.length === 3 && !!r3.numbers?.length && !!r3.advice?.length && r3.formation.sure, `2020 mit Datenanalyst: ${r3.title}, ${r3.numbers!.map((n) => `${n.k} ${n.v}`).join(', ')}`);
  ok(r3.danger.every((d) => !!d.stat), 'Datenbericht: Saisonwerte je Spieler');
  staff.pop();
  staff.push({ ...base, id: 'st_test_va', roleId: 'videoanalyst', name: 'Test Video' });
  const r2 = buildOppReport(g, opp.id)!;
  ok(r2.tier === 2 && !r2.numbers && !!r2.advice?.length && !!r2.weak, `2020 nur mit Videoanalyst: ${r2.title}, Schwachstelle: ${r2.weak}`);
  staff.pop();
}

// ---------------------------------------------------------------- 3) Wirkung des Gegnerberichts
{
  const g = fresh('1975-09-01');
  const own = g.clubs[g.managedClubId];
  const opp = Object.values(g.clubs).find((c) => c.id !== g.managedClubId && c.playerIds.length > 15 && c.tactics)!;
  const r = buildOppReport(g, opp.id)!;
  ok(r.tips.length >= 1 && r.advice!.length === r.tips.length, `Immer mindestens eine Empfehlung (1975): ${r.tips.map((x) => x.key).join(', ')}`);
  ok(tipFits('deep', { ...own.tactics!, tempo: 70 }) && !tipFits('deep', { ...own.tactics!, tempo: 40 }), 'Tiefe: Tempo hoch passt');
  ok(tipFits('air', { ...own.tactics!, crossStyle: 'high' }) && !tipFits('air', { ...own.tactics!, crossStyle: 'low' }), 'Luft: hohe Flanken passen');
  ok(tipFits('secure', { ...own.tactics!, style: 'balanced', defensiveLine: 40 }) && !tipFits('secure', { ...own.tactics!, style: 'attacking', defensiveLine: 40 }), 'Absichern: nicht offensiv, Linie tief');
  ok(prepMax(1, 0) < prepMax(2, 0) && prepMax(2, 20) < prepMax(3, 20) && prepMax(3, 20) <= 0.0101 && prepMax(1, 0) >= 0.0029, `Höchstwert je Stufe: ${[prepMax(1, 0), prepMax(1, 20), prepMax(2, 20), prepMax(3, 20)].map((x) => (x * 100).toFixed(2) + ' %').join(' / ')}`);
  // Taktik passend stellen: alle Empfehlungen erfüllt.
  const tt = own.tactics!;
  for (const tip of r.tips) {
    if (tip.key === 'deep' || tip.key === 'quick') { tt.tempo = 65; tt.buildup = 'mixed'; }
    if (tip.key === 'secure') { tt.style = 'balanced'; tt.defensiveLine = 40; }
    if (tip.key === 'wide') tt.widthFocus = 70;
    if (tip.key === 'air') tt.crossStyle = 'high';
  }
  const fit = prepFitOf(r, tt);
  ok(fit.done === fit.total && fit.bonus > 0, `Alles umgesetzt: ${fit.done}/${fit.total}, Vorteil ${(fit.bonus * 100).toFixed(2)} %`);
  const mid = 'test-match-1';
  ok(!reportSeen(g, mid) && prepBonusOf(g, mid, opp.id) === 0, 'Ungelesen: kein Vorteil');
  markReport(g, mid, false);
  ok(reportSeen(g, mid) && prepBonusOf(g, mid, opp.id) === 0, 'Übersprungen: gezeigt, aber kein Vorteil');
  markReport(g, mid, true); markReport(g, mid, false);
  ok(Math.abs(prepBonusOf(g, mid, opp.id) - fit.bonus) < 0.0002, `Gelesen (bleibt gelesen): Vorteil ${(prepBonusOf(g, mid, opp.id) * 100).toFixed(2)} %`);
  ok(prepBonusOf(g, 'anderes-spiel', opp.id) === 0, 'Nur für das eine Spiel');
  ok(!!(g as any).humans?.h1?.oppReport, 'Gespeichert je Manager (humans.h1.oppReport)');

  // Engine: gleicher Startwert, Tagesform der Seite um den Vorteil höher.
  const a = createMatchSim(own, opp, g.players, { date: '1975-09-01', seed: 77, humanClubIds: [own.id] });
  const b = createMatchSim(own, opp, g.players, { date: '1975-09-01', seed: 77, humanClubIds: [own.id], prep: { home: 0.02 } });
  const ca = a.home.players[0].cond, cb = b.home.players[0].cond, oa = a.away.players[0].cond, ob = b.away.players[0].cond;
  ok(Math.abs(cb / ca - 1.02) < 0.001 && oa === ob, `Engine: Tagesform ×${(cb / ca).toFixed(3)}, Gegner unverändert`);
  // Über viele Spiele: kleines Plus an Punkten (Größenordnung prüfen, nicht genau).
  let pa = 0, pb = 0;
  const N = 1000;
  for (let i = 0; i < N; i++) {
    for (const [prep, add] of [[0, (x: number) => { pa += x; }], [0.01, (x: number) => { pb += x; }]] as const) {
      const sim = createMatchSim(own, opp, g.players, { date: '1975-09-01', seed: 1000 + i, humanClubIds: [own.id], prep: { home: prep } });
      sim.runToEnd();
      const [h, w] = sim.score();
      add(h > w ? 3 : h === w ? 1 : 0);
    }
  }
  const dPts = (pb - pa) / N;
  ok(dPts > -0.02 && dPts < 0.2, `Vorteil 1 % über ${N} Spiele: ${(pa / N).toFixed(2)} → ${(pb / N).toFixed(2)} Punkte je Spiel (+${dPts.toFixed(3)})`);
}

console.log(fails ? `\n${fails} Fehler.` : '\nAlles in Ordnung.');
process.exit(fails ? 1 : 0);
