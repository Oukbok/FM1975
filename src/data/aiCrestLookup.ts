// =============================================================================
// aiCrestLookup — KI-Vereinswappen (Lieferung Pascal 12/2026) für einen Verein finden
// =============================================================================
// Dateien: images/crests/ai/<land>/<slug>.webp (512², erzeugt von scripts/crests-import.py),
// Zuordnung in data/aiCrests.ts. Feste Vereins-IDs zuerst; erfundene Vereine (`w_<Zahl>`) haben keine
// stabile ID, deshalb über den Namen (Slug wie bilder/wappen/quelle/dump-clubs.ts), bei gleichem Namen
// in mehreren Ländern über die Primärfarbe. Vereine ohne neues Wappen behalten das bisherige.
import type { Club } from '../types';
import { AI_CREST_FILES, AI_CREST_IDS, AI_CREST_AMBIGUOUS, AI_CREST_OLD } from './aiCrests';

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

let byName: Map<string, string> | null = null;
function nameIndex(): Map<string, string> {
  if (byName) return byName;
  byName = new Map();
  const seen = new Set<string>();
  for (const [cc, list] of Object.entries(AI_CREST_FILES)) {
    for (const s of list.split(' ')) {
      if (!s) continue;
      if (seen.has(s)) byName.delete(s); else { seen.add(s); byName.set(s, `${cc}/${s}`); }
    }
  }
  return byName;
}

const path = (key: string) => `assets/crests/ai/${key}.webp`;
const cache = new Map<string, string | null>();

/** Pfad des KI-Wappens eines Vereins oder undefined. */
export function aiCrestFor(club: Pick<Club, 'id' | 'name' | 'colors'>): string | undefined {
  const ck = `${club.id}|${club.name}`;
  const hit = cache.get(ck);
  if (hit !== undefined) return hit ?? undefined;
  let key: string | undefined = AI_CREST_IDS[club.id];
  if (!key && club.name) {
    const s = slug(club.name);
    const amb = AI_CREST_AMBIGUOUS[s];
    if (amb) {
      const p = (club.colors?.primary ?? '').toUpperCase();
      key = amb.find(([, c]) => c === p)?.[0];
    } else {
      key = nameIndex().get(s) ?? AI_CREST_OLD[s];
    }
  }
  const res = key ? path(key) : null;
  cache.set(ck, res);
  return res ?? undefined;
}
