// =============================================================================
// DATEN JE MENSCHLICHEM MANAGER (Projektregel 12/2026, Vorbereitung Mehrspieler):
// Neue Systeme legen alles, was dem Menschen gehört (Sammlungen, Vermächtnis …),
// gebündelt unter `game.humans[<id>]` ab statt lose im Spielstand. Heute gibt es
// genau einen Menschen (`HUMAN_ID`). Optionales Feld, alte Spielstände brauchen nichts.
// =============================================================================
import type { Game, PersonFields } from './state';
import type { AlbumState } from './legacy/album';

/** Kennung des (heute einzigen) menschlichen Managers. */
export const HUMAN_ID = 'h1';

/** Bündel eines Menschen: persönliche Spielstand-Felder (`PersonFields`, Zugriff `personOf(g)`) und Sammlungen. */
export interface HumanBundle extends Partial<PersonFields> {
  /**
   * Verein dieses Menschen (Mehrspieler, docs/systems/multiplayer.md). Heute nur für weitere Menschen gesetzt;
   * der Verein des Menschen am Zug steht weiter in `g.managedClubId`. Fehlt = Verein ist `g.managedClubId`.
   */
  clubId?: string;
  /** Sammelalbum (game/legacy/album.ts). */
  album?: AlbumState;
  /** Vermächtnis: Amtszeiten der Generationen (game/legacy/generations.ts). */
  legacy?: import('./legacy/generations').LegacyState;
  /**
   * Grundidee der Taktik (components/tactics/tacticBase.ts): beim „Neue Taktik erstellen“ oder Laden gesetzt.
   * Im Alltag weichen die Anweisungen höchstens eine Stufe davon ab. Fehlt sie, ist alles frei (alte Stände).
   */
  tacticBase?: TacticBase;
  /** Häufigkeit der Pressekonferenzen/Interviews (game/pressConf/freq.ts). Fehlt = „occasional“ (alte Stände). */
  pressFreq?: 'off' | 'occasional' | 'frequent';
  /** Sommertourneen und Weihnachtsfeiern (game/clubTrips.ts), höchstens 60 Einträge. */
  trips?: import('./clubTrips').TripLog[];
  /** Manager-Fähigkeiten: Stufen 1–10, Punktekonto, XP, Meilensteine (game/managerSkills/state.ts). */
  skills?: import('./managerSkills/state').MgrSkillState;
  /** Aufgaben, die der Stab übernimmt (game/delegation.ts). Fehlt = alles selbst (alte Stände). */
  delegate?: Partial<Record<import('./delegation').DelegTask, import('./delegation').DelegMode>>;
  /**
   * Startphase Sponsoring (game/sponsorStart.ts): Bis `until` darf der Mensch alle vom Vorgänger übernommenen
   * Sponsorverträge des Vereins `clubId` neu verhandeln oder ohne Ablöse auflösen. Fehlt = keine Startphase.
   */
  sponsorStart?: { clubId: string; until: string };
  /**
   * Voll bekannte Spieler (game/potentialKnowledge.ts): Spieler-ID → Verein, bei dem der Mensch ihn voll kennt.
   * Kader beim Spielstart (als kenne man den Verein schon länger) und jeder Neuzugang (vorher gescoutet).
   * Gilt nur, solange der Spieler bei diesem Verein ist. Fehlt = noch nicht nachgetragen (alte Stände).
   */
  known?: Record<string, string>;
  /**
   * Gegnerbericht vor dem nächsten Spiel (game/oppReport.ts): zuletzt gezeigter Bericht (Spiel-ID) und ob er
   * gelesen wurde (nur dann Bonus im Spiel). Fehlt = noch keiner gezeigt.
   */
  oppReport?: { matchId: string; read: boolean };
  /** Begleitete erste Saison: Co-Trainer-Hinweise (game/coachGuide.ts). Fehlt = keine Hinweise (alte Stände). */
  guide?: import('./coachGuide').CoachGuideState;
}

/** Grundidee der Taktik eines Menschen (nur für den Verein `clubId`). */
export interface TacticBase {
  clubId: string;
  name: string;
  /** Spielidee (Vorlage aus components/tactics/instructions.ts `PRESETS`), leer = eigene Idee. */
  ideaId?: string;
  /** Anweisungen der Mannschaft (wie `InstrPatch`). */
  patch: Partial<import('../types').Tactics>;
  formation: string;
  date: string;
}

type G = Game & { humans?: Record<string, HumanBundle> };

/** Alte flache Spielstände und neue Spiele: Felder der Person und des Vereins in die Bündel (game/person.ts, game/clubMgmt.ts). */

/** Daten eines Menschen (legt das Bündel bei Bedarf an). */
export function humanData(g: Game, id: string = HUMAN_ID): HumanBundle {
  const all = ((g as G).humans ??= {});
  return (all[id] ??= {});
}

/** Nur lesen, ohne anzulegen (Anzeigen). */
export function humanDataPeek(g: Game, id: string = HUMAN_ID): HumanBundle | undefined {
  return (g as G).humans?.[id];
}

// -----------------------------------------------------------------------------
// WER IST MENSCH? (Mehrspieler Schritt 1, docs/systems/multiplayer.md)
// Spiel-Logik, die KI-Vereine von menschlich geführten trennt, fragt immer hier –
// nie über `=== g.managedClubId`. Mit einem Menschen ist das genau dasselbe.
// -----------------------------------------------------------------------------

/** Alle menschlichen Manager (heute genau einer). */
export function humanIds(g: Game): string[] {
  const all = (g as G).humans;
  const ids = all ? Object.keys(all) : [];
  return ids.includes(HUMAN_ID) ? ids : [HUMAN_ID, ...ids];
}

/** Manager, der gerade am Zug ist (heute immer der einzige). */
export function activeHumanId(_g: Game): string {
  return HUMAN_ID;
}

/** Vereine, die ein Mensch führt: der Verein am Zug zuerst. */
export function humanClubIds(g: Game): string[] {
  const out: string[] = g.managedClubId ? [g.managedClubId] : [];
  const all = (g as G).humans;
  if (all) for (const k in all) { const c = all[k].clubId; if (c && !out.includes(c)) out.push(c); }
  return out;
}

/** Führt ein Mensch diesen Verein? (Statt `id === g.managedClubId` in der Spiel-Logik.) */
export function isHumanClub(g: Game, clubId: string | null | undefined): boolean {
  if (clubId === g.managedClubId) return true;
  const all = (g as G).humans;
  if (!all || !clubId) return false;
  for (const k in all) if (all[k].clubId === clubId) return true;
  return false;
}
