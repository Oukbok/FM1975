// =============================================================================
// DATENSATZ-DATEIEN AUF ENGLISCH (Wunsch Pascal 6.12.2026: „alle Dateien und Daten im Editor auf
// Englisch – nur die Oberfläche Deutsch; die Dateien wegen der Modderfreundlichkeit immer Englisch“).
// -----------------------------------------------------------------------------
// Im Spiel und im Editor bleibt der Datensatz in der inneren Form (deutsche Kennungen wie im Code).
// An der Dateigrenze übersetzt dieses Modul: `toFileForm` beim Schreiben (Datensatz-Datei,
// Starspieler-Datei, CSV), `fromFileForm` beim Lesen. Dateien ab `version: 2` sind englisch; ältere
// (Version 1, deutsche Kennungen) werden unverändert angenommen und so automatisch umgestellt.
// Übersetzt werden Feldnamen und feste Werte (Positionen, Spielertypen, Ethnien, Regionen,
// Persönlichkeit, Ländernamen als Kennung). IDs (Vereine, Spieler, Rollen …) bleiben, wie sie sind.
// Vollständige Tabellen: docs/specs/DATASET_SPEC.md › „Englisches Dateiformat“.
// =============================================================================
import { COUNTRY_BY_CC, COUNTRY_BY_KEY } from '../world/countries';

/** Version englischer Dateien (die innere Form bleibt Version 1). */
export const FILE_VERSION = 2;

type Map_ = Record<string, string>;
const invert = (m: Map_): Map_ => Object.fromEntries(Object.entries(m).map(([k, v]) => [v, k]));
const bi = (m: Map_) => ({ en: m, de: invert(m) });

export const POS = bi({ TW: 'GK', LIB: 'SW', IV: 'CB', RV: 'RB', LV: 'LB', DM: 'DM', ZM: 'CM', RM: 'RM', LM: 'LM', OM: 'AM', RA: 'RW', LA: 'LW', HS: 'SS', MS: 'ST' });
export const PLAYER_TYPE = bi({
  libero: 'sweeper', vorstopper: 'stopper', aussen: 'winger', abraeumer: 'ball_winner', regisseur: 'playmaker', antreiber: 'box_to_box',
  dribbler: 'dribbler', torjaeger: 'poacher', wandspieler: 'target_man', sprinter: 'sprinter', kuenstler: 'artist', reflex: 'shot_stopper', mitspielend: 'sweeper_keeper',
});
export const FACE = bi({
  mitteleuropa: 'central_europe', nordeuropa: 'northern_europe', suedeuropa: 'southern_europe', osteuropa: 'eastern_europe', balkan: 'balkans',
  tuerkei: 'turkey', nordafrika: 'north_africa', westafrika: 'west_africa', lateinamerika: 'latin_america', ostasien: 'east_asia',
});
export const PERSONA = bi({ loyalitaet: 'loyalty', geld: 'money', heimat: 'home', abenteuer: 'adventure', rampenlicht: 'spotlight', familie: 'family' });
export const LEAGUE_GROUP = bi({
  nord: 'north', sued: 'south', nordost: 'northeast', west: 'west', suedwest: 'southwest', bayern: 'bavaria', berlin: 'berlin',
  nordrhein: 'north_rhine', westfalen: 'westphalia', hessen: 'hesse', bawue: 'baden_wuerttemberg',
});
export const STAFF_GROUP = bi({ trainer: 'coaching' });
export const KIT_PATTERN = bi({ mittelstreifen: 'centre_stripe' });
export const CLUB_LISTS = bi({ tier1: 'tier1', secondNord: 'secondNorth', secondSued: 'secondSouth', ddrOberliga: 'gdrTier1', ddrLiga: 'gdrTier2' });

type Dir = 'en' | 'de';
const val = (m: { en: Map_; de: Map_ }, d: Dir, v: unknown) => (typeof v === 'string' ? m[d][v] ?? v : v);
const keys = (m: { en: Map_; de: Map_ }, d: Dir, o: unknown) =>
  (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).map(([k, x]) => [m[d][k] ?? k, x])) : o);
/** Land: innerer Schlüssel („Schottland“) ⇄ Code in der Datei („sco“). Unbekannte bleiben. */
const country = (d: Dir, v: unknown) => {
  if (typeof v !== 'string') return v;
  return d === 'en' ? COUNTRY_BY_KEY[v]?.cc ?? v : COUNTRY_BY_CC[v]?.key ?? v;
};

type O = Record<string, unknown>;
const isO = (v: unknown): v is O => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = (v: unknown): O[] => (Array.isArray(v) ? v.filter(isO) : []);

/** Ein Starspieler (Feld `legendsV2` bzw. Starspieler-Datei). */
export function legendForm(l: O, d: Dir): void {
  if (!isO(l)) return;
  if ('pos' in l) l.pos = val(POS, d, l.pos);
  if (Array.isArray(l.pos2)) l.pos2 = l.pos2.map((p) => val(POS, d, p));
  if ('type' in l) l.type = val(PLAYER_TYPE, d, l.type);
  if ('face' in l) l.face = val(FACE, d, l.face);
  if (isO(l.persona)) l.persona = keys(PERSONA, d, l.persona);
}
/** Spielerbilder/Fotos (`playerPhotos` bzw. Fotos der Starspieler-Datei). */
export function photoForm(p: O, d: Dir): void { if (isO(p) && 'face' in p) p.face = val(FACE, d, p.face); }

function convert(x: O, d: Dir): void {
  // Startvereine 1975/76: Listen umbenennen, Regionen der Vereine
  if (isO(x.clubs)) {
    const c = keys(CLUB_LISTS, d, x.clubs) as O;
    for (const list of Object.values(c)) for (const club of arr(list)) if ('group' in club) club.group = val(LEAGUE_GROUP, d, club.group);
    x.clubs = c;
  }
  // Trikots
  if (isO(x.kits)) for (const k of Object.values(x.kits)) if (isO(k)) for (const side of [k.home, k.away]) if (isO(side) && 'pattern' in side) side.pattern = val(KIT_PATTERN, d, side.pattern);
  // Ligasystem (Staffeln mit Region)
  if (isO(x.leagues)) {
    for (const t of arr(x.leagues.base)) if ('group' in t) t.group = val(LEAGUE_GROUP, d, t.group);
    for (const r of arr(x.leagues.reforms)) for (const t of arr(r.targetStructure)) if ('group' in t) t.group = val(LEAGUE_GROUP, d, t.group);
  }
  for (const s of arr(x.staff)) if ('group' in s) s.group = val(STAFF_GROUP, d, s.group);
  // Namen: Ethnie je Herkunft und Mischung je Stützjahr
  if (isO(x.names)) for (const o of arr(x.names.origins)) {
    if ('face' in o) o.face = val(FACE, d, o.face);
    if (Array.isArray(o.faceMix)) o.faceMix = o.faceMix.map((e) => (Array.isArray(e) ? [e[0], keys(FACE, d, e[1])] : e));
  }
  for (const l of arr(x.legendsV2)) legendForm(l, d);
  for (const p of arr(x.playerPhotos)) photoForm(p, d);
  // Europa: Länder als Code
  if (isO(x.europe)) {
    const e = x.europe;
    for (const c of arr(e.countries)) c.name = country(d, c.name);
    if (isO(e.trends)) e.trends = Object.fromEntries(Object.entries(e.trends).map(([k, v]) => [country(d, k) as string, v]));
    if (isO(e.levels)) e.levels = Object.fromEntries(Object.entries(e.levels).map(([k, v]) => [country(d, k) as string, v]));
    for (const c of arr(e.exclusions)) c.country = country(d, c.country);
    for (const c of arr(e.clubs)) c.country = country(d, c.country);
    for (const s of arr(e.splits)) {
      s.from = country(d, s.from);
      if ('renameRest' in s) s.renameRest = country(d, s.renameRest);
      for (const p of arr(s.parts)) p.name = country(d, p.name);
    }
  }
  // Wettbewerbe: Gipfelpokale je Land
  if (isO(x.competitions)) x.competitions = Object.fromEntries(Object.entries(x.competitions).map(([k, v]) => [k.startsWith('super:') ? `super:${country(d, k.slice(6))}` : k, v]));
  // Amateur-Pool (Regionen sind schon englisch); altes Feld poolTowns bleibt, wie es ist (upgrade.ts stellt um).
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Innere Form → englische Datei (Kopie). */
export function toFileForm<T>(ds: T): T {
  const x = clone(ds) as unknown as O;
  convert(x, 'en');
  x.version = FILE_VERSION;
  return x as unknown as T;
}

/** Datei → innere Form (in place). Version 1 = alte deutsche Datei, bleibt wie sie ist. */
export function fromFileForm<T>(file: T): T {
  const x = file as unknown as O;
  if (!isO(x) || typeof x.version !== 'number' || x.version < FILE_VERSION) return file;
  convert(x, 'de');
  x.version = 1;
  return file;
}
