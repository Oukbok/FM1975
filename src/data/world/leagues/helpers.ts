// Gemeinsamer Helfer der Regionsdateien: Land aus Nationalitätskürzel, Kontinent, Ligagrößen, Städten.
import type { ContinentKey } from '../continents/types';
import type { LeagueDef } from './types';

/** Land: Kürzel = Nationalität klein, eigene Herkunft `n_<cc>`; Städte durch „|“ getrennt; Spielbetrieb ab dem ersten Größen-Jahr. */
export function land(nat: string, key: string, conf: ContinentKey | 'eu', size: [number, number][], towns: string, more: Partial<LeagueDef> = {}): LeagueDef {
  const cc = nat.toLowerCase();
  return { cc, key, nat, origin: `n_${cc}`, conf, size, towns: towns.split('|').map((t) => t.trim()).filter(Boolean), ...more };
}
/** Stadt mehrfach (mehrere Vereine). */
export const times = (town: string, k: number): string => Array<string>(k).fill(town).join('|');
/** Ab `from` dauerhaft im Spielbetrieb. */
export const since = (from: number): [number, number][] => [[from, 9999]];
