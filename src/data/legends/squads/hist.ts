// Echte Kader der Top-100-Vereine 1975–2021 (Wunsch Pascal 8.12.2026): Register der Dateien hist-*.ts. Erzeugt.
import { SQUAD_HIST_1 } from './hist-1';
import { SQUAD_HIST_2 } from './hist-2';
import { SQUAD_HIST_3 } from './hist-3';

export const SQUAD_HIST_LINES: string[] = ([SQUAD_HIST_1, SQUAD_HIST_2, SQUAD_HIST_3] as string[][]).flat();
