// =============================================================================
// Vereine im Editor (Umbau 12/2026, Liste + Karteikarte, international):
// ein Verein = Eintrag der Weltdaten (`worldData[land].clubs`) und – nur Deutschland/DDR –
// zusätzlich ein Startverein 1975/76 (`clubs.tier1` …). Diese Datei verbindet beides:
// Zeilen der Liste, Ligen je Saison, Startaufstellung 1975/76, Anlegen/Löschen.
// Spiegeln der Namen/Farben zwischen Start und Weltdaten: ../../clubMirror.ts.
// =============================================================================
import { markRemoved } from '../../../data/dataset/upgrade';
import type { Dataset } from '../../../data/dataset/schema';
import type { RealClub, SeasonRow } from '../../../data/world/types';
import { realClubName } from '../../../data/world/index';
import { COUNTRY_BY_CC, WORLD_COUNTRIES } from '../../../data/world/countries';
import { leagueLabel } from '../../../data/leagueNames';

export type StartKey = 'tier1' | 'secondNord' | 'secondSued' | 'ddrOberliga' | 'ddrLiga';
export type Entry = NonNullable<Dataset['worldData']>[string];
/** Liga eines Vereins in einer Saison: 1. Liga, 2. Liga (erste/zweite Staffel) oder keine. */
export type Tier = 't1' | 't2' | 't2b' | '';

/** Startaufstellung 1975/76 je Land (nur Deutschland und DDR haben eigene Startvereine). */
export const START_SLOTS: Record<string, { key: StartKey; label: string; row: 't1' | 't2' | 't2b' }[]> = {
  ger: [{ key: 'tier1', label: '1. Liga', row: 't1' }, { key: 'secondNord', label: '2. Liga Nord', row: 't2' }, { key: 'secondSued', label: '2. Liga Süd', row: 't2b' }],
  gdr: [{ key: 'ddrOberliga', label: 'DDR-Oberliga', row: 't1' }, { key: 'ddrLiga', label: 'DDR-Liga', row: 't2' }],
};
export const START_CC: Record<StartKey, string> = { tier1: 'ger', secondNord: 'ger', secondSued: 'ger', ddrOberliga: 'gdr', ddrLiga: 'gdr' };

/** Startverein in der Form, in der er im Datensatz steht (Felder je Liga verschieden). */
export interface StartClub {
  id: string; name: string; shortName?: string; short?: string; city: string;
  primary?: string; secondary?: string; colors?: { primary: string; secondary: string };
  founded?: number; reputation?: number; stadium?: string; capacity?: number; strength?: number;
  tier?: number; group?: string; canonicalId?: string; ddr?: boolean;
}

/** Eine Zeile der Vereinsliste. */
export interface ClubRow {
  id: string;
  cc: string;
  rc?: RealClub;
  start?: { key: StartKey; obj: StartClub };
}

export const startLists = (ds: Dataset): [StartKey, StartClub[]][] =>
  (Object.keys(START_CC) as StartKey[]).map((k) => [k, ds.clubs[k] as unknown as StartClub[]]);

export function startOf(ds: Dataset, id: string): ClubRow['start'] {
  for (const [key, list] of startLists(ds)) { const obj = list.find((c) => c.id === id); if (obj) return { key, obj }; }
  return undefined;
}

/** Länder mit Vereinen (Weltdaten oder Startvereine), in der Reihenfolge des Länder-Registers. */
export function clubCountries(ds: Dataset): string[] {
  return WORLD_COUNTRIES.filter((c) => ds.worldData?.[c.cc]?.clubs?.length || START_SLOTS[c.cc]).map((c) => c.cc);
}

/** Alle Vereine eines Landes: Weltdaten + Startvereine ohne Weltdaten-Eintrag (z. B. Platzhalter der DDR-Liga). */
export function rowsOf(ds: Dataset, cc: string): ClubRow[] {
  const out: ClubRow[] = [];
  const seen = new Set<string>();
  for (const rc of ds.worldData?.[cc]?.clubs ?? []) {
    if (seen.has(rc.id)) continue;
    seen.add(rc.id);
    out.push({ id: rc.id, cc, rc, start: START_SLOTS[cc] ? startOf(ds, rc.id) : undefined });
  }
  for (const slot of START_SLOTS[cc] ?? []) {
    for (const obj of ds.clubs[slot.key] as unknown as StartClub[]) {
      if (seen.has(obj.id)) continue;
      seen.add(obj.id);
      out.push({ id: obj.id, cc, start: { key: slot.key, obj } });
    }
  }
  return out;
}

/** Name wie im Spiel: eingebaute Namen erscheinen in Landessprache (data/clubNames), eigene unverändert. */
export function shownName(r: ClubRow): string {
  if (r.rc) return realClubName({ ...r.rc, rename: undefined }, 0, r.cc) || r.rc.name;
  return r.start?.obj.name ?? r.id;
}
export const shortOf = (r: ClubRow) => r.rc?.short ?? r.start?.obj.shortName ?? r.start?.obj.short ?? '';
export const cityOf = (r: ClubRow) => r.rc?.city ?? r.start?.obj.city ?? '';
export function colorsOf(r: ClubRow): { primary: string; secondary: string } {
  if (r.rc) return r.rc.colors;
  const o = r.start?.obj;
  return { primary: o?.primary ?? o?.colors?.primary ?? '#888888', secondary: o?.secondary ?? o?.colors?.secondary ?? '#FFFFFF' };
}

export function seasonYears(e?: Entry): number[] {
  return Object.keys(e?.seasons ?? {}).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
}

/** Liga und Platz (1 = Meister/Erster der Liste) eines Vereins in einer Saisonzeile. */
export function tierIn(row: SeasonRow | undefined, id: string): { tier: Tier; place: number } {
  if (!row) return { tier: '', place: 0 };
  for (const k of ['t1', 't2', 't2b'] as const) {
    const i = (row[k] ?? []).indexOf(id);
    if (i >= 0) return { tier: k, place: i + 1 };
  }
  return { tier: '', place: 0 };
}

/** Hat das Land (irgendeine Saison) eine zweite Staffel der 2. Liga? */
export const hasSecondGroup = (e?: Entry) => Object.values(e?.seasons ?? {}).some((r) => r.t2b?.length);

/** Name der Liga im Land (wie im Spiel, z. B. „1. Liga“, „2. Liga Süd“). */
export function tierName(cc: string, tier: Tier, year: number, e?: Entry): string {
  if (!tier) return '';
  if (tier === 't1') return leagueLabel(cc, 1, { year });
  const two = !!e?.seasons[year]?.t2b?.length;
  return leagueLabel(cc, 2, two ? { year, n: 2, i: tier === 't2' ? 0 : 1 } : { year });
}

/** Verein in einer Saison in eine andere Liga setzen (hinten anhängen; '' = keine Liga). */
export function setTier(e: Entry, year: number, id: string, tier: Tier): void {
  const row = (e.seasons[year] ??= { t1: [] });
  row.t1 = row.t1.filter((x) => x !== id);
  if (row.t2) row.t2 = row.t2.filter((x) => x !== id);
  if (row.t2b) row.t2b = row.t2b.filter((x) => x !== id);
  if (tier === 't1') row.t1.push(id);
  else if (tier) (row[tier] ??= []).push(id);
}

/** Freie ID nach dem Muster der Weltdaten (`<land>-<name>`). */
export function freeId(ds: Dataset, cc: string, base: string): string {
  const used = new Set<string>();
  for (const w of Object.values(ds.worldData ?? {})) for (const c of w.clubs) used.add(c.id);
  for (const [, l] of startLists(ds)) for (const c of l) used.add(c.id);
  const slug = base.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'verein';
  let id = `${cc}-${slug}`;
  for (let i = 2; used.has(id); i++) id = `${cc}-${slug}-${i}`;
  return id;
}

/** Neuer Verein im Land (Weltdaten); liefert die ID. */
export function addClub(ds: Dataset, cc: string): string {
  ds.worldData ??= {};
  const e = (ds.worldData[cc] ??= { clubs: [], seasons: {} });
  const id = freeId(ds, cc, 'neuer-verein');
  e.clubs.push({ id, name: 'Neuer Verein', short: 'NEU', city: COUNTRY_BY_CC[cc]?.name ?? '', colors: { primary: '#1E56A0', secondary: '#FFFFFF' } });
  return id;
}

/** Verein ganz entfernen: Weltdaten, alle Saisons, Startaufstellung, Wappen, Trikots. */
export function deleteClub(ds: Dataset, r: ClubRow): void {
  markRemoved(ds, `club:${r.cc}:${r.id}`);
  const e = ds.worldData?.[r.cc];
  if (e) {
    e.clubs = e.clubs.filter((c) => c.id !== r.id);
    for (const row of Object.values(e.seasons)) {
      setTierRow(row, r.id);
      if (row.cup === r.id) delete row.cup;
      if (row.cupFinalist === r.id) delete row.cupFinalist;
      for (const k of Object.keys(row.euro ?? {}) as (keyof NonNullable<SeasonRow['euro']>)[]) row.euro![k] = row.euro![k]!.filter((x) => x !== r.id);
    }
  }
  if (r.start) setStart(ds, r, null);
  delete ds.crests?.[r.id];
  delete ds.crestEras?.[r.id];
  delete ds.kits?.[r.id];
}
const setTierRow = (row: SeasonRow, id: string) => {
  row.t1 = row.t1.filter((x) => x !== id);
  if (row.t2) row.t2 = row.t2.filter((x) => x !== id);
  if (row.t2b) row.t2b = row.t2b.filter((x) => x !== id);
};

/** ID ändern (nur eigene, neue Vereine): alle Verweise im Datensatz ziehen mit. */
export function renameId(ds: Dataset, r: ClubRow, next: string): void {
  const swap = (x: string) => (x === r.id ? next : x);
  const e = ds.worldData?.[r.cc];
  if (r.rc) r.rc.id = next;
  for (const row of Object.values(e?.seasons ?? {})) {
    row.t1 = row.t1.map(swap); if (row.t2) row.t2 = row.t2.map(swap); if (row.t2b) row.t2b = row.t2b.map(swap);
    if (row.cup) row.cup = swap(row.cup); if (row.cupFinalist) row.cupFinalist = swap(row.cupFinalist);
    for (const k of Object.keys(row.euro ?? {}) as (keyof NonNullable<SeasonRow['euro']>)[]) row.euro![k] = row.euro![k]!.map(swap);
  }
  if (r.start) { r.start.obj.id = next; if (r.start.obj.canonicalId) r.start.obj.canonicalId = next; }
  for (const m of [ds.crests, ds.crestEras, ds.kits] as (Record<string, unknown> | undefined)[]) {
    if (m && r.id in m) { m[next] = m[r.id]; delete m[r.id]; }
  }
  for (const l of ds.legendsV2 ?? []) {
    if (l.club === r.id) l.club = next;
    for (const st of l.career ?? []) if (st.club === r.id) st.club = next;
  }
}

/** Gehört die ID zu den eingebauten Daten? (Dann nie ändern – Spielstände, Wappen, Trikots hängen daran.) */
export function isBuiltinId(std: Dataset, r: ClubRow): boolean {
  if (std.worldData?.[r.cc]?.clubs.some((c) => c.id === r.id)) return true;
  return startLists(std).some(([, l]) => l.some((c) => c.id === r.id));
}

/**
 * Startaufstellung 1975/76 (Deutschland/DDR) ändern: Verein in eine Startliga setzen (Felder werden in die Form
 * der Liga gebracht) oder herausnehmen (`null`). Die Saison 1975/76 der Weltdaten folgt, solange sie die
 * Startaufstellung abbildet (sonst gälte im Spiel eine andere Zusammensetzung als hier gezeigt).
 */
export function setStart(ds: Dataset, r: ClubRow, key: StartKey | null): void {
  const old = r.start;
  if (old?.key === key) return;
  const before = Object.fromEntries(startLists(ds).map(([k, l]) => [k, l.map((c) => c.id)])) as Record<StartKey, string[]>;
  const src: StartClub = old?.obj ?? {
    id: r.id, name: r.rc?.name ?? r.id, shortName: r.rc?.short, city: r.rc?.city ?? '',
    primary: r.rc?.colors.primary, secondary: r.rc?.colors.secondary,
    founded: r.rc?.founded, stadium: r.rc?.stadium, capacity: r.rc?.capacity,
  };
  if (old) { const l = ds.clubs[old.key] as unknown as StartClub[]; l.splice(l.indexOf(old.obj), 1); }
  if (key) {
    const obj = convertStart(src, key);
    (ds.clubs[key] as unknown as StartClub[]).push(obj);
    r.start = { key, obj };
  } else r.start = undefined;
  syncStartSeason(ds, before);
}

function convertStart(c: StartClub, key: StartKey): StartClub {
  const primary = c.primary ?? c.colors?.primary ?? '#1E56A0', secondary = c.secondary ?? c.colors?.secondary ?? '#FFFFFF';
  const short = c.shortName ?? c.short ?? c.name.slice(0, 3).toUpperCase();
  // Ansehen (1. Liga) und Stärke (übrige Ligen) liegen auf derselben Skala (≈ 40–90).
  const level = c.reputation ?? c.strength ?? (key === 'tier1' || key === 'ddrOberliga' ? 62 : 56);
  if (key === 'tier1') {
    return { id: c.id, name: c.name, shortName: short, city: c.city, founded: c.founded ?? 1900, primary, secondary,
      reputation: level, stadium: c.stadium ?? `Stadion ${c.city}`, capacity: c.capacity ?? 25000 };
  }
  if (key === 'secondNord' || key === 'secondSued') return { id: c.id, name: c.name, shortName: short, city: c.city, primary, secondary, strength: level };
  return { id: c.id, canonicalId: c.canonicalId ?? c.id, name: c.name, shortName: short, city: c.city, strength: level,
    colors: { primary, secondary }, tier: key === 'ddrOberliga' ? 101 : 102, group: 'nordost', ddr: true };
}

function syncStartSeason(ds: Dataset, before: Record<StartKey, string[]>): void {
  const same = (a: string[] | undefined, b: string[]) => !!a && a.length === b.length && b.every((id) => a.includes(id));
  for (const [cc, slots] of Object.entries(START_SLOTS)) {
    const row = ds.worldData?.[cc]?.seasons[1975];
    if (!row) continue;
    const known = new Set((ds.worldData?.[cc]?.clubs ?? []).map((c) => c.id));
    for (const s of slots) {
      if (!same(row[s.row], before[s.key].filter((id) => known.has(id)))) continue;
      // Reihenfolge der Saison (= Abschlusstabelle) bleibt; neue Vereine hinten.
      const now = (ds.clubs[s.key] as unknown as StartClub[]).map((c) => c.id).filter((id) => known.has(id));
      const keep = (row[s.row] ?? []).filter((id) => now.includes(id));
      const ids = [...keep, ...now.filter((id) => !keep.includes(id))];
      if (s.row === 't1') row.t1 = ids; else row[s.row] = ids;
    }
  }
}
