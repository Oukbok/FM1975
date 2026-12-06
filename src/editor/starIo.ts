// =============================================================================
// Starspieler-Datenbank als eigene Datei (Wunsch Pascal 11/2026: die Community soll eigene
// Starspieler-Listen mit Gesichtern und Vereinsangaben erstellen und weitergeben können).
// Format `fm1975-starspieler` Version 1:
//   { format, version, created, legends: LegendDef[], photos?: PlayerPhotoSet[] }
// `legends` = genau das Format des Datensatz-Felds `legendsV2` (data/legends/types.ts),
// `photos` = Spielerbild/Fotos je Eintrag (`PlayerPhotoSet` mit `legendId`, optional).
// Import: gleiche ID = ersetzen, neue anhängen (oder ganze Liste ersetzen); Bilder ziehen mit.
// Vereine: `club` = Vereins-ID des Datensatzes oder der Weltdaten (Auswahl im Editor).
// =============================================================================
import type { Dataset, PlayerPhotoSet } from '../data/dataset/schema';
import { BUILTIN_LEGENDS, LEGEND_COUNTRIES, fitPotentialToStars, type LegendDef } from '../data/legends';
import { builtinWorldData } from '../data/world';
import { WORLD_COUNTRIES } from '../data/world/countries';
import { CT_COUNTRIES } from '../data/world/continents';

/** Freie Foto-ID „foto<n>“ (wie sections/Photos.tsx, ohne Oberflächen-Abhängigkeit). */
function nextPhotoId(list: PlayerPhotoSet[]): string {
  const used = new Set(list.map((x) => x.id));
  let n = list.length + 1;
  while (used.has(`foto${n}`)) n++;
  return `foto${n}`;
}

export const STAR_FILE_FORMAT = 'fm1975-starspieler';

export interface StarFile {
  format: typeof STAR_FILE_FORMAT;
  version: 1;
  created?: string;
  legends: LegendDef[];
  photos?: PlayerPhotoSet[];
}

/** Datei-Inhalt der aktuellen Liste (`withPhotos` = Spielerbilder/Fotos der Einträge mitnehmen). */
export function exportStars(ds: Dataset, withPhotos: boolean, date = ''): StarFile {
  const legends: LegendDef[] = JSON.parse(JSON.stringify(Array.isArray(ds.legendsV2) ? ds.legendsV2 : BUILTIN_LEGENDS));
  const ids = new Set(legends.map((l) => l.id));
  const out: StarFile = { format: STAR_FILE_FORMAT, version: 1, legends };
  if (date) out.created = date;
  if (withPhotos) {
    const photos = (ds.playerPhotos ?? []).filter((p) => p.legendId && ids.has(p.legendId) && (p.portrait || p.photos?.length));
    if (photos.length) out.photos = JSON.parse(JSON.stringify(photos));
  }
  return out;
}

export interface StarImportResult { ok: boolean; error?: string; added: number; replaced: number; skipped: number; photos: number }

const validRow = (l: unknown): l is LegendDef => {
  const x = l as LegendDef;
  return !!x && typeof x.id === 'string' && /^[a-z0-9_-]+$/.test(x.id) && typeof x.firstName === 'string' && typeof x.lastName === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(x.birth ?? '') && typeof x.pos === 'string' && (Number.isFinite(x.potential) || Number.isFinite(x.stars))
    && !!x.hidden && typeof x.hidden === 'object';
};

/** Datei einlesen. `replace` = ganze Liste ersetzen, sonst gleiche ID ersetzen und neue anhängen. */
export function importStars(ds: Dataset, text: string, replace: boolean): StarImportResult {
  const res: StarImportResult = { ok: false, added: 0, replaced: 0, skipped: 0, photos: 0 };
  let f: StarFile;
  try { f = JSON.parse(text); } catch { return { ...res, error: 'Die Datei ist kein gültiges JSON.' }; }
  // Auch eine nackte Liste (Array) oder ein ganzer Datensatz mit `legendsV2` wird angenommen.
  const raw = Array.isArray(f) ? f : f?.format === STAR_FILE_FORMAT ? f.legends : (f as unknown as Dataset)?.legendsV2;
  if (!Array.isArray(raw)) return { ...res, error: 'Keine Starspieler-Liste gefunden (Format „fm1975-starspieler“).' };
  if (!Array.isArray(ds.legendsV2)) ds.legendsV2 = JSON.parse(JSON.stringify(BUILTIN_LEGENDS));
  const list = ds.legendsV2!;
  if (replace) list.splice(0, list.length);
  const byId = new Map(list.map((l, i) => [l.id, i]));
  for (const l of raw) {
    if (!validRow(l)) { res.skipped++; continue; }
    const row: LegendDef = JSON.parse(JSON.stringify(l));
    if (Number.isFinite(row.stars)) fitPotentialToStars(row); else delete row.stars;
    if (!Number.isFinite(row.potential)) { res.skipped++; continue; }
    const at = byId.get(row.id);
    if (at != null) { list[at] = row; res.replaced++; } else { byId.set(row.id, list.length); list.push(row); res.added++; }
  }
  const photos = Array.isArray((f as StarFile).photos) ? (f as StarFile).photos! : Array.isArray((f as unknown as Dataset).playerPhotos) ? (f as unknown as Dataset).playerPhotos! : [];
  if (photos.length) {
    ds.playerPhotos ??= [];
    for (const p of photos) {
      if (!p || typeof p.legendId !== 'string' || !byId.has(p.legendId)) continue;
      const copy: PlayerPhotoSet = { ...JSON.parse(JSON.stringify(p)), photos: Array.isArray(p.photos) ? JSON.parse(JSON.stringify(p.photos)) : [] };
      const i = ds.playerPhotos.findIndex((x) => x.legendId === p.legendId);
      if (i >= 0) { copy.id = ds.playerPhotos[i].id; ds.playerPhotos[i] = copy; } else { copy.id = nextPhotoId(ds.playerPhotos); ds.playerPhotos.push(copy); }
      res.photos++;
    }
  }
  res.ok = true;
  return res;
}

/** Land der Liste → Code der Weltdaten (Vereine des Landes); null = Land ohne Vereine im Spiel. */
const WORLD_CC: Record<string, string> = {
  ENG: 'eng', SCO: 'sco', WAL: 'wal', NIR: 'nir', IRL: 'irl', NED: 'ned', BEL: 'bel', FRA: 'fra', ITA: 'ita', ESP: 'esp', POR: 'por',
  DEN: 'den', SWE: 'swe', NOR: 'nor', FIN: 'fin', ISL: 'isl', AUT: 'aut', SUI: 'sui', POL: 'pol', HUN: 'hun', ROU: 'rou', BUL: 'bul',
  ALB: 'alb', GRE: 'gre', TUR: 'tur', CZE: 'cze', SVK: 'svk', RUS: 'rus', UKR: 'ukr', SRB: 'srb', CRO: 'cro', YUG: 'yug', TCH: 'tch', URS: 'urs',
};

/**
 * Vereine für das Feld „Startverein“: zuerst die des Heimatlandes (Datensatz bzw. Weltdaten),
 * danach alle übrigen Vereine Europas (für Spieler aus Übersee oder eigene Wege).
 */
export function starClubOptions(ds: Dataset, country: string): { value: string; label: string }[] {
  const c = ds.clubs;
  const de = [...c.tier1, ...c.secondNord, ...c.secondSued].map((x) => ({ value: x.id, label: `${x.name} (Deutschland)` }));
  const ddr = [...c.ddrOberliga, ...c.ddrLiga].map((x) => ({ value: x.id, label: `${x.name} (DDR)` }));
  const world = { ...builtinWorldData(), ...(ds.worldData ?? {}) } as Record<string, { clubs: { id: string; name: string }[] }>;
  const name = (cc: string) => WORLD_COUNTRIES.find((w) => w.cc === cc)?.name ?? cc;
  const byCc = (cc: string) => (world[cc]?.clubs ?? []).filter((x) => !/-ii$/.test(x.id)).map((x) => ({ value: x.id, label: `${x.name} (${name(cc)})` }));
  const homeCc = WORLD_CC[country];
  const first = country === 'GER' ? de : country === 'DDR' ? [...ddr, ...de] : homeCc ? byCc(homeCc) : [];
  const seen = new Set(first.map((o) => o.value));
  const rest = [...(country === 'GER' || country === 'DDR' ? [] : de), ...(country === 'DDR' ? [] : ddr)];
  for (const cc of Object.keys(world).sort()) if (cc !== 'ger' && cc !== 'gdr' && cc !== homeCc) rest.push(...byCc(cc));
  return [...first, ...rest.filter((o) => !seen.has(o.value) && (seen.add(o.value), true))];
}

/** Aktueller Name eines Vereins (Startvereine, sonst Weltdaten des Datensatzes bzw. eingebaut); leer = unbekannt. */
export function starClubName(ds: Dataset, id: string): string {
  const c = ds.clubs;
  const start = [...c.tier1, ...c.secondNord, ...c.secondSued, ...c.ddrOberliga, ...c.ddrLiga].find((x) => x.id === id);
  if (start) return start.name;
  const world = { ...builtinWorldData(), ...(ds.worldData ?? {}) } as Record<string, { clubs: { id: string; name: string }[] }>;
  for (const w of Object.values(world)) { const x = (w.clubs ?? []).find((k) => k.id === id); if (x) return x.name; }
  return '';
}

/** Alle gültigen Vereins-IDs für das Feld „Startverein“ (Prüfung im Editor). */
export function starClubIds(ds: Dataset): Set<string> {
  const c = ds.clubs;
  const ids = new Set([...c.tier1, ...c.secondNord, ...c.secondSued, ...c.ddrOberliga, ...c.ddrLiga].map((x) => x.id));
  const world = { ...builtinWorldData(), ...(ds.worldData ?? {}) } as Record<string, { clubs: { id: string }[] }>;
  for (const w of Object.values(world)) for (const x of w.clubs ?? []) ids.add(x.id);
  for (const c of CT_COUNTRIES) for (const x of c.clubs) ids.add(`w_ct_${c.cc}_${x.key}`); // Kontinentalvereine (Laufbahnen)
  return ids;
}

export const starCountryLabel = (code: string): string => LEGEND_COUNTRIES[code] ?? code;
