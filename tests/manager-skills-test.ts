// =============================================================================
// Manager-Fähigkeiten (game/managerSkills/) ohne UI:
//  • Startverteilung aus dem Spielstart (Schwierigkeit → Startpunkte, Grenze Stufe 6)
//  • eine Saison ab 1975 als Mensch: Spiele gezählt, Erfahrung, Erfahrungspunkte,
//    Meilensteine nur einmal, Punkte mit Rang/Bereich, Grenzen beim Setzen
//  • Wirkung: Faktoren je Stufe, Marketing-Zuschlag auf Buchungen nur beim eigenen Verein
//  • alter Spielstand ohne Zustand: migrateManagerSkills idempotent
//   npm run test:mgrskills
// =============================================================================
import { createNewGame } from '../src/game/newGame';
import { processDay, DayUi } from '../src/game/day';
import { findOwnMatchDue, quickSimOwnMatch } from '../src/game/ownMatch';
import { CalendarEngine } from '../src/engine/calendar';
import { book } from '../src/engine/financeBook';
import { bindGameIds } from '../src/game/resetModuleState';
import { migrateManagerSkills, xpForResult } from '../src/game/managerSkills/apply';
import { mgrFeeFactor, mgrIncomeFactor, mgrTrainFactor, mgrYouthPotBonus } from '../src/game/managerSkills/effects';
import { MGR_BASE, MGR_MAX, MGR_SKILLS, RANK_CAP, START_POINTS } from '../src/game/managerSkills/skills';
import { MILESTONES } from '../src/game/managerSkills/milestones';
import { ensureMgrSkills, mgrSkillsPeek, sanitizeStart, spendPoint, spentOf, startBonusFor, startBudget, startCanRaise } from '../src/game/managerSkills/state';
import { Game } from '../src/game/state';
import { personOf } from '../src/game/person';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, key: () => null, length: 0, clear: () => store.clear() };
let seed = 1975;
Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let fails = 0;
const ok = (c: boolean, msg: string) => { console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };
const ui: DayUi = { onOwnMatch: () => {}, onRatingCeremony: () => {}, onSeasonEnd: () => {}, onOwnMatchDue: () => {}, onCupDraw: () => false, onCampEnd: () => false, onTransferWindow: () => false, onIndoorShow: () => false };

// --- Startverteilung ------------------------------------------------------------------------------
const want = { angriff: 9, abwehr: 6, athletik: 6, marketing: 5 };
const lv = sanitizeStart(want, START_POINTS.normal);
ok(lv.angriff === RANK_CAP.start, `Start höchstens Stufe ${RANK_CAP.start} (angriff ${lv.angriff})`);
ok(spentOf(lv) <= START_POINTS.normal, `Startpunkte eingehalten (${spentOf(lv)} von ${START_POINTS.normal})`);
ok(spentOf(sanitizeStart({ angriff: 6, abwehr: 6, athletik: 6, taktik: 6, fuehrung: 6 }, START_POINTS.hard)) === START_POINTS.hard, `Schwer: Verteilung wird bei ${START_POINTS.hard} Punkten gekappt`);
ok(MGR_BASE === 1 && Object.values(sanitizeStart({}, 20)).every((v) => v === 1), 'Grundstufe 1 (Wunsch Pascal 12.12.2026)');
// Werdegang: Ex-Profi 5 Punkte nur für Training, Taktik-Fuchs 5 nur für Mannschaft, Legende 4 frei.
const exb = startBonusFor('ex_pro');
ok(exb.n === 5 && exb.area === 'training', 'Ex-Profi: 5 Fähigkeitspunkte für Training');
const b1 = startBudget({ angriff: 6, marketing: 3 }, 2, exb);
ok(b1.lv.angriff === 6 && b1.lv.marketing === 3 && b1.free === 0 && b1.bonus === 0, `Werdegang-Punkte nur im Bereich, Rest aus freien Punkten (${JSON.stringify(b1)})`);
const b2 = startBudget({ marketing: 6 }, 2, exb);
ok(b2.lv.marketing === 3 && b2.bonus === 5, 'Training-Punkte gehen nicht auf Marketing');
ok(!startCanRaise(b2, 'marketing', exb) && startCanRaise(b2, 'abwehr', exb), 'Plus nur, wo Punkte passen');
ok(startBonusFor('legend').area === undefined && startBonusFor('rookie').n === 3, 'Legende frei, Newcomer 3 Punkte');

seed = 1975;
const g: Game = createNewGame({
  managedClubId: 'fra', startYear: 1975,
  manager: { name: 'Pascal Test', nationality: 'GER', birthYear: 1940, style: 'balanced', background: 'ex_pro', skills: { angriff: 6, taktik: 5, marketing: 4 } } as any,
  difficulty: 'normal' as any, realisticSquads: true, injuriesEnabled: true, speedMs: 300,
} as any);
const st = ensureMgrSkills(g);
ok(st.lv.angriff === 6 && st.lv.taktik === 5 && st.lv.marketing === 4 && st.lv.abwehr === 1, 'Verteilung aus dem Spielstart übernommen');
// Ex-Profi: Angriff 1→6 aus den 5 Training-Punkten, Taktik +4 und Marketing +3 aus den freien.
ok(st.bank.length === START_POINTS.normal - 7 && st.bank.every((p) => p.rank === 'start' && !p.area), `Rest als Startpunkte auf dem Konto (${st.bank.length})`);
ok(!!(g as any).humans?.h1?.skills, 'Ablage je Manager unter humans.h1.skills');

// --- Wirkung je Stufe -----------------------------------------------------------------------------
ok(Math.abs(mgrTrainFactor(g, 'shooting') - (1 + 0.15 * 0.22)) < 1e-9, `Angriff 6: Abschlusstraining ×${mgrTrainFactor(g, 'shooting').toFixed(3)}`);
ok(mgrTrainFactor(g, 'defending') < 1, `Abwehr 1: Abwehrtraining ×${mgrTrainFactor(g, 'defending').toFixed(3)} (Nachteil)`);
ok(mgrTrainFactor(g, 'recovery') === 1, 'Regeneration unberührt');
ok(mgrIncomeFactor(g) === 1, 'Marketing 4 neutral');
ok(mgrFeeFactor(g) > 1 && mgrYouthPotBonus(g) < 0, 'Verhandlung/Jugend 1: Nachteile');
st.lv.marketing = 10;
bindGameIds(g);
const own = g.clubs[g.managedClubId];
const other = Object.values(g.clubs).find((c) => c.id !== own.id)!;
const b0 = own.finances.balance, o0 = other.finances.balance;
book(own.finances, g.calendar.currentDate, 100000, 'sponsorship', 'Test', false);
book(other.finances, g.calendar.currentDate, 100000, 'sponsorship', 'Test', false);
book(own.finances, g.calendar.currentDate, 100000, 'ticket_sales', 'Test', false);
ok(own.finances.balance - b0 === 100000 + Math.round(100000 * (1 + 0.15 * 0.5)) , `Marketing 10 (1975, halbe Wirkung): +${own.finances.balance - b0 - 200000} auf Sponsoring, Karten unberührt`);
ok(other.finances.balance - o0 === 100000, 'Andere Vereine ohne Zuschlag');
own.finances.balance = b0; own.finances.income.sponsorship -= Math.round(100000 * 1.075); own.finances.income.ticketSales -= 100000; other.finances.balance = o0; other.finances.income.sponsorship -= 100000;
st.lv.marketing = 4;

// --- Erfahrung je Wettbewerb ----------------------------------------------------------------------
ok(xpForResult({ kind: 'liga', label: '' }, 1, true) === 10 && xpForResult({ kind: 'liga', label: '' }, 3, true) === 3, 'Liga: 1. Liga 10, 3. Ebene 3');
ok(xpForResult({ kind: 'euro', euroComp: 'ec', label: '' }, 1, true) === 40, 'Pokal der Landesmeister 40');
ok(xpForResult({ kind: 'pokal', label: 'Pokal · Finale' }, 1, true) === 25 && xpForResult({ kind: 'pokal', label: 'Pokal · Halbfinale' }, 1, true) === 18, 'Pokal: Finale 25, Halbfinale 18');

// --- Eine Saison ----------------------------------------------------------------------------------
let n = 0;
while (!CalendarEngine.isSeasonOver(g.calendar) && n++ < 1200) {
  const went = processDay(g, ui);
  if (!went) {
    const due = findOwnMatchDue(g);
    if (due) { quickSimOwnMatch(g, due); processDay(g, ui); }
  }
}
const s2 = mgrSkillsPeek(g)!;
const xpPts = s2.bank.filter((p) => p.rank === 'xp').length;
console.log(`     Spiele ${s2.games}, Erfahrungspunkte ${s2.xpPts} (+${s2.xp} XP), Meilensteine: ${Object.keys(s2.ms).join(', ') || '–'}, Konto ${s2.bank.length}`);
ok(s2.games >= 30, `Pflichtspiele gezählt (${s2.games})`);
ok(s2.xpPts >= 1 && xpPts === s2.xpPts, `Erfahrungspunkte verdient (${s2.xpPts})`);
ok(personOf(g).messages.some((m) => m.category === 'milestone' && /Fähigkeitspunkt/.test(m.subject)), 'Nachricht zum Erfahrungspunkt');
for (const id of Object.keys(s2.ms)) ok(s2.bank.filter((p) => p.src === id).length <= 1, `Meilenstein ${id} nur einmal vergeben`);

// --- Grenzen beim Setzen ------------------------------------------------------------------------
s2.bank = [{ rank: 'xp', src: 'xp', date: g.calendar.currentDate }, { rank: 'bronze', area: 'business', src: 't', date: g.calendar.currentDate }];
s2.lv.angriff = 6;
ok(!spendPoint(g, 'angriff'), 'Erfahrungspunkt reicht nicht über Stufe 6');
ok(!spendPoint(g, 'taktik') || s2.lv.taktik === 6, 'Bronze „Geschäft“ nicht auf Taktik');
s2.bank = [{ rank: 'bronze', area: 'business', src: 't', date: g.calendar.currentDate }];
ok(spendPoint(g, 'verhandlung') && s2.bank.length === 0, 'Bronze „Geschäft“ auf Verhandlung');
s2.bank = [{ rank: 'platinum', src: 'ec1', date: g.calendar.currentDate }];
s2.lv.angriff = 9;
ok(spendPoint(g, 'angriff') && s2.lv.angriff === 10, 'Platin hebt bis Stufe 10');

// --- Fenster beim Punktgewinn ----------------------------------------------------------------------
ok((s2.news?.length ?? 0) > 0 && s2.news!.some((x) => x.src === 'xp'), `Vormerkung fürs Fenster (${s2.news?.map((x) => `${x.src}×${x.n}`).join(', ')})`);
ok((s2.news ?? []).filter((x) => x.src === 'xp').length <= 1, 'Erfahrung im Fenster zusammengefasst');

// --- Maximalstufe erreichbar (Wunsch Pascal 12.12.2026) ----------------------------------------------
// Alle Meilensteine + 30 Erfahrungspunkte + normale Startpunkte: jede Fähigkeit muss auf 10 kommen.
const cnt = (r: string) => MILESTONES.filter((m) => m.rank === r).length;
console.log(`     Meilensteine: ${MILESTONES.length} (Platin ${cnt('platinum')}, Gold ${cnt('gold')}, Silber ${cnt('silver')}, Bronze ${cnt('bronze')})`);
ok(cnt('platinum') >= MGR_SKILLS.length, `Genug Platin für alle Fähigkeiten auf 10 (${cnt('platinum')})`);
const d0 = g.calendar.currentDate;
s2.lv = Object.fromEntries(MGR_SKILLS.map((k) => [k, MGR_BASE])) as any;
s2.bank = [
  ...Array.from({ length: START_POINTS.normal }, () => ({ rank: 'start' as const, src: 'start', date: d0 })),
  ...Array.from({ length: 30 }, () => ({ rank: 'xp' as const, src: 'xp', date: d0 })),
  ...MILESTONES.map((m) => ({ rank: m.rank, area: m.area, src: m.id, date: d0 })),
];
for (let L = MGR_BASE + 1; L <= MGR_MAX; L++) for (const k of MGR_SKILLS) if (s2.lv[k] < L) spendPoint(g, k);
ok(MGR_SKILLS.every((k) => s2.lv[k] === MGR_MAX), `Alle Fähigkeiten auf 10 erreichbar (${MGR_SKILLS.map((k) => s2.lv[k]).join(' ')})`);
// Ohne die Erfolge einer Ausnahmekarriere (verborgene Meilensteine) nicht alles auf 10.
s2.lv = Object.fromEntries(MGR_SKILLS.map((k) => [k, MGR_BASE])) as any;
s2.bank = [
  ...Array.from({ length: START_POINTS.normal + 30 }, () => ({ rank: 'xp' as const, src: 'xp', date: d0 })),
  ...MILESTONES.filter((m) => !m.hidden).map((m) => ({ rank: m.rank, area: m.area, src: m.id, date: d0 })),
];
for (let L = MGR_BASE + 1; L <= MGR_MAX; L++) for (const k of MGR_SKILLS) if (s2.lv[k] < L) spendPoint(g, k);
ok(!MGR_SKILLS.every((k) => s2.lv[k] === MGR_MAX), `Ohne verborgene Meilensteine nicht alles auf 10 (${MGR_SKILLS.map((k) => s2.lv[k]).join(' ')})`);

// --- Alter Spielstand -----------------------------------------------------------------------------
delete (g as any).humans.h1.skills;
migrateManagerSkills(g);
const m1 = JSON.stringify(mgrSkillsPeek(g));
migrateManagerSkills(g);
ok(!!mgrSkillsPeek(g) && JSON.stringify(mgrSkillsPeek(g)) === m1, 'migrateManagerSkills legt an und ist idempotent');
ok(MGR_SKILLS.length === 8, 'Acht Fähigkeiten');

console.log(fails ? `\n${fails} Fehler` : '\nAlles in Ordnung');
process.exit(fails ? 1 : 0);
