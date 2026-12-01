// =============================================================================
// WIE SCHNELL ERKENNT MAN EIN ATTRIBUT? (Wunsch Pascal: „manche Werte schneller als andere –
// der Abschluss kann schon genau sein, die Ausdauer noch eine Spanne“)
// -----------------------------------------------------------------------------
// Drei Klassen nach Beobachtbarkeit:
//   sichtbar – sieht man in jedem Spiel/Video (Abschluss, Schnelligkeit, Kopfball, Technik,
//              Dribbling, Flanken, Standards …): früh genau, schmale Spanne.
//   mittel   – braucht mehrere Beobachtungen (Passspiel, Zweikampf, Körperkraft, Ballannahme,
//              Torwart-Technik, Aggressivität …).
//   verdeckt – zeigt sich erst über Monate/im Training (Ausdauer, Konzentration, Entscheidungen,
//              Nervenstärke, Stellungsspiel, Einsatz, Teamgeist, Führung …): lange eine Spanne.
// Je Klasse: Kenntnis, ab der der Wert genau ist (`thr`), und Breite bei kaum bekannten Spielern
// (`scale`). Dazu je Spieler und Attribut ein fester Zufall (`THR_JITTER`, `SCALE_JITTER`) – so
// erkennt man beim einen Stürmer den Abschluss früher, beim anderen das Tempo.
// Schwellen höchstens 0,97 (= höchste Kenntnis fremder Spieler): Weltstars sind ganz genau bekannt.
// Positionsvertrautheit: eigene Regel `FAMILIARITY` (Stammposition immer genau).
// =============================================================================
import type { PlayerAttributes } from '../types';

export type AttrClass = 'sichtbar' | 'mittel' | 'verdeckt';

export const ATTR_CLASS: Record<keyof PlayerAttributes, AttrClass> = {
  // Physisch
  fitness: 'verdeckt', stamina: 'verdeckt', speed: 'sichtbar', acceleration: 'sichtbar',
  strength: 'mittel', jumping: 'sichtbar', agility: 'mittel', balance: 'mittel',
  // Technisch
  technique: 'sichtbar', firstTouch: 'mittel', shooting: 'sichtbar', shotPower: 'sichtbar',
  longShots: 'sichtbar', passing: 'mittel', longPassing: 'mittel', crossing: 'sichtbar',
  dribbling: 'sichtbar', ballControl: 'mittel', heading: 'sichtbar',
  // Defensiv
  tackling: 'mittel', marking: 'verdeckt', positioning: 'verdeckt', interceptions: 'mittel',
  // Mental
  experience: 'mittel', vision: 'verdeckt', composure: 'verdeckt', concentration: 'verdeckt',
  decisions: 'verdeckt', leadership: 'verdeckt', workRate: 'verdeckt', aggression: 'mittel',
  teamwork: 'verdeckt', flair: 'mittel', offTheBall: 'verdeckt',
  // Torwart
  reflexes: 'sichtbar', handling: 'mittel', kicking: 'sichtbar', aerialReach: 'mittel',
  oneOnOnes: 'mittel', communication: 'verdeckt', rushingOut: 'mittel',
  // Standards
  penalties: 'sichtbar', freeKicks: 'sichtbar', corners: 'sichtbar',
};

/**
 * Gesamtstärke (Wunsch Pascal: „als Erstes vollständig erkannt, die genauen Einzelwerte im
 * Durchschnitt erst später“): genau ab Kenntnis `OV_EXACT` – vor jedem Einzelwert (früheste
 * Attribut-Schwelle = sichtbar − Jitter = 0,68). Breite bei Kenntnis 0,03 wie bisher 20.
 */
export const OV_EXACT = 0.62;

/** Regel je Klasse: genau ab Kenntnis `thr`, Breite `scale` bei Kenntnis 0,03. */
export const CLASS_RULE: Record<AttrClass, { thr: number; scale: number }> = {
  sichtbar: { thr: 0.75, scale: 18 },
  mittel: { thr: 0.85, scale: 24 },
  verdeckt: { thr: 0.95, scale: 30 },
};

/** Fester Zufall je Spieler und Attribut: Schwelle ± 0,07, Breite × 0,8 … 1,2. */
export const THR_JITTER = 0.07;
export const SCALE_JITTER = 0.2;
/** Höchste Schwelle (= höchste Kenntnis fremder Spieler, game/playerPool.ts `knowledge`). */
export const THR_MAX = 0.97;

/** Positionsvertrautheit fremder Spieler (0–100): Nebenpositionen genau ab ≈ 0,86, Breite 40. */
export const FAMILIARITY = { thr: 0.86, scale: 40 } as const;

/** Klassen in Worten (i-Hilfe, Tooltip). */
export const CLASS_DE: Record<AttrClass, string> = {
  sichtbar: 'schnell zu erkennen', mittel: 'braucht mehrere Beobachtungen', verdeckt: 'zeigt sich erst über Monate',
};
