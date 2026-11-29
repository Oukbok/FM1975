// Aktive Liste der Starspieler. Der eingebaute Datensatz liefert BUILTIN_LEGENDS;
// ein eigener Datensatz ersetzt die Liste in place (data/dataset/apply.ts).
import { LEGENDS_A } from './list1';
import { LEGENDS_B } from './list2';
import { LEGENDS_C } from './list3';
import { LEGENDS_D } from './list4';
import { LEGENDS_E } from './list5';
import { LEGENDS_F } from './list6';
import { LEGENDS_G } from './list7';
import { LEGENDS_H } from './list8';
import { LEGENDS_I } from './list9';
import { LEGENDS_J } from './list10';
import { starsOf, type LegendDef } from './types';

export * from './types';

/** Eingebaute Liste; jeder Eintrag trägt seine Sterne (ältere Einträge: aus dem Potenzial abgeleitet, gleiche Werte). */
export const BUILTIN_LEGENDS: LegendDef[] = [...LEGENDS_A, ...LEGENDS_B, ...LEGENDS_C, ...LEGENDS_D, ...LEGENDS_E, ...LEGENDS_F, ...LEGENDS_G, ...LEGENDS_H, ...LEGENDS_I, ...LEGENDS_J].map((d) => (d.stars != null ? d : { ...d, stars: starsOf(d) }));

/** Die im laufenden Spiel gültige Liste (wird beim Anwenden eines Datensatzes ersetzt). */
export const LEGENDS: LegendDef[] = JSON.parse(JSON.stringify(BUILTIN_LEGENDS));

export function legendById(id: string): LegendDef | undefined {
  return LEGENDS.find((l) => l.id === id);
}
