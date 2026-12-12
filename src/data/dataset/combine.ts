// =============================================================================
// Datensätze nach Bereichen kombinieren (Wunsch Pascal 12.12.2026: beim Import und beim
// Vorbereiten einer Spieldatei festlegen, welche Bereiche überschrieben werden, und mehrere
// Importe kombinieren). Ein Bereich = die Felder eines Editor-Menüpunkts. `mergeAreas` ersetzt
// im Ziel genau die gewählten Bereiche durch die der Quelle; alles andere bleibt, wie es ist.
// Mehrere Quellen nacheinander = mehrere Importe kombiniert (spätere gewinnen je Bereich).
// =============================================================================
import type { Dataset } from './schema';

export type AreaKey =
  | 'clubs' | 'graphics' | 'stars' | 'squadPlayers' | 'photos' | 'names' | 'pool' | 'world' | 'leagues' | 'europe'
  | 'competitions' | 'timeline' | 'economy' | 'facilities' | 'marketing' | 'staff' | 'formations' | 'press' | 'texts';

export interface AreaDef {
  key: AreaKey;
  label: string;
  /** Ganze Felder des Datensatzes, die zum Bereich gehören. */
  fields: (keyof Dataset)[];
  /** Vorsilben in `removed` (bewusst gelöschte eingebaute Einträge), die zum Bereich gehören. */
  removed?: string[];
}

export const DATASET_AREAS: AreaDef[] = [
  { key: 'clubs', label: 'Startvereine', fields: ['clubs'] },
  { key: 'graphics', label: 'Wappen und Trikots', fields: ['crests', 'crestEras', 'kits'] },
  { key: 'stars', label: 'Starspieler', fields: ['legends'], removed: ['legend:'] },
  { key: 'squadPlayers', label: 'Kaderspieler', fields: [], removed: ['legend:'] },
  { key: 'photos', label: 'Spielerbilder und Fotos', fields: ['playerPhotos'] },
  { key: 'names', label: 'Namen und Herkünfte', fields: ['names'] },
  { key: 'pool', label: 'Amateur-Pool', fields: ['amateurPools', 'poolTowns'], removed: ['pool:'] },
  { key: 'world', label: 'Vereine und Saisons der Länder', fields: ['worldData'], removed: ['club:', 'season:'] },
  { key: 'leagues', label: 'Ligasystem und Reformen', fields: ['leagues', 'leagueTiers', 'leagueSizes'] },
  { key: 'europe', label: 'Europa', fields: ['europe'] },
  { key: 'competitions', label: 'Wettbewerbe', fields: ['competitions'] },
  { key: 'timeline', label: 'Chronik und Regeln', fields: ['timeline'] },
  { key: 'economy', label: 'Wirtschaft und Zeitabschnitte', fields: ['economy', 'history', 'backstory'] },
  { key: 'facilities', label: 'Einrichtungen', fields: ['facilities'] },
  { key: 'marketing', label: 'Marketing', fields: ['marketing'] },
  { key: 'staff', label: 'Mitarbeiter', fields: ['staff'] },
  { key: 'formations', label: 'Aufstellungen', fields: ['formationEras'] },
  { key: 'press', label: 'Pressekonferenzen', fields: ['pressQuestions'], removed: ['press:'] },
  { key: 'texts', label: 'Texte je Sprache', fields: [] },
];

const clone = <T,>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)) as T);
type Loose = Record<string, unknown>;
const isSquad = (l: unknown) => !!(l as { squad?: boolean } | null)?.squad;
const legendsOf = (d: Dataset, squad: boolean) => (d.legendsV2 ?? []).filter((l) => isSquad(l) === squad);
const legendIds = (d: Dataset, squad: boolean) => new Set(legendsOf(d, squad).map((l) => (l as { id: string }).id));

/** Inhalt eines Bereichs als vergleichbarer Wert (für „gleich wie im Ziel“ und die Anzahl). */
function areaValue(d: Dataset, a: AreaDef): unknown {
  const o: Loose = {};
  for (const f of a.fields) if (d[f] !== undefined) o[f as string] = d[f];
  if (a.key === 'stars') o.list = legendsOf(d, false);
  if (a.key === 'squadPlayers') o.list = legendsOf(d, true);
  if (a.key === 'texts') o.i18n = d.i18n;
  const pre = a.removed;
  if (pre && a.key !== 'stars' && a.key !== 'squadPlayers') o.removed = (d.removed ?? []).filter((k) => pre.some((p) => k.startsWith(p))).sort();
  return o;
}

const size = (v: unknown): number => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : v == null ? 0 : 1);

/** Zahl der Einträge eines Bereichs (Anzeige neben dem Kästchen). */
export function areaCount(d: Dataset, key: AreaKey): number {
  if (key === 'stars') return legendsOf(d, false).length;
  if (key === 'squadPlayers') return legendsOf(d, true).length;
  if (key === 'texts') return Object.values(d.i18n ?? {}).reduce((n, m) => n + Object.keys(m).length, 0);
  if (key === 'clubs') return Object.values(d.clubs ?? {}).reduce((n, l) => n + size(l), 0);
  if (key === 'world') return Object.values(d.worldData ?? {}).reduce((n, c) => n + c.clubs.length, 0);
  if (key === 'leagues') return size(d.leagues?.base) + size(d.leagues?.reforms) + size(d.leagueTiers);
  if (key === 'europe') return size((d.europe as unknown as { countries?: unknown[] })?.countries);
  if (key === 'names') return size((d.names as unknown as { origins?: unknown[] })?.origins);
  if (key === 'economy') return size(d.economy);
  const a = DATASET_AREAS.find((x) => x.key === key)!;
  return a.fields.reduce((n, f) => n + size(d[f]), 0);
}

/** Bereiche, in denen sich die Quelle vom Ziel unterscheidet (Vorauswahl im Fenster). */
export function differingAreas(target: Dataset, source: Dataset): AreaKey[] {
  return DATASET_AREAS.filter((a) => JSON.stringify(areaValue(target, a)) !== JSON.stringify(areaValue(source, a))).map((a) => a.key);
}

/** Ersetzt im Ziel (in place) die gewählten Bereiche durch die der Quelle. Rückgabe: übernommene Bereiche. */
export function mergeAreas(target: Dataset, source: Dataset, areas: Iterable<AreaKey>): AreaKey[] {
  const want = new Set(areas);
  const done: AreaKey[] = [];
  const t = target as unknown as Loose, s = source as unknown as Loose;
  for (const a of DATASET_AREAS) {
    if (!want.has(a.key)) continue;
    done.push(a.key);
    for (const f of a.fields) { if (s[f as string] === undefined) delete t[f as string]; else t[f as string] = clone(s[f as string]); }
    if (a.key === 'stars' || a.key === 'squadPlayers') {
      const squad = a.key === 'squadPlayers';
      // Merkliste gelöschter eingebauter Spieler: was die Quelle in dieser Art führt, ist nicht mehr gelöscht;
      // was sie gelöscht hat, kommt dazu (außer es gehört im Ziel zur anderen Art).
      const src = legendIds(source, squad), other = legendIds(target, !squad);
      const keep = (target.removed ?? []).filter((k) => !k.startsWith('legend:') || !src.has(k.slice(7)));
      const add = (source.removed ?? []).filter((k) => k.startsWith('legend:') && !other.has(k.slice(7)) && !keep.includes(k));
      target.removed = [...keep, ...add];
      target.legendsV2 = [...legendsOf(target, !squad), ...clone(legendsOf(source, squad))];
      if (!target.legendsV2.length && source.legendsV2 === undefined) delete target.legendsV2;
    } else if (a.removed) {
      const pre = a.removed;
      const hit = (k: string) => pre.some((p) => k.startsWith(p));
      target.removed = [...(target.removed ?? []).filter((k) => !hit(k)), ...(source.removed ?? []).filter(hit)];
    }
    if (a.key === 'texts') {
      // Texte je Sprache werden zusammengelegt: die Quelle gewinnt bei gleichem Grundtext.
      const out: Record<string, Record<string, string>> = clone(target.i18n ?? {});
      for (const [l, m] of Object.entries(source.i18n ?? {})) out[l] = { ...(out[l] ?? {}), ...m };
      if (Object.keys(out).length) target.i18n = out; else delete target.i18n;
    }
  }
  if (target.removed && !target.removed.length) delete target.removed;
  return done;
}

export interface Layer { source: Dataset; areas: AreaKey[] }

/** Neuer Datensatz aus einer Grundlage und weiteren Datensätzen, die je ihre gewählten Bereiche überschreiben. */
export function combineDatasets(base: Dataset, layers: Layer[], meta: { id: string; name: string }): Dataset {
  const out = clone(base);
  for (const l of layers) mergeAreas(out, l.source, l.areas);
  const parts = [base.meta.name, ...layers.map((l) => `${l.source.meta.name} (${l.areas.map((k) => DATASET_AREAS.find((a) => a.key === k)!.label).join(', ')})`)];
  out.meta = { ...out.meta, id: meta.id, name: meta.name, created: new Date().toISOString().slice(0, 10), description: `Kombiniert aus: ${parts.join(' + ')}` };
  return out;
}
