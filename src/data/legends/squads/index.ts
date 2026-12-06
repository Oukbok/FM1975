// Echte Kader ab 2022 (Wunsch Pascal 12/2026) – Register der Kaderspieler je Land und der Ergänzungen
// bestehender Starspieler. Format: format.ts. Neue Datei = eine Zeile hier.
import { squadDef } from './format';
import type { LegendDef } from '../types';
import { SQUAD_PATCH_LINES } from './patch';

const FILES: string[][] = [];

/** Neue Kaderspieler (Starspieler-Format mit `squad: true`). */
export const SQUAD_LEGENDS: LegendDef[] = FILES.flat().map(squadDef);

/** Ergänzungen bestehender Starspieler: Kennung → Zeile. */
export const SQUAD_PATCH: Record<string, string> = Object.fromEntries(SQUAD_PATCH_LINES.map((l) => [l.slice(0, l.indexOf(';')), l]));
