// =============================================================================
// Verdeckte Spielerwerte als EINSCHÄTZUNG (nie als exakte Zahl)
// =============================================================================
// Verletzungsanfälligkeit (körperlich) und Entwicklungstempo stehen in
// `Player.development` und bleiben verdeckt. (Charakter und Einstellung – Konstanz,
// Nervenstärke, Professionalität, Ehrgeiz, Anpassungsfähigkeit – sind sichtbar:
// game/characterView.ts.) Die Oberfläche zeigt nur ein
// grobes Urteil, dessen Treffsicherheit von der Kenntnis abhängt:
//  - eigener Spieler: Trainerteam/Scouts, wächst mit jeder vollen Saison im Verein und ist –
//    wie das Potenzial (game/potentialKnowledge.ts) – nach drei vollen Saisons genau bekannt;
//  - fremder Spieler: Scouts (`scoutKnowledge`), etwas mehr bei langer Karriere.
// Jeder Spieler hat je Wert einen festen Schätzfehler (aus der ID), der mit
// wachsender Kenntnis schrumpft – das Urteil kann also danebenliegen.
// =============================================================================
import type { Player } from '../types';
import type { Game } from './state';
import { hash01 } from '../engine/transferMarket';
import { ownKnowQuality, seasonsAtClub } from './potentialKnowledge';
import { KNOWN_AFTER_SEASONS } from '../engine/scouting';
import { knowledgeOf } from './knowledge';

import { HIDDEN_LABEL, HIDDEN_WORDS, type HiddenTrait } from '../data/hiddenTraitWords';
import { tempoOf } from '../engine/talent';

export type { HiddenTrait };
export { HIDDEN_LABEL };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Wahrer Wert 0–100 (hoch = „mehr davon“; bei Verletzung = anfälliger). */
function trueValue(p: Player, t: HiddenTrait): number {
  const d = p.development;
  if (t === 'verletzung') return d.injuryProneness ?? 30;
  return tempoOf(p);
}

/**
 * Wie gut kennt dein Verein diesen Spieler (0–1)?
 * Eigene Spieler: Grundwert 0,25 + 0,4 × Genauigkeit des Stabs (Scouts/Trainerteam wie beim Potenzial),
 * je volle Saison im Verein (Harmonie-Vorgeschichte, Jugend zählt mit) ein Drittel der Lücke bis 0,95,
 * nach drei vollen Saisons 1 = genau (kein Schätzfehler).
 * Fremde: Kenntnis (game/knowledge.ts) × 0,45 (+ bis 0,15 für lange Karrieren), höchstens 0,7.
 * Ohne Spielstand (z. B. Vorschau): 0,3.
 */
/** Anteil der allgemeinen Kenntnis, der für verdeckte Werte fremder Spieler zählt. */
const HIDDEN_SHARE = 0.45;

export function hiddenKnowledge(g: Game | undefined, p: Player): number {
  if (!g) return 0.3;
  if (p.clubId === g.managedClubId) {
    const seasons = seasonsAtClub(g, p);
    if (seasons >= KNOWN_AFTER_SEASONS) return 1;
    const base = clamp(0.25 + 0.4 * ownKnowQuality(g, p), 0.25, 0.65);
    return clamp(base + ((0.95 - base) * seasons) / KNOWN_AFTER_SEASONS, 0, 0.95);
  }
  const career = Math.min(0.15, (p.careerStats?.appearances ?? 0) / 1500);
  // Verdeckte Werte sieht man nur im Training: von der allgemeinen Kenntnis zählt knapp die
  // Hälfte (Ligaspieler ≈ 0,27 wie früher, Scouting-Bericht ≈ 0,38).
  return clamp(knowledgeOf(g, p) * HIDDEN_SHARE + career, 0, 0.7);
}

export interface HiddenEstimate {
  /** Urteil, z. B. „wirkt nervenstark“; `null` = noch kein Urteil. */
  word: string | null;
  /** Stufe des Urteils (0 = unterste, siehe data/hiddenTraitWords.ts); −1 = kein Urteil. */
  level: number;
  /** Wer urteilt. */
  source: 'Trainerteam' | 'Scouts';
  /** Sicherheit in Worten. */
  certainty: 'erster Eindruck' | 'Einschätzung' | 'gesichert';
}

/** Grobe Einschätzung eines verdeckten Werts. */
export function estimateHidden(p: Player, t: HiddenTrait, knowledge: number, own: boolean): HiddenEstimate {
  const source = own ? 'Trainerteam' : 'Scouts';
  const k = clamp(knowledge, 0, 1);
  const certainty = k >= 0.75 ? 'gesichert' : k >= 0.45 ? 'Einschätzung' : 'erster Eindruck';
  // Genau bekannt (eigener Spieler nach drei vollen Saisons): das Urteil trifft den wahren Wert.
  if (k < 0.2) return { word: null, level: -1, source, certainty };
  // Fester Schätzfehler je Spieler und Wert, schrumpft mit der Kenntnis (bis ±24 → ±2).
  const err = k >= 0.999 ? 0 : 26 - 24 * k;
  const v = trueValue(p, t) + (hash01(`${p.id}|hidden|${t}`) * 2 - 1) * err;
  const words = HIDDEN_WORDS[t];
  let level = 0;
  words.forEach(([min], i) => { if (v >= min) level = i; });
  return { word: words[level][1], level, source, certainty };
}

/** Bequemer Zugriff: Einschätzung aus Sicht deines Vereins. */
export function hiddenFor(g: Game | undefined, p: Player, t: HiddenTrait): HiddenEstimate {
  return estimateHidden(p, t, hiddenKnowledge(g, p), !!g && p.clubId === g.managedClubId);
}
