// =============================================================================
// AUFGABEN AN MITARBEITER ÜBERTRAGEN (Wunsch Pascal 12/2026, Vorbild andere Manager)
// -----------------------------------------------------------------------------
// Du bist Trainer und Sportlicher Leiter in einer Person. Lästige Routine kannst du
// je Aufgabe an deinen Stab abgeben (Trainerteam › Aufgaben):
//   • Freundschaftsspiele – Co-Trainer plant Testspiele vor dem Saisonstart und in
//     der Winterpause (Kalender › Planen, gleiche Angebote wie für dich).
//   • Vertragsverlängerungen – Sportdirektor (früher Sportlicher Leiter, 1975 der
//     Schatzmeister) verlängert im Januar, März und April auslaufende Verträge der
//     Spieler, die er halten würde – am Verhandlungstisch, ohne Zusagen.
//   • Folgeverträge der A-Jugend – Jugendleiter bietet den Besten des letzten
//     A-Jugend-Jahrgangs einen Profivertrag an und beantwortet Angebote anderer Vereine.
//   • Unwichtige Pressetermine – Co-Trainer geht zu kleinen Pressekonferenzen.
// Wie gut es läuft, hängt von der Person ab (Fähigkeiten je Aufgabe, `taskLevel`).
// Einstellung je Manager gebündelt (`game.humans[id].delegate`, game/humanData.ts).
// Ohne passende Person im Stab bleibt die Aufgabe bei dir.
// =============================================================================
import { type CoachSkill, roleName } from '../engine/staffSkills';
import type { StaffMember } from '../engine/staffPeople';
import { HUMAN_ID, humanData, humanDataPeek } from './humanData';
import type { Game } from './state';
import { clubMgmt } from './clubMgmt';
import { personOf } from './person';

export type DelegTask = 'friendlies' | 'contracts' | 'youth' | 'press';
export type DelegMode = 'self' | 'staff';

export interface DelegTaskDef {
  id: DelegTask;
  label: string;
  /** Was die Person macht (Anzeige). */
  text: string;
  /** Wann sie es macht (Anzeige). */
  when: string;
  /** Stellen, die die Aufgabe übernehmen können – die erste besetzte gewinnt. */
  roles: string[];
  /** Fähigkeiten, die zählen (Mittelwert). */
  skills: CoachSkill[];
}

export const DELEG_TASKS: DelegTaskDef[] = [
  {
    id: 'friendlies', label: 'Freundschaftsspiele', roles: ['cotrainer'], skills: ['organisation', 'taktik'],
    text: 'Plant Testspiele vor dem Saisonstart und in der Winterpause: erst leichtere Gegner, zum Schluss ein starker.',
    when: 'montags, in den fünf Wochen vor dem ersten Spiel nach einer Pause',
  },
  {
    id: 'contracts', label: 'Vertragsverlängerungen', roles: ['sportdirektor', 'sportl_leiter', 'vertragsmanager', 'schatzmeister'], skills: ['wirtschaft', 'scouting'],
    text: 'Verlängert auslaufende Verträge der Spieler, die er halten würde – ohne Zusagen, im Rahmen des Budgets. Die übrigen lässt er dir.',
    when: '2. Januar, 1. März und 1. April',
  },
  {
    id: 'youth', label: 'Folgeverträge der A-Jugend', roles: ['nachwuchskoord', 'jugendtrainer'], skills: ['jugend', 'scouting'],
    text: 'Bietet den Besten des letzten A-Jugend-Jahrgangs einen Profivertrag an und antwortet auf Angebote anderer Vereine.',
    when: '1. Oktober, 1. Februar, 15. April und bei jedem Angebot',
  },
  {
    id: 'press', label: 'Unwichtige Pressetermine', roles: ['cotrainer'], skills: ['medien'],
    text: 'Geht für dich zu kleinen Pressekonferenzen. Saisonstart, Derby, Spitzenspiel und Endspiel bleiben bei dir.',
    when: 'bei jeder kleinen Pressekonferenz',
  },
];
export const DELEG_BY_ID = Object.fromEntries(DELEG_TASKS.map((t) => [t.id, t])) as Record<DelegTask, DelegTaskDef>;

const isSim = (g: Game) => !!(g as { simAutoManage?: boolean }).simAutoManage;

/** Eingestellter Modus (fehlt = selbst, alte Stände). */
export function delegMode(g: Game, task: DelegTask, id: string = HUMAN_ID): DelegMode {
  return humanDataPeek(g, id)?.delegate?.[task] ?? 'self';
}

export function setDelegMode(g: Game, task: DelegTask, mode: DelegMode, id: string = HUMAN_ID): void {
  const h = humanData(g, id);
  const d = { ...(h.delegate ?? {}) };
  if (mode === 'self') delete d[task]; else d[task] = mode;
  if (Object.keys(d).length) h.delegate = d; else delete h.delegate;
}

/** Wer im eigenen Stab die Aufgabe übernehmen könnte (beste Person der ersten besetzten Stelle). */
export function responsibleFor(g: Game, task: DelegTask): StaffMember | null {
  const def = DELEG_BY_ID[task];
  const staff = clubMgmt(g).staff ?? [];
  for (const role of def.roles) {
    const ms = staff.filter((m) => m.roleId === role);
    if (ms.length) return ms.sort((a, b) => taskLevel(b, task) - taskLevel(a, task))[0];
  }
  return null;
}

/** Eignung einer Person für die Aufgabe (Stärke 1–99 wie überall beim Stab). */
export function taskLevel(m: StaffMember, task: DelegTask): number {
  const sk = DELEG_BY_ID[task].skills.map((s) => m.skills?.[s] ?? m.quality);
  return Math.round(sk.reduce((a, b) => a + b, 0) / sk.length);
}

/** Güte 0…1 (Stärke 50 → 0, 90 → 1) für die Rechnung. */
export const taskSkill = (m: StaffMember, task: DelegTask): number => Math.max(0, Math.min(1, (taskLevel(m, task) - 50) / 40));

/** Anrede in Nachrichten: „Co-Trainer Max Muster“. */
export const whoLabel = (m: StaffMember): string => `${roleName(m.roleId)} ${m.name}`;

/** Übernimmt jemand die Aufgabe gerade? Liefert die Person oder null (selbst, niemand da, Simulation). */
export function delegatedTo(g: Game, task: DelegTask): StaffMember | null {
  if (isSim(g) || personOf(g).nationalOnly || !g.clubs[g.managedClubId]) return null;
  if (delegMode(g, task) !== 'staff') return null;
  return responsibleFor(g, task);
}
