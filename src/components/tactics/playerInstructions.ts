// =============================================================================
// Taktik-Seite: Modell der Einzelanweisungen je Spieler (Wunsch Pascal: „jedem
// Spieler detailliertere Anweisungen geben“) – gebaut wie instructions.ts: je
// Anweisung Schlüssel, Beschriftung, Wahlmöglichkeiten mit Kurztext (was es bringt
// und kostet), get/set auf der Taktik für einen Formations-Slot, Sperrgrund.
// Regeln (zulässig je Position, Vorgaben der Rollen, Epochen) in engine/playerInstr.ts,
// Wirkung in engine/match/instr.ts. Dazu der Gegenspieler im Fokus: wer bewacht ihn?
// =============================================================================
import type { Club, Player, PlayerInstr, PlayerInstrKey, Position, Tactics } from '../../types';
import { getFormation } from '../../data/formations';
import { withLayout } from '../../data/pitchGrid';
import { focusMarker, instrKeysFor, instrLock, instrValue, ROLE_INSTR, validOppFocus } from '../../engine/playerInstr';
import { roleFor } from '../../engine/tacticRoles';

export type PiSection = 'ball' | 'gegen';
export const PI_SECTION_LABEL: Record<PiSection, string> = { ball: 'Mit Ball', gegen: 'Gegen den Ball' };
export interface PiOpt { v: -1 | 0 | 1; label: string; text: string }
export interface PiDef {
  key: PlayerInstrKey;
  label: string;
  section: PiSection;
  /** Worum es geht (ein Satz). */
  about: string;
  opts: PiOpt[];
  /** Abweichende Beschriftung/Wahl für den Torwart. */
  gk?: { label?: string; about?: string; opts: PiOpt[] };
}

export const PLAYER_INSTRUCTIONS: PiDef[] = [
  {
    key: 'pa', label: 'Passspiel', section: 'ball', about: 'Wie viel Risiko er im Passspiel geht.',
    opts: [
      { v: -1, label: 'Sicher', text: 'Spielt den einfachen Ball: kaum Fehlpässe, aber selten der Pass, der die Abwehr öffnet.' },
      { v: 0, label: 'Gemischt', text: 'Entscheidet nach Lage.' },
      { v: 1, label: 'Riskant', text: 'Sucht den tödlichen Pass und den Steilpass: mehr Großchancen. Lohnt nur mit gutem Passspiel und Übersicht – sonst viele Ballverluste.' },
    ],
    gk: {
      about: 'Wie der Torwart das Spiel eröffnet.',
      opts: [
        { v: -1, label: 'Sicher', text: 'Wirft oder spielt flach zum nächsten Verteidiger: kaum Ballverluste, aber kein schneller Angriff.' },
        { v: 0, label: 'Gemischt', text: 'Entscheidet nach Lage.' },
        { v: 1, label: 'Riskant', text: 'Schlägt den Ball oft weit nach vorn. Lohnt mit gutem Abschlag und einem Stürmer, der hohe Bälle festmacht.' },
      ],
    },
  },
  {
    key: 'dr', label: 'Dribbling', section: 'ball', about: 'Wie oft er das Duell Mann gegen Mann sucht.',
    opts: [
      { v: -1, label: 'Selten', text: 'Gibt den Ball lieber ab: weniger Ballverluste, aber er reißt keine Lücken.' },
      { v: 0, label: 'Normal', text: 'Dribbelt, wenn es sich anbietet.' },
      { v: 1, label: 'Oft', text: 'Geht ins Dribbling, so oft es geht. Braucht Dribbling und Antritt – sonst bleibt er hängen. Kostet etwas Energie.' },
    ],
  },
  {
    key: 'sh', label: 'Schüsse', section: 'ball', about: 'Ob er aus guter Lage selbst abschließt oder ablegt.',
    opts: [
      { v: -1, label: 'Selten', text: 'Legt öfter auf den besser postierten Mitspieler ab: weniger eigene Abschlüsse, dafür bessere Chancen – wenn die Ablage ankommt.' },
      { v: 0, label: 'Normal', text: 'Schießt, wenn die Lage gut ist.' },
      { v: 1, label: 'Oft', text: 'Schließt fast immer selbst ab: mehr eigene Schüsse, auch aus schlechterer Lage. Lohnt nur für einen sicheren Schützen.' },
    ],
  },
  {
    key: 'ls', label: 'Fernschüsse', section: 'ball', about: 'Wie oft er aus der Distanz abzieht.',
    opts: [
      { v: -1, label: 'Selten', text: 'Spielt weiter, statt aus der Distanz zu schießen: der Angriff geht bis in den Strafraum – oder geht dort verloren.' },
      { v: 0, label: 'Normal', text: 'Zieht ab, wenn sich die Lücke auftut.' },
      { v: 1, label: 'Oft', text: 'Zieht oft aus der Distanz ab. Lohnt mit guter Schusstechnik und Schusskraft – sonst sind es verschenkte Angriffe.' },
    ],
  },
  {
    key: 'ru', label: 'Läufe in die Tiefe', section: 'ball', about: 'Wie oft er hinter die Abwehr startet.',
    opts: [
      { v: -1, label: 'Selten', text: 'Kommt dem Ball entgegen und spielt mit: mehr Anspielstationen, weniger Abseits, aber keine Gefahr im Rücken der Abwehr.' },
      { v: 0, label: 'Normal', text: 'Startet, wenn sich der Raum öffnet.' },
      { v: 1, label: 'Oft', text: 'Startet ständig in die Tiefe: mehr Steilpässe und Konter auf ihn. Braucht Tempo, steht öfter im Abseits und kostet Energie.' },
    ],
  },
  {
    key: 'po', label: 'Position', section: 'ball', about: 'Wie streng er seinen Platz in der Ordnung hält.',
    opts: [
      { v: -1, label: 'Halten', text: 'Bleibt auf seinem Platz: sichert ab und spart Kraft, taucht vorn aber seltener auf.' },
      { v: 0, label: 'Normal', text: 'Hält die Ordnung, ohne daran zu kleben.' },
      { v: 1, label: 'Frei', text: 'Darf sich frei bewegen: öfter im Angriff dabei und mehr Einfälle. Hinterlässt eine Lücke in der Ordnung – der Gegner kontert leichter.' },
    ],
    gk: {
      about: 'Wie weit der Torwart vor seinem Tor spielt.',
      opts: [
        { v: -1, label: 'Auf der Linie', text: 'Bleibt im Tor: sicherer bei Distanzschüssen, läuft aber kaum Steilpässe ab.' },
        { v: 0, label: 'Normal', text: 'Rückt heraus, wenn es nötig ist.' },
        { v: 1, label: 'Mitspielen', text: 'Steht hoch, läuft Steilpässe ab und hilft im Aufbau. Bei Distanzschüssen steht er öfter zu weit vor dem Tor.' },
      ],
    },
  },
  {
    key: 'pr', label: 'Anlaufen', section: 'gegen', about: 'Wie viel er gegen den Ball arbeitet.',
    opts: [
      { v: -1, label: 'Weniger', text: 'Spart Kräfte für den Angriff: bleibt länger frisch, erobert aber kaum Bälle.' },
      { v: 0, label: 'Normal', text: 'Arbeitet im üblichen Maß mit.' },
      { v: 1, label: 'Mehr', text: 'Läuft den Gegner ständig an: mehr Ballgewinne. Kostet viel Energie und öffnet hinter ihm Raum.' },
    ],
  },
  {
    key: 'tk', label: 'Zweikampf', section: 'gegen', about: 'Wie hart er in die Zweikämpfe geht.',
    opts: [
      { v: -1, label: 'Fair', text: 'Hält sich zurück: kaum Fouls und Karten, verliert aber mehr Zweikämpfe.' },
      { v: 0, label: 'Normal', text: 'Normale Härte.' },
      { v: 1, label: 'Hart', text: 'Geht kompromisslos hinein: mehr Ballgewinne – und mehr Fouls, Karten und Freistöße für den Gegner.' },
    ],
  },
  {
    key: 'mk', label: 'Deckung', section: 'gegen', about: 'Ob er im Raum verteidigt oder einen Gegenspieler übernimmt.',
    opts: [
      { v: 0, label: 'Raum', text: 'Verteidigt im Verbund der Mannschaft.' },
      { v: 1, label: 'Mann', text: 'Deckt seinen direkten Gegenspieler: der kommt seltener an den Ball und verliert mehr Duelle. Kostet Energie und lässt an anderer Stelle etwas Raum.' },
    ],
  },
];
export const PI_BY_KEY: Record<PlayerInstrKey, PiDef> = Object.fromEntries(PLAYER_INSTRUCTIONS.map((d) => [d.key, d])) as Record<PlayerInstrKey, PiDef>;

/** Wahlmöglichkeiten einer Anweisung für eine Position (Torwart: eigene Texte). */
export const piOpts = (d: PiDef, pos: Position): PiOpt[] => (pos === 'TW' && d.gk ? d.gk.opts : d.opts);
export const piAbout = (d: PiDef, pos: Position): string => (pos === 'TW' && d.gk?.about ? d.gk.about : d.about);
/** Zulässige Anweisungen einer Position, in Anzeige-Reihenfolge. */
export const playerInstrFor = (pos: Position): PiDef[] => { const ok = instrKeysFor(pos); return PLAYER_INSTRUCTIONS.filter((d) => ok.includes(d.key)); };

/** Index der gewählten Wahl für einen Slot (wie die Engine rechnet: Wahl des Nutzers, sonst Vorgabe der Rolle, sonst Normal). */
export function piGet(t: Tactics, slotId: string, pos: Position, year: number, key: PlayerInstrKey): number {
  const v = instrValue(t, slotId, pos, year, key);
  return Math.max(0, piOpts(PI_BY_KEY[key], pos).findIndex((o) => o.v === v));
}
/** Vorgabe der Rolle auf diesem Slot (0 = keine) – die Oberfläche kann sie markieren. */
export function piRoleDefault(t: Tactics, slotId: string, pos: Position, year: number, key: PlayerInstrKey): number {
  return ROLE_INSTR[roleFor(t.roles?.[slotId], pos, year).id]?.[key] ?? 0;
}
/** Wahl i für einen Slot setzen; liefert das Stück Taktik (`playerInstr`), kompakt gespeichert (nur Abweichungen von der Vorgabe). */
export function piSet(t: Tactics, slotId: string, pos: Position, year: number, key: PlayerInstrKey, i: number): Partial<Tactics> {
  const v = piOpts(PI_BY_KEY[key], pos)[i]?.v ?? 0;
  const all = { ...(t.playerInstr ?? {}) };
  const cur: PlayerInstr = { ...(all[slotId] ?? {}) };
  if (v === piRoleDefault(t, slotId, pos, year, key)) delete cur[key]; else cur[key] = v;
  if (Object.keys(cur).length) all[slotId] = cur; else delete all[slotId];
  return { playerInstr: all };
}
/** Alle Einzelanweisungen eines Slots auf die Vorgabe der Rolle zurücksetzen. */
export function piReset(t: Tactics, slotId: string): Partial<Tactics> {
  const all = { ...(t.playerInstr ?? {}) };
  delete all[slotId];
  return { playerInstr: all };
}
/** Sperrgründe je Wahl (null = wählbar). */
export const piLocks = (d: PiDef, pos: Position, year: number): (string | null)[] => piOpts(d, pos).map((o) => instrLock(d.key, o.v, pos, year));

export interface PiRow { def: PiDef; about: string; opts: PiOpt[]; i: number; locks: (string | null)[]; roleDefault: number; own: boolean }
/** Zustand aller zulässigen Einzelanweisungen eines Slots für die Anzeige (`own` = vom Nutzer gesetzt). */
export function playerInstrState(t: Tactics, slotId: string, pos: Position, year: number): PiRow[] {
  return playerInstrFor(pos).map((def) => ({
    def, about: piAbout(def, pos), opts: piOpts(def, pos), i: piGet(t, slotId, pos, year, def.key), locks: piLocks(def, pos, year),
    roleDefault: piRoleDefault(t, slotId, pos, year, def.key), own: t.playerInstr?.[slotId]?.[def.key] != null,
  }));
}
/** Kurzform der gesetzten Abweichungen eines Slots, z. B. „Passspiel: Riskant · Zweikampf: Hart“ (leer = alles Normal). */
export function playerInstrSummary(t: Tactics, slotId: string, pos: Position, year: number): string {
  return playerInstrState(t, slotId, pos, year).filter((r) => r.opts[r.i].v !== 0).map((r) => `${r.def.label}: ${r.opts[r.i].label}`).join(' · ');
}

// --- Gegenspieler im Fokus: Zuordnung für die Zeichnung -----------------------------------
export interface FocusLink { targetId: string; targetPos: Position; markerId: string; markerSlot: string; mode: NonNullable<Tactics['oppFocus']>['mode'] }
/**
 * Wer bewacht den Gegenspieler im Fokus? Eigene Aufstellung aus `t` (Slot → Spieler), Gegner aus seiner Aufstellung
 * (Position des Spielers dort, sonst seine Stammposition). `null`: kein Fokus, Spieler nicht beim Gegner oder niemand passt.
 */
export function focusLink(t: Tactics, opp: Club | undefined, players: Record<string, Player>): FocusLink | null {
  const f = t.oppFocus;
  if (!validOppFocus(f, opp?.playerIds, players)) return null;
  const target = players[f.playerId];
  const targetPos = opp?.tactics?.assignedPositions?.[f.playerId] ?? target.naturalPosition;
  const slots = withLayout(getFormation(t.formation), t.slotLayout).slots;
  const own = slots.map((s) => ({ id: s.id, pos: s.position, p: players[t.lineupMap?.[s.id] ?? ''] })).filter((c) => !!c.p && c.pos !== 'TW');
  const mk = focusMarker(targetPos, own);
  return mk ? { targetId: f.playerId, targetPos, markerId: mk.p.id, markerSlot: mk.id, mode: f.mode } : null;
}
