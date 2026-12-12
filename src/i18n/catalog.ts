// Lädt die Wörterbücher einer Sprache (eigener Programmteil, nur bei Bedarf geladen).
import type { Dict } from './engine';
import type { Lang } from './index';

export async function loadDicts(l: Lang): Promise<Dict[]> {
  if (l === 'en') return (await import('./locales/en')).default;
  return [];
}
