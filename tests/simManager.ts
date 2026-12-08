// =============================================================================
// MANAGER-AUTOPILOT für die Test-Vorlagen (scripts/make-test-saves.mjs, MANAGER=1 in tests/sim.ts)
// -----------------------------------------------------------------------------
// Wunsch Pascal: Die Vorlagen nach 10, 25 und 50 Jahren sollen aussehen, als hätte ein
// Mensch den Verein seit 1975 geführt. Kader, Verträge, Transfers, Jugend, Stadion,
// Gelände, Kredite und Eintrittspreise führt wie in jeder Simulation die KI
// (`simAutoManage`). Neu ist das Trainerteam: Mit `simOwnStaff` bleibt es wie im Spiel
// `g.staff` (game/staffWorld.ts `aiRunsOwnStaff`), zählt für Entwicklung, Spielstärke
// und Gehälter – und dieser Autopilot pflegt es wie ein Manager:
//   • Stellen besetzen, die ein Verein dieser Größe in dieser Epoche hat (wie die KI,
//     game/staffAi.ts `aiWantsRole`), dazu Jugendtrainer und Scouts; Co-Trainer so
//     viele, wie das Training braucht (engine/coaching.ts `need`);
//   • Kandidaten auf dem Niveau des Vereins (`aiStaffTarget`) zu ihrer Forderung;
//   • im Frühjahr gute Leute verlängern, schwache und Ältere auslaufen lassen;
//   • im Sommer klar schwache Leute ersetzen, Lücken jeden Monat schließen.
// Mit `simCareer` laufen außerdem Cheftrainer-Historie und Vorstand wie im Spiel.
// =============================================================================
import { STAFF_BY_ID, staffAvailable } from '../src/data/staff';
import { yearOf } from '../src/engine/economy';
import { roleFit, roleSlots } from '../src/engine/staffSkills';
import type { StaffMember } from '../src/engine/staffPeople';
import { ownCoaching } from '../src/game/coachingGame';
import { AI_STAFF_ROLES, aiStaffTarget, aiWantsRole } from '../src/game/staffAi';
import { ensureStaff } from '../src/game/staffGame';
import { staffMarket } from '../src/game/staffWorld';
import { canExtend, demandOf, dismiss, extendContract, offerContract, willMove } from '../src/game/trainerTeam';
import type { Game } from '../src/game/state';
import { managerBuildDaily, managerBuildReport } from './simManagerBuild';

type G = Game & { simAutoManage?: boolean; simOwnStaff?: boolean; simCareer?: boolean; simManualBuild?: boolean };

/** Stellen, die ein Mensch zusätzlich zur KI-Liste besetzt (Jugend, Scouting, Vermarktung). */
const EXTRA_ROLES = ['cheftrainer', 'jugendtrainer', 'scout_1975', 'chefscout', 'intl_scout', 'nachwuchskoord', 'pressesprecher', 'marketingmanager'];
const ROLES = [...new Set([...EXTRA_ROLES, ...AI_STAFF_ROLES])];
/** Ohne diese Stellen arbeitet kein Profiverein (unabhängig vom Zufall in `aiWantsRole`). */
const ALWAYS = new Set(['cheftrainer', 'cotrainer', 'mannschaftsarzt', 'masseur', 'jugendtrainer', 'zeugwart', 'torwarttrainer']);

export const managerStats = { hires: 0, extended: 0, letGo: 0, replaced: 0 };

export function managerInit(g: Game): void {
  const x = g as G;
  x.simAutoManage = true;
  x.simOwnStaff = true;
  x.simCareer = true;
  x.simManualBuild = true; // Akademie, Camps, Stadion und Gelände baut der Manager selbst (tests/simManagerBuild.ts)
  ensureStaff(g);
}

function wanted(g: Game, role: string, year: number): boolean {
  const r = STAFF_BY_ID[role];
  if (!r || !staffAvailable(r, year)) return false;
  if (ALWAYS.has(role)) return true;
  return aiWantsRole(g.clubs[g.managedClubId], role, year);
}

function slotsFor(g: Game, role: string, year: number): number {
  const club = g.clubs[g.managedClubId];
  const rep = club?.reputation ?? 60;
  if (role === 'cotrainer') return Math.min(roleSlots(role, year), Math.max(1, ownCoaching(g).need));
  if (role === 'jugendtrainer') return rep >= 70 ? 2 : 1;
  if (role === 'scout_1975') return Math.min(roleSlots(role, year), rep >= 75 ? 2 : 1);
  return 1;
}

/** Anspruch an eine Stelle: Vereinsniveau, beim Cheftrainer etwas mehr. */
function targetFor(g: Game, role: string, year: number): number {
  const t = aiStaffTarget(g.clubs[g.managedClubId], year);
  return role === 'cheftrainer' ? Math.min(96.5, t + 2.5) : t;
}

const fitOf = (m: StaffMember, role = m.roleId) => roleFit(m.skills, role, m.quality);

/**
 * Kandidat wie ein Mensch nach Niveau und Preis (wer viel zu gut ist, ist zu teuer): zuerst Vereinslose;
 * findet sich niemand auf Vereinsniveau, wirbt der Manager jemanden bei einem anderen Verein ab
 * (Ablöse, game/trainerTeam.ts `offerContract`) – nur nicht dessen Cheftrainer.
 */
function pick(g: Game, role: string, target: number, minFit: number): StaffMember | null {
  const best = (free: boolean, min: number): StaffMember | null => {
    const rows = staffMarket(g, { role, onlyFree: free, onlyEmployed: !free })
      .filter((r) => r.fit >= min && r.m.age < 63 && (free || role !== 'cheftrainer') && willMove(g, r.m, role));
    let out: StaffMember | null = null, bs = -99;
    for (const r of rows) {
      const sc = r.fit - Math.max(0, r.fit - target - 5) * 0.9 - Math.max(0, r.m.age - 55) * 0.4;
      if (sc > bs) { bs = sc; out = r.m; }
    }
    return out;
  };
  return best(true, minFit) ?? best(false, minFit);
}

function hire(g: Game, role: string, m: StaffMember, replaceId?: string): boolean {
  const years = role === 'cheftrainer' ? 3 : 2 + (m.age < 50 ? 1 : 0);
  const r = offerContract(g, m.id, demandOf(g, m, role) * 1.05, years, { roleId: role, replaceId });
  if (r.ok) managerStats.hires++;
  return r.ok;
}

/** Offene Stellen besetzen; mit `upgrade` auch klar schwache Leute ersetzen (nur im Sommer). */
function fill(g: Game, upgrade: boolean): void {
  const year = yearOf(g.calendar.currentDate);
  const club = g.clubs[g.managedClubId];
  if (!club) return;
  const broke = club.finances.balance < 0;
  for (const role of ROLES) {
    if (!wanted(g, role, year)) continue;
    // Ohne Geld nur die Stellen, ohne die es nicht geht.
    if (broke && !ALWAYS.has(role)) continue;
    const target = targetFor(g, role, year);
    const holders = ensureStaff(g).filter((m) => m.roleId === role);
    for (let i = holders.length; i < slotsFor(g, role, year); i++) {
      // Unverzichtbare Stellen notfalls mit dem Besten, der zu haben ist.
      const m = pick(g, role, target, Math.max(45, target - 12.5)) ?? (ALWAYS.has(role) ? pick(g, role, target, 45) : null);
      if (!m || !hire(g, role, m)) break;
    }
    if (!upgrade || broke) continue;
    const weakest = holders.sort((a, b) => fitOf(a) - fitOf(b))[0];
    if (weakest && fitOf(weakest) < target - 7.5) {
      const m = pick(g, role, target, fitOf(weakest) + 7.5);
      if (m && hire(g, role, m, weakest.id)) managerStats.replaced++;
    }
  }
}

/** Frühjahr: Verträge mit Ablauf zum Saisonende prüfen – gute Leute verlängern, die anderen gehen lassen. */
function renew(g: Game): void {
  const today = g.calendar.currentDate, year = yearOf(today);
  const end = `${year}-06-30`;
  for (const m of [...ensureStaff(g)]) {
    if (!m.contractEnd || m.contractEnd > end || !canExtend(g, m).ok) continue;
    const target = targetFor(g, m.roleId, year);
    const keep = m.age < 64 && fitOf(m) >= target - 6;
    if (keep) { extendContract(g, m.id, m.age < 55 ? 3 : 2); managerStats.extended++; }
    else if (m.age >= 66) { dismiss(g, m.id); managerStats.letGo++; } // Ruhestand: Stelle gleich neu besetzen
  }
}

/** Täglich aus tests/sim.ts: Termine wie ein Mensch (Frühjahr verlängern, Sommer umbauen, Monatsanfang Lücken). */
export function managerDaily(g: Game): void {
  const md = g.calendar.currentDate.slice(5);
  if (md === '04-15') renew(g);
  if (md === '07-03') fill(g, true);
  else if (md.endsWith('-02')) fill(g, false);
  managerBuildDaily(g);
}

/** Bericht je Saison (eine Zeile). */
export function managerReport(g: Game): string {
  const staff = ensureStaff(g);
  const year = yearOf(g.calendar.currentDate);
  const head = staff.find((m) => m.roleId === 'cheftrainer');
  const team = ownCoaching(g);
  const r = `   MANAGER Stab ${staff.length} (Ziel ${aiStaffTarget(g.clubs[g.managedClubId], year).toFixed(1)}) | Chef ${head ? `${head.name} ${head.age} J. Eignung ${fitOf(head).toFixed(1)}` : '—'} | Co ${team.assistants.length}/${team.need} Niveau ${team.level.toFixed(0)} | neu ${managerStats.hires} verlängert ${managerStats.extended} ersetzt ${managerStats.replaced} Ruhestand ${managerStats.letGo}`;
  managerStats.hires = managerStats.extended = managerStats.letGo = managerStats.replaced = 0;
  return [r, managerBuildReport(g)].join(String.fromCharCode(10));
}
