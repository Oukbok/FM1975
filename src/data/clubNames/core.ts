// =============================================================================
// Vereinsnamen in Landessprache – Grundbausteine (Zerlegung des deutschen Spielnamens,
// Farb-IDs, Auswahlhilfen). Spielnamen in den Stammdaten bleiben „Stadt + Farbe“ auf Deutsch;
// data/clubNames/index.ts macht daraus den Namen, den der Verein in seiner Heimat trägt.
// =============================================================================

export type Colour =
  | 'red' | 'blue' | 'green' | 'yellow' | 'white' | 'black' | 'violet' | 'lilac' | 'orange' | 'sky' | 'claret'
  | 'crimson' | 'garnet' | 'gold' | 'silver' | 'grey' | 'brown' | 'pink' | 'cream' | 'navy' | 'teal';

export const COLOUR_DE: Record<string, Colour> = {
  Rot: 'red', Blau: 'blue', 'Grün': 'green', Gelb: 'yellow', 'Weiß': 'white', Schwarz: 'black', Violett: 'violet', Lila: 'lilac',
  Orange: 'orange', Himmelblau: 'sky', Weinrot: 'claret', Dunkelrot: 'crimson', Granat: 'garnet', Gold: 'gold', Silber: 'silver',
  Grau: 'grey', Braun: 'brown', Rosa: 'pink', Creme: 'cream', Dunkelblau: 'navy', 'Türkis': 'teal',
};

export type Dir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | 'c';
const DIR_DE: Record<string, Dir> = {
  Nord: 'n', 'Süd': 's', Ost: 'e', West: 'w', Nordost: 'ne', Nordwest: 'nw', 'Südost': 'se', 'Südwest': 'sw', Mitte: 'c',
  Noord: 'n', Zuid: 's', Oost: 'e',
};

export interface Parts {
  /** Ort (deutsche Form, noch nicht übersetzt). */
  city: string;
  /** Farben in Reihenfolge, null = nur Ort. */
  spec: Colour[] | null;
  dir?: Dir;
  /** Stadtteil/Vorort statt der Stadt („Belgrad Čukarica“ → Čukarica). */
  district?: string;
  univ?: boolean;
  /** „Stadt“ als Zusatz („Murcia Stadt“). */
  town?: boolean;
  reserve?: boolean;
}

/** Zerlegt einen deutschen Spielnamen („Mailand Rot-Schwarz“, „London Nord“, „Madrid Weiß II“). */
export function parseName(name: string, city?: string): Parts {
  const toks = name.trim().split(/\s+/);
  let reserve = false;
  if (toks.length > 1 && toks[toks.length - 1] === 'II') { toks.pop(); reserve = true; }
  let spec: Colour[] | null = null;
  const last = toks[toks.length - 1];
  if (toks.length > 1 && last.split('-').every((p) => COLOUR_DE[p])) { spec = last.split('-').map((p) => COLOUR_DE[p]); toks.pop(); }
  const base = toks.join(' ');
  const out: Parts = { city: base, spec, reserve };
  let qual = '';
  if (city && base === city) {
    // Nur Ort – Orte mit Himmelsrichtung („Neapel-Ost“, „Lüttich-Nord“) dennoch zerlegen.
    const m = base.match(/^(.+?)[ -](Nord|Süd|Ost|West|Nordost|Nordwest|Südost|Südwest)$/);
    if (m) { out.city = m[1]; qual = m[2]; }
  }
  else if (city && (base.startsWith(city + ' ') || base.startsWith(city + '-'))) { out.city = city; qual = base.slice(city.length + 1); }
  else {
    const m = base.match(/^(.+?)(?:[ -](Nord|Süd|Ost|West|Nordost|Nordwest|Südost|Südwest|Mitte|Noord|Zuid|Oost)| (Stadt|Universität))$/);
    if (m) { out.city = m[1]; qual = m[2] ?? m[3]; }
  }
  if (qual) {
    if (DIR_DE[qual]) out.dir = DIR_DE[qual];
    else if (qual === 'Universität') out.univ = true;
    else if (qual === 'Stadt') out.town = true;
    else out.district = qual;
  }
  return out;
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const pick = <T,>(list: readonly T[], n: number): T => list[((n % list.length) + list.length) % list.length];

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** Ausweichstufe v: Schrittweite teilerfremd zur Listenlänge, damit jede Form einmal drankommt. */
export const pickV = <T,>(list: readonly T[], n: number, v: number, k: number): T => {
  const step = [k, 7, 5, 3, 1].find((s) => gcd(s, list.length) === 1) ?? 1;
  return pick(list, n + v * step);
};

/** Feste Reihenfolge der Farbangaben: verschiedene Farben einer Stadt bekommen verschiedene Wörter. */
const SPEC_ORDER = [
  'red', 'blue', 'green', 'yellow', 'white', 'black', 'violet', 'orange', 'sky', 'claret', 'red-white', 'blue-white',
  'green-white', 'black-white', 'red-black', 'blue-yellow', 'yellow-green', 'red-blue', 'black-yellow', 'green-red', 'blue-red',
  'yellow-black', 'yellow-blue', 'red-yellow', 'white-blue', 'red-green', 'blue-black', 'yellow-red', 'black-red', 'white-red',
  'green-black', 'lilac', 'garnet', 'gold', 'pink', 'crimson', 'cream', 'navy', 'silver', 'grey', 'brown', 'teal',
];
export function specOrd(spec: Colour[]): number {
  const k = spec.join('-');
  const i = SPEC_ORDER.indexOf(k);
  return i >= 0 ? i : SPEC_ORDER.length + (hash(k) % 40);
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const fill = (pat: string, map: Record<string, string>) => pat.replace(/\{(\w+)\}/g, (_, k) => map[k] ?? '').replace(/\s+/g, ' ').trim();

/** Sprachprofil: baut den Heimatnamen aus Ort (schon in Landesform) und Farben. */
export interface Profile {
  /** Verein nur mit Ortsnamen. h = Streuwert des Orts, v = Ausweichstufe bei Doppelung. */
  plain(c: string, h: number, v: number): string;
  /** Verein mit Farben. */
  colour(c: string, spec: Colour[], h: number, v: number): string;
  /** Himmelsrichtung am Ort („Nord“ → „North London“ bzw. „Milano Nord“). */
  dir?: Partial<Record<Dir, string>>;
  dirBefore?: boolean;
  /** Universitätsverein, {C} = Ort. */
  univ?: string;
  /** „Stadt“-Zusatz, {C} = Ort. */
  town?: string;
  /** Zweite Mannschaft. */
  reserve?: string;
  /** Ort für den Namen umformen (Genitiv, Adjektiv …). */
  form?(c: string): string;
}

/** Profil „Wort + Ort“ (Gesellschafts-/Vereinswörter wie Torpedo, Hapoel, Shahrdari). */
export function wordProfile(words: readonly string[], opts: { pat?: string; colourWords?: Partial<Record<string, string>>; form?: (c: string) => string; extra?: Partial<Profile> } = {}): Profile {
  const pat = opts.pat ?? '{W} {C}';
  const apply = (w: string, c0: string) => {
    const c = opts.form ? opts.form(c0) : c0;
    return w.includes('{') ? fill(w, { C: c, D: deOf(c) }) : fill(pat, { W: w, C: c });
  };
  return {
    plain: (c, h, v) => apply(pickV(words, h, v, 3), c),
    colour: (c, spec, h, v) => {
      const own = opts.colourWords?.[spec.join('-')];
      if (own && v === 0) return apply(own, c);
      return apply(pickV(words, h + 1 + specOrd(spec), v, 3), c);
    },
    form: opts.form,
    ...opts.extra,
  };
}

/** Französisch „de“ mit Elision und Artikel („d’Ajaccio“, „du Havre“). */
export function deOf(c: string): string {
  if (/^Le /.test(c)) return 'du ' + c.slice(3);
  if (/^Les /.test(c)) return 'des ' + c.slice(4);
  if (/^[AEIOUÉÈÊÂÎÔaeiouéè]/.test(c)) return 'd’' + c;
  return 'de ' + c;
}

// --- Abgleich mit echten Vereinsnamen (nur als Prüfsumme, keine echten Namen im Spiel) ----------
const SIG_STOP = new Set(['fc', 'cf', 'sc', 'club', 'de', 'del', 'da', 'do', 'du', 'd', 'the', 'football', 'futbol', 'calcio', 'afc', 'sv',
  'fk', 'ssd', 'ssc', 'cp', 'sad', 'acf', 'real', 'royal', 'k', 'r', 'de la', 'la', 'le', 'il', 'al', 'el', 'and', 'et', 'y', 'e']);
const SIG_ABBR: Record<string, string> = { rc: 'racing club', rcd: 'racing club', cs: 'club sportif', utd: 'united' };
/** Kennung eines Vereinsnamens unabhängig von Schreibweise, Reihenfolge und Füllwörtern (FC, Club, de …). */
export function nameSig(s: string): number {
  const toks = s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'`.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
    .split(' ').flatMap((t) => (SIG_ABBR[t] ? SIG_ABBR[t].split(' ') : [t])).filter((t) => t && !SIG_STOP.has(t) && !/^\d+$/.test(t));
  return toks.length ? hash([...new Set(toks)].sort().join(' ')) : 0;
}
