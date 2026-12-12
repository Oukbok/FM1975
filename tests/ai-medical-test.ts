// Medizincheck der KI-Vereine (ohne UI):  npm run test:aimedical
// 1) Fachwissen-Zuschlag im Rahmen ±0,12 (Skala 1–99).
// 2) Gesunde Spieler: KI kauft fast immer wie geplant.
// 3) Vorgemerkter Rückfall: 1975 übersieht die KI ihn meist, 2020 findet ein großer Verein ihn fast immer
//    (Absage oder gesenkte Ablöse); was übersehen wird, landet als `medMiss` am Spieler.
// 4) Lange aktuelle Verletzung: Leihe wird abgesagt.
// 5) Übersehener Rückfall bricht beim neuen Verein auf → Sportpresse meldet den Fehlkauf (einmal).
// 6) Immer gleiches Ergebnis für denselben Tag (kein Zufall), Zähler in aiSquadLog.
import { createNewGame } from '../src/game/newGame';
import { aiMedical, aiMedMissStrikes, aiMedSetup, noteAiMedMiss } from '../src/game/aiMedical';
import { medSkillBonus } from '../src/game/medicalCheck';
import { squadLogNow } from '../src/game/aiSquadLog';
import { isAiClub } from '../src/game/aiClubs';
import { Game } from '../src/game/state';
import { INJURY_DEFS } from '../src/data/injuryCatalog';
import type { Club, Player } from '../src/types';

let seed = 43;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c) fails++; console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); };

const g: Game = createNewGame({
  managedClubId: 'mgl',
  manager: { name: 'Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'newcomer' } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
});
g.calendar.currentDate = '1975-07-10';
const ai = Object.values(g.clubs).filter((c) => isAiClub(g, c)).sort((a, b) => b.reputation - a.reputation);
const big = ai[0], small = ai[ai.length - 1];
const others = (buyer: Club): Player[] => Object.values(g.players).filter((p) => g.clubs[p.clubId] && p.clubId !== buyer.id && !p.isYouth).slice(0, 120);
const def = INJURY_DEFS.find((d) => d.id === 'kreuz') ?? INJURY_DEFS[0];

// 1) Zuschlag
ok(medSkillBonus(1) >= -0.12 && medSkillBonus(99) <= 0.12 && medSkillBonus(84) > 0.1 && Math.abs(medSkillBonus(60)) < 0.06,
  `Zuschlag Fachwissen: 1 → ${medSkillBonus(1).toFixed(3)}, 60 → ${medSkillBonus(60).toFixed(3)}, 84 → ${medSkillBonus(84).toFixed(3)}`);
console.log(`     Stufe 1975: ${big.name} ${aiMedSetup(g, big, 1975).tier}, ${small.name} ${aiMedSetup(g, small, 1975).tier}`);

// 2) Gesunde Spieler
{
  let go = 0, n = 0;
  for (const p of others(big)) {
    if (p.injury || p.injuryRecur || p.injuryCareerEnd || (p.history?.injuries ?? []).length) continue;
    n++;
    if (aiMedical(g, p, big, 300_000).act === 'go') go++;
  }
  ok(n > 30 && go / n >= 0.85, `Gesunde Spieler 1975: ${go}/${n} Wechsel wie geplant`);
}

// 3) Vorgemerkter Rückfall
const rate = (buyer: Club, date: string) => {
  g.calendar.currentDate = date;
  let found = 0, missed = 0, n = 0;
  for (const p of others(buyer).slice(0, 80)) {
    if (p.injury) continue;
    const keep = p.injuryRecur;
    p.injuryRecur = { c: def.id, d: '2040-01-01' };
    const r = aiMedical(g, p, buyer, 500_000);
    if (r.act !== 'go' || r.risk >= 2) found++;
    if (r.missed) missed++;
    n++;
    p.injuryRecur = keep;
  }
  return { f: found / n, m: missed / n };
};
const s75 = rate(small, '1975-07-10');
const b20 = rate(big, '2020-07-10');
ok(s75.f < 0.4 && s75.m > 0.5, `1975 kleiner Verein: ${Math.round(s75.f * 100)} % erkannt, ${Math.round(s75.m * 100)} % übersehen`);
ok(b20.f > 0.7, `2020 großer Verein: ${Math.round(b20.f * 100)} % erkannt (Stufe ${aiMedSetup(g, big, 2020).tier})`);

// 4) Lange aktuelle Verletzung → Leihe abgesagt
{
  g.calendar.currentDate = '1990-07-10';
  const p = others(big)[5];
  const keep = p.injury;
  p.injury = { id: 'x', type: def.type, severity: 'severe', description: def.name, startDate: '1990-07-01', expectedReturnDate: '1990-12-01', daysRemaining: 120, totalDays: 150, code: def.id, fromTraining: false } as any;
  ok(aiMedical(g, p, big, 0, 'loan').act === 'drop', 'Lange Verletzung: Leihe abgesagt');
  p.injury = keep;
}

// 5) Fehlkauf meldet die Presse
{
  g.calendar.currentDate = '1980-08-01';
  const p = others(small).find((x) => x.clubId !== g.managedClubId && !x.injury)!;
  const r = { act: 'go' as const, fee: 100_000, tier: 1 as const, risk: 0, missed: true };
  noteAiMedMiss(g, p, r);
  ok(p.medMiss?.c === p.clubId, 'Übersehenes Problem am Spieler vermerkt');
  const before = JSON.stringify(g).length;
  g.calendar.currentDate = '1980-11-01';
  aiMedMissStrikes(g, p, true);
  const wire = JSON.stringify(g).includes(`Fehlkauf? ${p.fullName}`);
  ok(wire && !p.medMiss, `Rückfall nach drei Monaten: Sportpresse meldet den Fehlkauf (${JSON.stringify(g).length > before ? 'neu' : '?'})`);
  noteAiMedMiss(g, p, r);
  g.calendar.currentDate = '1982-11-01';
  aiMedMissStrikes(g, p, true);
  ok(!p.medMiss, 'Nach über einem Jahr keine Meldung mehr, Vermerk weg');
}

// 6) Kein Zufall, Zähler
{
  g.calendar.currentDate = '2005-07-10';
  const p = others(big)[7];
  p.injuryRecur = { c: def.id, d: '2040-01-01' };
  const a = aiMedical(g, p, big, 800_000), b = aiMedical(g, p, big, 800_000);
  ok(a.act === b.act && a.fee === b.fee, `Gleicher Tag, gleiches Ergebnis (${a.act}, Ablöse ${a.fee})`);
  delete p.injuryRecur;
  const log = squadLogNow(g);
  ok((log.medDrops ?? 0) + (log.medCuts ?? 0) > 0, `Zähler: ${log.medDrops} Absagen, ${log.medCuts} Nachverhandlungen, ${log.medMissed} übersehen`);
}

console.log(fails ? `\n${fails} Fehler.` : '\nAlles in Ordnung.');
process.exit(fails ? 1 : 0);
