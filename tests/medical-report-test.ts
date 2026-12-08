// Medizincheck vor Transfers + Gegnerbericht je Epoche (ohne UI):  npm run test:medreport
// 1) Medizincheck: Stufe je Epoche, aktuelle Verletzung sieht jeder, vorgemerkter Rückfall findet 1975 selten,
//    ab 2012 fast immer; Befund bleibt beim erneuten Öffnen gleich; Nachverhandlung einmal, senkt die Ablöse
//    oder wird abgelehnt; ohne Ack wartet das Spielergespräch (medicalPending), alte Gespräche mit Runden nicht.
// 2) Gegnerbericht: Stufe nach Jahr und Stab (Tribüne → Video → Daten), Inhalt wächst je Stufe.
import { createNewGame } from '../src/game/newGame';
import { canRenegotiate, ensureMedical, medicalPending, medTierOf, renegotiateAfterMedical, runMedical, acceptMedical } from '../src/game/medicalCheck';
import { buildOppReport, reportTierOf } from '../src/game/oppReport';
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

console.log(fails ? `\n${fails} Fehler.` : '\nAlles in Ordnung.');
process.exit(fails ? 1 : 0);
