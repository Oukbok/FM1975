// Regeln der erzeugten Vorgeschichte (Datensatz-Feld `backstory`, game/backstory.ts) – ohne Abhängigkeiten,
// damit data/dataset/apply.ts sie setzen kann.
export interface BackstoryRules {
  /** Aus = keine erzeugte Vorgeschichte. */
  off?: boolean;
  /** Jahre je Station im Schnitt (Standard 4). */
  moveEvery?: number;
  /** Anteil ablösefreier Wechsel vor Bosman (Standard 0,25). */
  freeShare?: number;
  /** … ab Juli 1995 (Standard 0,4). */
  freeShareBosman?: number;
}
let rules: BackstoryRules = {};
export function setBackstoryRules(r: BackstoryRules | undefined | null): void { rules = r && typeof r === 'object' ? { ...r } : {}; }
export const backstoryRules = (): BackstoryRules => rules;
