// =============================================================================
// VEREINSNAMEN IN LANDESSPRACHE (Wunsch Pascal 12/2026: „Vereine müssen so heißen, wie sie in
// ihrer Heimat heißen“ – auch damit KI-Wappen passen). Die Stammdaten behalten den deutschen
// Spielnamen „Stadt + Farbe“; hier entsteht daraus der Heimatname: Ort in Landesform
// (cities.ts), Farben mit der Grammatik der Sprache, landestypische Vereinsform (AC, CD, KV,
// IF, Torpedo, Hapoel, Al-…). Die Namen bleiben erfunden (Prüfung `npm run test:realnames`).
// Deutschland/DDR/Österreich/Liechtenstein und die deutsche Schweiz bleiben unverändert.
// Je Land nie zweimal derselbe Name: feste Vereine (Weltdaten, Kontinente) werden in fester
// Reihenfolge eingetragen, später erfundene Vereine weichen auf die nächste Form aus.
// =============================================================================
import { COUNTRY_INFO } from '../countryFlags';
import { COUNTRY_BY_KEY } from '../world/countries';
import { localCity } from './cities';
import { deOf, fill, hash, nameSig, parseName, type Profile } from './core';
import { BLOCKED_SIGS } from './blocked';
import { AR_P, FA_P, ID_P, JA_P, KO_N_P, MAG_P, VI_P, ZH_P } from './world';
import { CA, ES, ES_AM, FR, FR_AF, FR_BE, IT, NL, NL_BE, PT, PT_BR } from './romance';
import { DA_P, EN_MT, EN_UK, EN_WORLD, FI_P, FO_P, IS_P, NO_P, PL_P, SV_P } from './north';
import {
  AZ_P, BE_P, BG_P, BS_P, CS_P, EL_P, ET_P, HE_P, HR_P, HU_P, HY_P, KA_P, KK_P, KY_P, LT_P, LV_P, MK_P, MN_P, MO_P, RO_P, RU_P, SK_P, SL_P,
  SQ_P, SR_P, TG_P, TK_P, TR_P, UK_P, UZ_P,
} from './east';
import { OVERRIDES } from './overrides';

const GERMAN = new Set(['ger', 'gdr', 'aut', 'lie']);
const BY_CC: Record<string, Profile> = {
  ita: IT, smr: IT, esp: ES, and: CA, por: PT, ang: PT, moz: PT, cpv: PT, gnb: PT, stp: PT, tls: PT, mac: PT, bra: PT_BR,
  fra: FR, mon: FR, lux: FR, ned: NL, sur: NL, aru: NL, cuw: NL, ant: NL,
  eng: EN_UK, sco: EN_UK, wal: EN_UK, nir: EN_UK, irl: EN_UK, sin: EN_UK, hkg: EN_UK, gib: EN_UK, mlt: EN_MT,
  swe: SV_P, nor: NO_P, den: DA_P, isl: IS_P, fro: FO_P, fin: FI_P, pol: PL_P, cze: CS_P, svk: SK_P,
  srb: SR_P, mne: SR_P, cro: HR_P, bih: BS_P, svn: SL_P, mkd: MK_P, bul: BG_P, rus: RU_P, urs: RU_P, ukr: UK_P, blr: BE_P,
  kaz: KK_P, kgz: KY_P, tjk: TG_P, tkm: TK_P, uzb: UZ_P, mng: MN_P, geo: KA_P, arm: HY_P, aze: AZ_P,
  rou: RO_P, mda: MO_P, hun: HU_P, gre: EL_P, cyp: EL_P, tur: TR_P, alb: SQ_P, kos: SQ_P, ltu: LT_P, lva: LV_P, est: ET_P, isr: HE_P,
  irn: FA_P, afg: FA_P, jpn: JA_P, chn: ZH_P, tpe: ZH_P, vie: VI_P, idn: ID_P, prk: KO_N_P,
  alg: MAG_P, mar: MAG_P, tun: MAG_P, mtn: MAG_P,
};
for (const cc of 'arg uru col chi par ecu per bol ven mex crc hon gua slv nca pan cub dom pur eqg'.split(' ')) BY_CC[cc] = ES_AM;
for (const cc of 'sen civ cmr cod cgo gab mli bfa nig gui ben tog cta cha mad com dji bdi rwa hai ncl tah sey mri'.split(' ')) BY_CC[cc] = FR_AF;
for (const cc of 'egy ksa uae qat kuw bhr oma jor lib syr irq yem yar ymd ple sud lby'.split(' ')) BY_CC[cc] = AR_P;

// Mehrsprachige Länder: nach Ort (deutsche Form wie in den Stammdaten).
const SUI_FR = new Set(['Genf', 'Lausanne', 'Neuenburg', 'Sitten', 'Vevey', 'Yverdon', 'Yverdon-les-Bains', 'La Chaux-de-Fonds', 'Chêne-Bourg', 'Freiburg', 'Delémont', 'Bulle', 'Nyon', 'Montreux', 'Carouge', 'Étoile-Carouge', 'Meyrin']);
const SUI_IT = new Set(['Lugano', 'Bellinzona', 'Chiasso', 'Locarno', 'Mendrisio']);
const BEL_FR = new Set(['Arlon', 'Ath', 'Boussu', 'Charleroi', 'Châtelet', 'Dinant', 'Fleurus', 'Huy', 'La Louvière', 'Lüttich', 'Montegnée', 'Mons', 'Bergen',
  'Mouscron', 'Namur', 'Nivelles', 'Saint-Gilles', 'Saint-Nicolas', 'Seraing', 'Soignies', 'Tilleur', 'Tournai', 'Tubize', 'Verviers', 'Virton', 'Visé',
  'Waremme', 'Wavre', 'Brüssel', 'Tilleur', 'La Louvière', 'Liège']);
const TCH_SK = new Set(['Banská Bystrica', 'Bratislava', 'Dunajská Streda', 'Košice', 'Nitra', 'Prešov', 'Trnava', 'Žilina', 'Trenčín', 'Dubnica', 'Michalovce', 'Ružomberok']);
const YUG: Record<string, Profile> = { Ljubljana: SL_P, Maribor: SL_P, Skopje: MK_P, Zagreb: HR_P, Split: HR_P, Rijeka: HR_P, Osijek: HR_P, 'Šibenik': HR_P,
  Vinkovci: HR_P, Sarajevo: BS_P, Tuzla: BS_P, Mostar: BS_P, Zenica: BS_P, 'Banja Luka': BS_P, Bugojno: BS_P };
const CAN_FR = new Set(['Montréal', 'Québec', 'Trois-Rivières']);

/** Sprachprofil eines Vereins; null = Name bleibt (deutschsprachig). */
export function profileFor(cc: string, city: string): Profile | null {
  if (!cc || GERMAN.has(cc)) return null;
  if (cc === 'sui') return SUI_FR.has(city) ? FR : SUI_IT.has(city) ? IT : null;
  if (cc === 'bel') return city === 'Eupen' ? null : BEL_FR.has(city) ? FR_BE : NL_BE;
  if (cc === 'tch') return TCH_SK.has(city) ? SK_P : CS_P;
  if (cc === 'yug') return YUG[city] ?? SR_P;
  if (cc === 'can' && CAN_FR.has(city)) return FR;
  return BY_CC[cc] ?? EN_WORLD;
}

/** Landeskürzel (klein) aus dem Länderschlüssel eines Vereins („Spanien“ → 'esp'). */
export function ccOfCountry(key: string): string {
  if (key === 'Deutschland') return 'ger';
  if (key === 'DDR') return 'gdr';
  const w = COUNTRY_BY_KEY[key];
  if (w) return w.cc;
  const i = COUNTRY_INFO[key];
  return i ? i.code.toLowerCase() : '';
}

/**
 * Heimatname eines deutschen Spielnamens (ohne Rücksicht auf Doppelungen). v = Ausweichstufe.
 * Formen, die einem echten Verein entsprächen (blocked.ts), werden übersprungen.
 */
export function localClubName(cc: string, name: string, city?: string, v = 0): string {
  let out = rawName(cc, name, city, v);
  for (let k = v + 1; k < v + 40 && BLOCKED_SIGS.has(nameSig(out)); k++) out = rawName(cc, name, city, k);
  return out;
}

function rawName(cc: string, name: string, city: string | undefined, v: number): string {
  const p = parseName(name, city);
  const prof = profileFor(cc, city ?? p.city);
  if (!prof) return name;
  const ov = OVERRIDES[`${cc}|${name}`];
  if (ov && v === 0) return ov;
  let c = localCity(cc, p.district ?? p.city);
  if (p.dir) {
    const d = prof.dir?.[p.dir] ?? { n: 'Nord', s: 'Sud', e: 'Est', w: 'West', ne: 'Nord-Est', nw: 'Nord-West', se: 'Sud-Est', sw: 'Sud-West', c: 'Centro' }[p.dir];
    c = prof.dirBefore ? (d.endsWith('-') ? `${d}${c}` : `${d} ${c}`) : `${c} ${d}`;
  }
  const h = hash(cc + '|' + c);
  let out: string;
  if (p.univ && v === 0) out = fill(prof.univ ?? '{C} University', { C: c, D: deOf(c) });
  else if (p.town && v === 0) out = fill(prof.town ?? '{C} City', { C: c, D: deOf(c) });
  else out = p.spec ? prof.colour(c, p.spec, h, v) : prof.plain(c, h, v + (p.univ || p.town ? 1 : 0));
  if (p.reserve) out = fill(prof.reserve ?? '{N} II', { N: out });
  return out;
}

// --- Feste Vereine je Land: einmal in fester Reihenfolge eintragen -----------------------------
type Source = (cc: string) => [name: string, city: string | undefined][];
const sources: { s: Source; prio: number }[] = [];
const tables = new Map<string, { map: Map<string, string>; taken: Set<string> }>();

/**
 * Quelle fester Vereine anmelden. `prio` legt den Vorrang bei Doppelungen fest (kleiner = zuerst,
 * unabhängig von der Ladereihenfolge der Module): 1 Weltdaten, 2 Kontinente, 3 Städtevereine.
 */
export function addClubNameSource(s: Source, prio: number): void {
  sources.push({ s, prio });
  sources.sort((a, b) => a.prio - b.prio);
  tables.clear();
}

/** Zwischenspeicher leeren (Stammdaten geändert). */
export function resetClubNames(): void { tables.clear(); }

function resolve(cc: string, name: string, city: string | undefined, taken: Set<string>, map: Map<string, string>): string {
  const hit = map.get(name);
  if (hit) return hit;
  let out: string;
  const m = name.match(/^(.*) II$/);
  const prof = profileFor(cc, city ?? parseName(name).city);
  if (!prof) out = name;
  else if (m) out = fill(prof.reserve ?? '{N} II', { N: resolve(cc, m[1], city, taken, map) });
  else out = firstFree(cc, name, city, (n) => taken.has(n));
  map.set(name, out);
  taken.add(out);
  return out;
}

function table(cc: string) {
  let t = tables.get(cc);
  if (!t) {
    t = { map: new Map(), taken: new Set() };
    tables.set(cc, t);
    for (const { s } of sources) for (const [n, c] of s(cc)) resolve(cc, n, c, t.taken, t.map);
  }
  return t;
}

/** Heimatname eines festen Vereins (Weltdaten/Kontinente) bzw. eines Vereins mit bekanntem deutschem Namen. */
export function clubName(cc: string, name: string, city?: string): string {
  const t = table(cc);
  return t.map.get(name) ?? resolve(cc, name, city, t.taken, t.map);
}

/**
 * Heimatname für einen neu erfundenen Verein: weicht Namen in `taken` (z. B. die Vereine des Landes im
 * Spielstand) und allen festen Vereinen des Landes aus.
 */
export function freshClubName(cc: string, name: string, city: string | undefined, taken: Set<string>): string {
  const t = table(cc);
  const own = t.map.get(name);
  if (own && !taken.has(own)) return own;
  return firstFree(cc, name, city, (n) => taken.has(n) || t.taken.has(n));
}

/**
 * Erste freie Form: erst die Ausweichstufen des Namens, dann (große Städte mit vielen Vereinen)
 * dieselbe Stadt mit anderen Farben, zuletzt ein Gründungsjahr.
 */
const DE_COLOURS = ['Rot', 'Blau', 'Grün', 'Gelb', 'Weiß', 'Schwarz', 'Violett', 'Orange', 'Himmelblau', 'Weinrot', 'Granat', 'Gold',
  'Rot-Weiß', 'Blau-Weiß', 'Grün-Weiß', 'Schwarz-Weiß', 'Rot-Schwarz', 'Blau-Gelb', 'Gelb-Schwarz', 'Rot-Blau', 'Grün-Gelb', 'Blau-Schwarz'];
function firstFree(cc: string, name: string, city: string | undefined, used: (n: string) => boolean): string {
  for (let v = 0; v < 40; v++) { const n = localClubName(cc, name, city, v); if (!used(n)) return n; }
  const p = parseName(name, city);
  const stem = p.spec ? name.replace(/ \S+$/, '') : name;
  for (let v = 0; v < 4; v++) for (const col of DE_COLOURS) {
    const n = localClubName(cc, `${stem} ${col}`, city, v);
    if (!used(n)) return n;
  }
  // Zuletzt ein Gründungsjahr wie bei vielen echten Vereinen („… 1919“) statt „… 2“.
  const base = localClubName(cc, name, city, 0);
  for (let k = 0; k < 200; k++) {
    const b = localClubName(cc, name, city, k);
    const n = `${b} ${1898 + ((hash(b) + k * 7) % 70)}`;
    if (!used(n)) return n;
  }
  let k = 2;
  while (used(`${base} ${k}`)) k++;
  return `${base} ${k}`;
}

/** Heimatname eines festen Vereins nach seinem deutschen Stammnamen; undefined = kein fester Verein. */
export function knownClubName(cc: string, name: string): string | undefined {
  return table(cc).map.get(name);
}

/** Trägt ein fester Verein des Landes (Weltdaten, Kontinente, Städtevereine) diesen Heimatnamen? */
export function staticClubNameTaken(cc: string, name: string): boolean {
  return table(cc).taken.has(name);
}

/**
 * Ist der Name noch der alte deutsche Spielname (Stadt, Stadt + deutsche Farbe/Himmelsrichtung, „II“)?
 * Mit Ort genau: der Name muss mit dem deutschen Ort beginnen. Für die Umstellung alter Spielstände.
 */
const DE_TAIL = /^(?:[ -](?:Nord|Süd|Ost|West|Nordost|Nordwest|Südost|Südwest|Mitte))?(?: (?:Stadt|Universität))?(?: (?:Rot|Blau|Grün|Gelb|Weiß|Schwarz|Violett|Lila|Orange|Himmelblau|Hellblau|Dunkelblau|Weinrot|Granat|Gold|Rosa|Creme|Dunkelrot|Braun|Grau|Silber|Türkis)(?:-(?:Rot|Blau|Grün|Gelb|Weiß|Schwarz|Violett|Lila|Orange|Himmelblau|Hellblau|Dunkelblau|Weinrot|Granat|Gold|Rosa|Creme|Dunkelrot|Braun|Grau|Silber|Türkis))*)?(?: II)?$/;
export function looksGerman(name: string, city?: string): boolean {
  if (city) return name.startsWith(city) && DE_TAIL.test(name.slice(city.length));
  return / (Rot|Blau|Grün|Gelb|Weiß|Schwarz|Violett|Lila|Orange|Himmelblau|Weinrot|Granat|Gold|Rosa|Creme|Dunkelrot)(-[A-ZÄÖÜ][a-zäöüß]+)*( II)?$/.test(name)
    || / (Nord|Süd|Ost|West|Südost|Südwest|Universität|Stadt)$/.test(name);
}
