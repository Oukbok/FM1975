// =============================================================================
// Spielertyp (Profilkopf, Bericht, Spielergespräch) – Wunsch Pascal 12/2026:
// Der Typ muss zu Werten UND Körper passen („Abwehrturm“ erst ab 185 cm).
// Je Rolle (Position ohne Seite) gibt es mehrere Typen mit Bedingungen (Mindestgröße,
// Höchstgröße) und den Werten, die ihn ausmachen. Gewählt wird der Typ, dessen Werte
// am deutlichsten über dem eigenen Schnitt liegen; reicht keiner, bleibt die neutrale
// Bezeichnung der Position. Reine Rechnung, nichts wird gespeichert.
// =============================================================================
import type { AttributeKey, Player, Position } from '../types';
import { roleOf, weightsFor, type PosRole } from './positions';

interface TypeDef {
  label: string;
  /** Werte, die den Typ ausmachen (Mittel muss klar über dem Schnitt des Spielers liegen). */
  keys: AttributeKey[];
  /** Körpergröße in cm. */
  minH?: number;
  maxH?: number;
  /** Mindestwert für den ersten Schlüsselwert (Kern des Typs). */
  minFirst?: number;
  /** Erst ab diesem Jahr (z. B. mitspielender Torwart). */
  from?: number;
}

/** Neutrale Bezeichnung, wenn kein Typ klar herausragt. */
export const NEUTRAL_TYPE: Record<PosRole, string> = {
  TW: 'Torhüter', LIB: 'Libero', IV: 'Innenverteidiger', AV: 'Außenverteidiger', DM: 'Sechser', ZM: 'Mittelfeldspieler',
  SM: 'Außenläufer', OM: 'Zehner', FL: 'Flügelspieler', HS: 'Hängende Spitze', MS: 'Mittelstürmer',
};

const TYPES: Record<PosRole, TypeDef[]> = {
  TW: [
    { label: 'Strafraumbeherrscher', keys: ['aerialReach', 'communication', 'handling'], minH: 188 },
    { label: 'Reflexkünstler', keys: ['reflexes', 'agility', 'oneOnOnes'] },
    { label: 'Mitspielender Torwart', keys: ['rushingOut', 'kicking', 'composure'], from: 1992 },
    { label: 'Sicherer Rückhalt', keys: ['handling', 'concentration', 'positioning'] },
  ],
  LIB: [
    { label: 'Ausputzer', keys: ['tackling', 'positioning', 'heading'] },
    { label: 'Spieleröffner', keys: ['passing', 'vision', 'longPassing'] },
    { label: 'Abwehrchef', keys: ['leadership', 'positioning', 'composure'] },
  ],
  IV: [
    { label: 'Abwehrturm', keys: ['heading', 'strength', 'jumping'], minH: 185, minFirst: 60 },
    { label: 'Zweikämpfer', keys: ['tackling', 'aggression', 'strength'] },
    { label: 'Manndecker', keys: ['marking', 'concentration', 'tackling'] },
    { label: 'Spieleröffner', keys: ['passing', 'longPassing', 'composure'] },
    { label: 'Schneller Verteidiger', keys: ['speed', 'acceleration', 'interceptions'] },
  ],
  AV: [
    { label: 'Offensiver Außenverteidiger', keys: ['crossing', 'stamina', 'dribbling'] },
    { label: 'Defensiver Außenverteidiger', keys: ['tackling', 'marking', 'positioning'] },
    { label: 'Laufwunder', keys: ['stamina', 'workRate', 'speed'] },
  ],
  DM: [
    { label: 'Abräumer', keys: ['tackling', 'aggression', 'strength'] },
    { label: 'Taktgeber', keys: ['passing', 'vision', 'composure'] },
    { label: 'Balleroberer', keys: ['interceptions', 'positioning', 'stamina'] },
  ],
  ZM: [
    { label: 'Spielmacher', keys: ['vision', 'passing', 'technique'] },
    { label: 'Box-to-Box-Spieler', keys: ['stamina', 'workRate', 'shooting'] },
    { label: 'Antreiber', keys: ['workRate', 'aggression', 'leadership'] },
    { label: 'Ballverteiler', keys: ['passing', 'longPassing', 'decisions'] },
  ],
  SM: [
    { label: 'Flankengeber', keys: ['crossing', 'technique', 'passing'] },
    { label: 'Dauerläufer', keys: ['stamina', 'workRate', 'speed'] },
    { label: 'Dribbler', keys: ['dribbling', 'acceleration', 'agility'] },
  ],
  OM: [
    { label: 'Spielmacher', keys: ['vision', 'passing', 'flair'] },
    { label: 'Torgefährlicher Zehner', keys: ['shooting', 'longShots', 'composure'] },
    { label: 'Dribbelkünstler', keys: ['dribbling', 'flair', 'agility'], maxH: 182 },
  ],
  FL: [
    { label: 'Flügelflitzer', keys: ['speed', 'acceleration', 'dribbling'] },
    { label: 'Dribbelkünstler', keys: ['dribbling', 'flair', 'agility'], maxH: 182 },
    { label: 'Flankengeber', keys: ['crossing', 'technique', 'stamina'] },
    { label: 'Torjäger von außen', keys: ['shooting', 'offTheBall', 'acceleration'] },
  ],
  HS: [
    { label: 'Schlitzohr', keys: ['flair', 'offTheBall', 'technique'] },
    { label: 'Wusler', keys: ['agility', 'dribbling', 'acceleration'], maxH: 176 },
    { label: 'Vorbereiter', keys: ['vision', 'passing', 'firstTouch'] },
  ],
  MS: [
    { label: 'Kopfballungeheuer', keys: ['heading', 'jumping', 'strength'], minH: 186, minFirst: 60 },
    { label: 'Brecher', keys: ['strength', 'heading', 'balance'], minH: 185 },
    { label: 'Wandspieler', keys: ['strength', 'firstTouch', 'passing'], minH: 182 },
    { label: 'Knipser', keys: ['shooting', 'offTheBall', 'composure'] },
    { label: 'Konterstürmer', keys: ['speed', 'acceleration', 'shooting'] },
    { label: 'Wusler', keys: ['agility', 'dribbling', 'acceleration'], maxH: 176 },
  ],
};

/** Mindestabstand (Punkte) über dem Erwartbaren, damit ein Typ gilt. */
const MARGIN = 2;

/**
 * Für die Position erwartbarer Wert eines Attributs bei gegebener Stärke: Schlüsselwerte liegen
 * von Natur aus höher (Erzeugung in playerFactory.ts). Ein Typ zählt nur, wenn seine Werte über
 * diesem Erwartbaren liegen – sonst wäre jeder Stürmer „Knipser“, weil Abschluss immer hoch ist.
 */
function expected(pos: Position, k: AttributeKey, overall: number): number {
  const w = (weightsFor(pos) as Partial<Record<AttributeKey, number>>)[k] ?? 0;
  return overall + (w > 0 ? 2 + w * 2.5 : -9) - 7;
}

/** Alle Typen einer Position (für Tests/Wiki). */
export const typesFor = (pos: Position): readonly TypeDef[] => TYPES[roleOf(pos)];

/**
 * Spielertyp eines Spielers auf seiner Stammposition (oder `pos`). `year` blendet Typen aus,
 * die es noch nicht gab (mitspielender Torwart erst mit der Rückpassregel).
 */
export function playerTypeOf(p: Pick<Player, 'attributes' | 'height' | 'naturalPosition' | 'overall'>, year = 2100, pos: Position = p.naturalPosition): string {
  const role = roleOf(pos);
  const a = p.attributes;
  const h = p.height || 180;
  const ov = p.overall || 60;
  const defs = TYPES[role];
  let best: string | null = null;
  let bestGap = MARGIN;
  for (const d of defs) {
    if (d.from && year < d.from) continue;
    if (d.minH && h < d.minH) continue;
    if (d.maxH && h > d.maxH) continue;
    if (d.minFirst && (a[d.keys[0]] ?? 0) < d.minFirst) continue;
    let gap = d.keys.reduce((s, k, i) => s + ((a[k] ?? 50) - expected(pos, k, ov)) * (i === 0 ? 1.4 : 1), 0) / (d.keys.length + 0.4);
    // Körpertypen: die Größe selbst macht den Typ mit aus (ein 1,92-m-Mann ist eher Turm als Manndecker).
    if (d.minH) gap += 2 + Math.min(6, (h - d.minH) * 0.6);
    if (gap > bestGap) { bestGap = gap; best = d.label; }
  }
  return best ?? NEUTRAL_TYPE[role];
}
