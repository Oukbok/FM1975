// =============================================================================
// Vereinsfarben für Chancen-Meter und Momentum-Säulen im Textmodus (Wunsch
// Pascal: „Balken des Momentums in der Hauptvereinsfarbe der Clubs“).
// Grund ist die helle Papierkarte des Textmodus (--panel #f6f5f1) oder die dunkle
// Bühne des Spielberichts (--panel #1a1d23); auf hellem Grund wird abgedunkelt statt
// aufgehellt. Regeln:
//  - Hauptfarbe, solange sie sich vom dunklen Grund abhebt; ist sie zu dunkel, aber
//    bunt (Königsblau, Dunkelrot), dieselbe Farbe aufgehellt; ist sie unbunt
//    (Schwarz, Dunkelgrau), die Zweitfarbe; sonst die Hauptfarbe aufgehellt.
//  - Liegen Heim- und Gastfarbe zu nah beieinander, weicht der Gast aus (wie beim
//    Trikot): erst seine Zweitfarbe, dann eine aufgehellte bzw. abgedunkelte
//    Fassung, zuletzt ein neutrales Hellgrau.
// =============================================================================
import type { Club } from '../../../types';
import { colorDistance, contrast, hexToRgb } from '../../../ui/clubAccent';

type RGB = [number, number, number];

/** Dunkler Bühnengrund (--panel in .modal.mr2). */
const DARK: RGB = [26, 29, 35];
/** Heller Grund (--panel = --paper-card im Textmodus .ms-root). */
const LIGHT: RGB = [246, 245, 241];
export type StageGround = 'dark' | 'light';
/** Mindestkontrast einer Fläche zum Grund (gut sichtbar, nicht nur „gerade so“). */
const MIN_CONTRAST = 3;
/** Ab diesem OKLab-Abstand gelten zwei Farben als klar unterscheidbar. */
const MIN_DIST = 0.16;
const NEUTRAL: RGB = [162, 172, 184];

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (c: RGB) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

let STAGE: RGB = DARK;
/** Richtung „vom Grund weg“: auf dunklem Grund Weiß, auf hellem Schwarz. */
const away = (): RGB => (STAGE === DARK ? [255, 255, 255] : [0, 0, 0]);
/** Schlecht sichtbare Farbe schrittweise vom Grund absetzen, bis sie sich abhebt. */
function lift(c: RGB): RGB {
  let out = c;
  for (let i = 0; i < 14 && contrast(out, STAGE) < MIN_CONTRAST; i++) out = mix(out, away(), 0.12);
  return out;
}
const readable = (c: RGB) => contrast(c, STAGE) >= MIN_CONTRAST;
/** Bunt genug, dass die aufgehellte Fassung noch nach Vereinsfarbe aussieht. */
const colorful = (c: RGB) => Math.max(...c) - Math.min(...c) >= 40;

/** Lesbare Vereinsfarbe auf dunklem Grund (Hauptfarbe, ggf. aufgehellt, sonst Zweitfarbe). */
function baseColor(club: Club): RGB {
  const p = hexToRgb(club.colors?.primary ?? '');
  const s = hexToRgb(club.colors?.secondary ?? '');
  if (p && readable(p)) return p;
  if (p && colorful(p)) return lift(p);
  if (s && readable(s)) return s;
  return lift(p ?? s ?? NEUTRAL);
}

/** Farben [Heim, Gast] für Meter und Momentum-Säulen (Hex); `ground` = Grund der Fläche. */
export function stageColors(home: Club, awayClub: Club, ground: StageGround = 'dark'): [string, string] {
  STAGE = ground === 'light' ? LIGHT : DARK;
  const h = baseColor(home);
  const far = (c: RGB) => colorDistance(c, h) >= MIN_DIST;
  const ap = hexToRgb(awayClub.colors?.primary ?? '');
  const as = hexToRgb(awayClub.colors?.secondary ?? '');
  const cands: RGB[] = [];
  for (const c of [ap, as]) if (c) cands.push(lift(c));
  const a0 = baseColor(awayClub);
  // Zu nah? Hellere bzw. dunklere Fassung der Gastfarbe, die noch lesbar bleibt.
  for (let t = 0.25; t <= 0.75; t += 0.25) {
    cands.push(mix(a0, [255, 255, 255], t));
    const d = mix(a0, [0, 0, 0], t);
    if (readable(d)) cands.push(d);
  }
  const a = (far(a0) ? a0 : cands.find(far)) ?? (far(NEUTRAL) ? NEUTRAL : away());
  return [hex(h), hex(a)];
}
