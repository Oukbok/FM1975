// Aktuelle Spielsprache als React-Wert: Bauteile, die ihn als `key` nutzen, bauen sich bei einem
// Sprachwechsel neu auf (Wunsch Pascal 12.12.2026: Sprache im Spiel umstellen, wirkt sofort).
import { useSyncExternalStore } from 'react';
import { getLang, onLanguageChange, type Lang } from './index';

const subscribe = (f: () => void) => onLanguageChange(f);

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang);
}
