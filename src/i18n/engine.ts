// =============================================================================
// SPRACHSCHICHT – Übersetzungs-Kern (rein, ohne DOM; auch in Node-Tests nutzbar)
// =============================================================================
// Schlüssel ist der deutsche Originaltext („Quelltext als Schlüssel“, wie gettext):
// Deutsch bleibt im Code unverändert, jede weitere Sprache ist ein Wörterbuch
// Deutsch → Zielsprache (src/i18n/locales/<sprache>/*.json).
//
// Zwei Arten von Einträgen:
//  • fest:    "Spieltempo": "Match speed"
//  • Muster:  "{0} Spieler": "{0} players" – {0}, {1} … stehen für beliebigen Text
//             (Zahlen, Namen, weitere Textteile). Eingesetzte Teile werden ihrerseits
//             übersetzt, wenn das Wörterbuch sie kennt (z. B. Positionsnamen).
// Leerraum wird vor dem Nachschlagen zusammengefasst; führender/folgender Leerraum
// des Originals bleibt erhalten.
// =============================================================================

export type Dict = Record<string, string>;

interface Pattern { re: RegExp; out: string; lit: number; holes: number }

export interface Catalog {
  exact: Map<string, string>;
  /** Muster je Stichwort (längstes Wort des Musters, klein). */
  byWord: Map<string, Pattern[]>;
  /** Muster ohne Wort (nur Satzzeichen + Platzhalter), z. B. „{0} ({1})“. */
  generic: Pattern[];
  cache: Map<string, string | null>;
}

const HOLE = /\{(\d+)\}/g;
/** Lücken im Schlüssel: {0} … oder benannt wie in Datenvorlagen ({club}, {year}). */
const KEY_HOLE = /\{(\d+|[a-z][A-Za-z]*)\}/g;
const HAS_KEY_HOLE = /\{(\d+|[a-z][A-Za-z]*)\}/;
const WORD = /[A-Za-zÄÖÜäöüßÀ-ÿ]{3,}/g;
export const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function compile(key: string, out: string): Pattern | null {
  const parts = key.split(KEY_HOLE); // [lit, name, lit, name, lit …]
  let src = '^';
  let lit = 0;
  let holes = 0;
  const order: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) { src += esc(parts[i]); lit += parts[i].trim().length; }
    else { src += '(.+?)'; holes++; order.push(parts[i]); }
  }
  if (!holes) return null;
  // Ausgabe: {n}/{name} bezieht sich auf die gleichnamige Lücke im Schlüssel (nicht auf die Reihenfolge).
  const map = new Map<string, number>();
  order.forEach((n, i) => { if (!map.has(n)) map.set(n, i); });
  const o = out.replace(KEY_HOLE, (m, n) => (map.has(n) ? `{${map.get(n)}}` : m));
  return { re: new RegExp(src + '$', 's'), out: o, lit, holes };
}

export function buildCatalog(dicts: Dict[]): Catalog {
  const exact = new Map<string, string>();
  const byWord = new Map<string, Pattern[]>();
  const generic: Pattern[] = [];
  for (const d of dicts) {
    for (const [k0, v] of Object.entries(d)) {
      if (!v) continue;
      const k = norm(k0);
      if (!k) continue;
      if (!HAS_KEY_HOLE.test(k)) { exact.set(k, v); continue; }
      exact.set(k, v); // auch die Vorlage selbst (vor dem Einsetzen) wörtlich
      const p = compile(k, v);
      if (!p) continue;
      const words = k.replace(KEY_HOLE, ' ').match(WORD);
      if (!words) { if (p.holes <= 3) generic.push(p); continue; }
      const w = words.reduce((a, b) => (b.length > a.length ? b : a)).toLowerCase();
      const list = byWord.get(w) ?? [];
      list.push(p);
      byWord.set(w, list);
    }
  }
  for (const l of byWord.values()) l.sort((a, b) => b.lit - a.lit);
  generic.sort((a, b) => b.lit - a.lit);
  return { exact, byWord, generic, cache: new Map() };
}

// Namensteile, die klein geschrieben sein dürfen (von Beethoven, van der Berg …).
const PARTICLE = new Set(['von', 'van', 'der', 'den', 'des', 'del', 'della', 'dos', 'das', 'ter', 'ten', 'zu', 'bin', 'ibn', 'le', 'la', 'de', 'da', 'di', 'du', 'al', 'el']);
// Buchstaben aller Schriften zählen als Wortanfang (Šenk, Łukasz, Çelik sind Namen, kein Fließtext).
const LOWER_WORD = /(^|[^\p{L}])([a-zäöüß][a-zäöüßà-ÿ]{2,})/gu;

/** Unübersetzter eingesetzter Teil, der nach deutschem Fließtext aussieht (klein geschriebene Wörter)? */
// Englische Füllwörter in schon übersetzten Teilen (z. B. „Finishing and Vision“) sind kein Deutsch.
const EN_SMALL = new Set(['and', 'the', 'for', 'with', 'from', 'per', 'yrs', 'min', 'max', 'pts', 'not', 'now', 'all', 'one']);

function looksLikeProse(v: string): boolean {
  for (const m of v.matchAll(LOWER_WORD)) if (!PARTICLE.has(m[2]) && !EN_SMALL.has(m[2])) return true;
  return false;
}

/** Setzt die Lücken ein; null, wenn ein Teil deutscher Fließtext bliebe (dann passt das Muster nicht). */
function fill(p: Pattern, m: RegExpExecArray, c: Catalog, depth: number, needAny = false): string | null {
  let ok = true;
  let any = false;
  const out = p.out.replace(HOLE, (_, n) => {
    const v = m[Number(n) + 1] ?? '';
    const t = depth < 3 ? lookup(c, v, depth + 1) : null;
    if (t != null) { any = true; return t; }
    if (looksLikeProse(v)) ok = false;
    return v;
  });
  // Lücken, die im Ausgabetext fehlen, dürfen trotzdem keinen Fließtext verschlucken.
  if (ok) {
    for (let i = 1; i < m.length; i++) {
      if (!p.out.includes(`{${i - 1}}`) && looksLikeProse(m[i] ?? '') && lookup(c, m[i] ?? '', depth + 1) == null) { ok = false; break; }
    }
  }
  if (!ok || (needAny && !any)) return null;
  return out;
}

/** Übersetzt einen bereits normalisierten Text; null = unbekannt. */
function lookup(c: Catalog, n: string, depth: number): string | null {
  if (!n || !/[A-Za-zÄÖÜäöüß]/.test(n)) return null;
  const hit = c.exact.get(n);
  if (hit !== undefined) return hit;
  if (depth === 0) {
    const cached = c.cache.get(n);
    if (cached !== undefined) return cached;
  }
  let res: string | null = null;
  const words = n.match(WORD);
  if (words) {
    const seen = new Set<string>();
    let best: { p: Pattern; out: string } | null = null;
    for (const w0 of words) {
      const w = w0.toLowerCase();
      if (seen.has(w)) continue;
      seen.add(w);
      const list = c.byWord.get(w);
      if (!list) continue;
      for (const p of list) {
        if (best && p.lit <= best.p.lit) break;
        const m = p.re.exec(n);
        if (!m) continue;
        const out = fill(p, m, c, depth);
        if (out != null) { best = { p, out }; break; }
      }
    }
    if (best) res = best.out;
  }
  if (res == null && depth < 2) {
    for (const p of c.generic) {
      const m = p.re.exec(n);
      if (!m) continue;
      // Nur sinnvoll, wenn mindestens ein eingesetzter Teil übersetzt wird.
      const out = fill(p, m, c, depth, true);
      if (out != null) { res = out; break; }
    }
  }
  if (depth === 0) {
    if (c.cache.size > 50000) c.cache.clear();
    c.cache.set(n, res);
  }
  return res;
}

/** Übersetzt Text mit erhaltenem Leerraum am Rand; null = unbekannt. */
export function translateWith(c: Catalog, s: string): string | null {
  const n = norm(s);
  const r = lookup(c, n, 0);
  if (r == null) return null;
  const lead = /^\s*/.exec(s)![0];
  const trail = /\s*$/.exec(s)![0];
  return lead + r + trail;
}

/** Setzt Werte in {0}, {1} … ein. */
export function format(s: string, args: unknown[]): string {
  return args.length ? s.replace(HOLE, (m, n) => (Number(n) < args.length ? String(args[Number(n)]) : m)) : s;
}
