// Echte Kader ab 2022 (Wunsch Pascal 12/2026) – Register der Kaderspieler je Land und der Ergänzungen
// bestehender Starspieler. Format: format.ts. Neue Datei = eine Zeile hier.
import { squadDef } from './format';
import type { LegendDef } from '../types';
import { SQUAD_PATCH_LINES } from './patch';
import { SQUAD_GERMANY_1 } from './germany-1';
import { SQUAD_GERMANY_2 } from './germany-2';
import { SQUAD_SPAIN_1 } from './spain-1';
import { SQUAD_SPAIN_2 } from './spain-2';
import { SQUAD_ITALY } from './italy';
import { SQUAD_FRANCE } from './france';
import { SQUAD_ENGLAND } from './england';
import { SQUAD_WORLD_1 } from './world-1';
import { SQUAD_WORLD_2 } from './world-2';
import { SQUAD_WORLD_3 } from './world-3';
import { SQUAD_WORLD_4 } from './world-4';

const FILES: string[][] = [SQUAD_GERMANY_1, SQUAD_GERMANY_2, SQUAD_SPAIN_1, SQUAD_SPAIN_2, SQUAD_ITALY, SQUAD_FRANCE, SQUAD_ENGLAND, SQUAD_WORLD_1, SQUAD_WORLD_2, SQUAD_WORLD_3, SQUAD_WORLD_4];

/** Neue Kaderspieler (Starspieler-Format mit `squad: true`). */
export const SQUAD_LEGENDS: LegendDef[] = FILES.flat().map(squadDef);

/** Ergänzungen bestehender Starspieler: Kennung → Zeile. */
export const SQUAD_PATCH: Record<string, string> = Object.fromEntries(SQUAD_PATCH_LINES.map((l) => [l.slice(0, l.indexOf(';')), l]));
