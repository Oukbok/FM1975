// =============================================================================
// MITARBEITERWERTE 1–99: Umstellung alter Spielstände (Wunsch Pascal 12/2026)
// -----------------------------------------------------------------------------
// Bis 12/2026 standen Fähigkeiten, Potenzial und Eignung der Mitarbeiter auf
// einer inneren Skala 1–20 und wurden nur für die Anzeige auf 1–99 umgerechnet.
// Seitdem sind die gespeicherten Werte selbst 1–99 (engine/staffSkills.ts).
// Einmalig beim Laden (Markierung `game.staffScale = 99`, neue Spiele setzen sie
// beim Anlegen) wird alles Gespeicherte auf genau die Zahl gesetzt, die das Spiel
// vorher angezeigt hat – für dich ändert sich also kein sichtbarer Wert:
//   · eigener Stab (`game.staff`) und Arbeitsmarkt (`game.staffWorld.people`):
//     `quality`, `skills`, `pot`
//   · Cheftrainer, die schon Person waren (`ClubCoach.sm`): bei Vereinen,
//     Auslands-/Sim-Vereinen und im Trainerpool
// =============================================================================
import type { StaffMember } from '../engine/staffPeople';
import type { Game } from './state';
import { clubMgmt } from './clubMgmt';

export const STAFF_SCALE = 99;

/** Alte Skala 1–20 → 1–99, genau wie die frühere Anzeige (unten gespreizt: 1 ≙ 26, 8 ≙ 69, 14 ≙ 84, 20 ≙ 99). */
export function oldStaffValueTo99(v: number): number {
  const x = Math.max(0, Math.min(20, v));
  const l = x < 8 ? 20 + x * 6.125 : 69 + (x - 8) * 2.5;
  return Math.round(Math.max(1, Math.min(99, l)) * 10) / 10;
}

type Vals = Partial<Record<string, number>> | undefined;
function convVals(o: Vals): void {
  if (!o) return;
  for (const k of Object.keys(o)) if (typeof o[k] === 'number') o[k] = oldStaffValueTo99(o[k]!);
}
function convPerson(m: Partial<StaffMember> | undefined): void {
  if (!m) return;
  if (typeof m.quality === 'number') m.quality = oldStaffValueTo99(m.quality);
  convVals(m.skills as Vals);
  convVals(m.pot as Vals);
}
type WithCoach = { coach?: { sm?: { skills?: Vals; pot?: Vals } } };
function convCoachOf(c: WithCoach | undefined): void {
  const sm = c?.coach?.sm;
  if (!sm) return;
  convVals(sm.skills);
  convVals(sm.pot);
}

/** Idempotent: nur Spielstände ohne Markierung werden umgestellt. */
export function migrateStaffScale(g: Game): void {
  if (g.staffScale === STAFF_SCALE) return;
  for (const m of clubMgmt(g).staff ?? []) convPerson(m);
  for (const m of g.staffWorld?.people ?? []) convPerson(m);
  for (const c of g.coachPool ?? []) { convVals(c.sm?.skills); convVals(c.sm?.pot); }
  const x = g as Game & { euroClubs?: Record<string, WithCoach>; simClubs?: Record<string, WithCoach> };
  for (const list of [g.clubs as Record<string, WithCoach>, x.euroClubs, x.simClubs]) {
    for (const c of Object.values(list ?? {})) convCoachOf(c);
  }
  g.staffScale = STAFF_SCALE;
}
