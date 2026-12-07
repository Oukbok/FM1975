// Echte Kader ab 2022 (Wunsch Pascal 12/2026) – Register der Kaderspieler je Land und der Ergänzungen
// bestehender Starspieler. Format: format.ts. Neue Datei = eine Zeile hier.
import { squadDef } from './format';
import type { LegendDef } from '../types';
import { SQUAD_PATCH_LINES } from './patch';
import { SQUAD_GERMANY_1 } from './germany-1';
import { SQUAD_GERMANY_2 } from './germany-2';
import { SQUAD_SPAIN_1 } from './spain-1';
import { SQUAD_SPAIN_2 } from './spain-2';
import { SQUAD_ITALY_1 } from './italy-1';
import { SQUAD_ITALY_2 } from './italy-2';
import { SQUAD_FRANCE_1 } from './france-1';
import { SQUAD_FRANCE_2 } from './france-2';
import { SQUAD_ENGLAND_1 } from './england-1';
import { SQUAD_ENGLAND_2 } from './england-2';
import { SQUAD_NETHERLANDS } from './netherlands';
import { SQUAD_PORTUGAL } from './portugal';
import { SQUAD_BELGIUM } from './belgium';
import { SQUAD_TURKEY } from './turkey';
import { SQUAD_SCOTLAND } from './scotland';
import { SQUAD_AUSTRIA } from './austria';
import { SQUAD_SWITZERLAND } from './switzerland';
import { SQUAD_WORLD_1 } from './world-1';
import { SQUAD_WORLD_2 } from './world-2';
import { SQUAD_WORLD_3 } from './world-3';
import { SQUAD_WORLD_4 } from './world-4';
import { SQUAD_WORLD_5 } from './world-5';
import { SQUAD_WORLD_6 } from './world-6';

const FILES: string[][] = [SQUAD_GERMANY_1, SQUAD_GERMANY_2, SQUAD_SPAIN_1, SQUAD_SPAIN_2, SQUAD_ITALY_1, SQUAD_ITALY_2, SQUAD_FRANCE_1, SQUAD_FRANCE_2, SQUAD_ENGLAND_1, SQUAD_ENGLAND_2, SQUAD_NETHERLANDS, SQUAD_PORTUGAL, SQUAD_BELGIUM, SQUAD_TURKEY, SQUAD_SCOTLAND, SQUAD_AUSTRIA, SQUAD_SWITZERLAND, SQUAD_WORLD_1, SQUAD_WORLD_2, SQUAD_WORLD_3, SQUAD_WORLD_4, SQUAD_WORLD_5, SQUAD_WORLD_6];

/** Neue Kaderspieler (Starspieler-Format mit `squad: true`). */
export const SQUAD_LEGENDS: LegendDef[] = FILES.flat().map(squadDef);

/** Ergänzungen bestehender Starspieler: Kennung → Zeile. */
export const SQUAD_PATCH: Record<string, string> = Object.fromEntries(SQUAD_PATCH_LINES.map((l) => [l.slice(0, l.indexOf(';')), l]));
