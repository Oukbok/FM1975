// =============================================================================
// SUCHE IN DER KOPFLEISTE – Kern ohne Oberfläche und ohne Spielstand
// -----------------------------------------------------------------------------
// Normalisierung (tolerant: ohne Akzente/Umlaute, ü = u = ue, ß = ss, ø = o …),
// Trefferart je Schlüssel und Rangfolge:
//   3 = Name beginnt mit der Eingabe, 2 = ein Wort beginnt damit (Nachname,
//   Spitzname, „Kaynes“ → „Harvey Kaynesford“), 1 = enthält (ab 3 Zeichen).
// Mehrere Wörter: jedes Wort muss passen („har kay“). Innerhalb derselben Art
// zuerst Eigenes/Bekanntes (`boost`), dann kürzere Namen, dann alphabetisch.
// Index-Aufbau aus dem Spielstand: shell/search/searchIndex.ts; Oberfläche
// shell/search/SearchPanel.tsx. Test `npm run test:search`.
// =============================================================================

export type SearchKind = 'player' | 'club' | 'staff' | 'comp' | 'country' | 'page' | 'wiki';

/** Reihenfolge und Titel der Gruppen (Vorschau und „Alle Ergebnisse“). */
export const KIND_ORDER: SearchKind[] = ['player', 'club', 'staff', 'comp', 'country', 'page', 'wiki'];
export const KIND_TITLE: Record<SearchKind, string> = {
  player: 'Spieler', club: 'Vereine', staff: 'Trainer & Mitarbeiter', comp: 'Ligen & Wettbewerbe',
  country: 'Länder & Nationalteams', page: 'Seiten', wiki: 'Wiki',
};

/** Was ein Klick öffnet (Auswertung in shell/search/searchActions.ts). */
export type SearchTarget =
  | { t: 'player' }
  | { t: 'club' }
  | { t: 'country'; key: string }
  | { t: 'staff'; own: boolean; team: boolean }
  | { t: 'comp'; season: string; key: string; cc: string; start: 'league' | 'cup' | 'euro' }
  | { t: 'page'; screen: string; tab?: [string, string] }
  | { t: 'wiki' };

export interface SearchEntry {
  kind: SearchKind;
  id: string;
  /** Anzeigename (voll, nie gekürzt). */
  name: string;
  /** Zweite Angabe (Verein, Land, Bereich …). */
  sub: string;
  /** Eigenes/Bekanntes zuerst (0 … 9). */
  boost: number;
  /** Normalisierte Suchschlüssel (Name zuerst). */
  keys: string[];
  /** Anzeige: Wappen des Vereins (Spieler, Mitarbeiter, Verein selbst). */
  clubId?: string;
  /** Anzeige: Flaggen-Schlüssel (data/countryFlags.ts). */
  flag?: string;
  /** Anzeige: Gesicht eines Weltspielers (Gesichtsgruppe + Geburtsjahr). */
  face?: [string, number];
  pos?: string;
  age?: number;
  /** Symbol (Seiten: das Symbol des Menüpunkts). */
  icon?: string;
  /** Jugendspieler / eigene Person (Etikett). */
  tag?: string;
  target: SearchTarget;
}

export interface SearchHit { e: SearchEntry; score: number }
export interface SearchGroup { kind: SearchKind; hits: SearchHit[]; total: number; best: number }

const SPECIAL: Record<string, string> = { ß: 'ss', ø: 'o', æ: 'ae', œ: 'oe', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i', ĸ: 'k' };
const SPECIAL_RE = /[ßøæœłđðþıĸ]/g;

/**
 * Normalisierte Form: klein, ohne Akzente, nur a–z/0–9, Wörter durch genau ein Leerzeichen.
 * `umlautE`: ä/ö/ü → ae/oe/ue (zweite Fassung für „Mueller“).
 */
export function fold(s: string, umlautE = false): string {
  let t = s.toLowerCase();
  if (/^[a-z0-9 ]*$/.test(t)) return t.replace(/ +/g, ' ').trim(); // schneller Weg für reine ASCII-Namen
  if (umlautE) t = t.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  t = t.replace(SPECIAL_RE, (c) => SPECIAL[c] ?? c).normalize('NFD').replace(/[̀-ͯ]/g, '');
  return t.replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Schlüssel eines Namens: Grundform + Umlaut-Fassung (nur wenn verschieden). */
export function keysOf(...names: (string | undefined | null)[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < names.length; i++) {
    const n = names[i];
    if (!n || names.indexOf(n) < i) continue;
    const a = fold(n);
    if (a && !out.includes(a)) out.push(a);
    if (/[äöüÄÖÜ]/.test(n)) { const b = fold(n, true); if (b && !out.includes(b)) out.push(b); }
  }
  return out;
}

/** Trefferart eines Schlüssels (0 = kein Treffer). `q` und `toks` sind normalisiert. */
export function matchRank(key: string, q: string, toks: string[]): number {
  if (key.startsWith(q)) return 3;
  if (toks.length === 1) {
    if (key.includes(' ' + q)) return 2;
    return q.length >= 3 && key.includes(q) ? 1 : 0;
  }
  let words = true;
  for (const t of toks) {
    if (key.startsWith(t) || key.includes(' ' + t)) continue;
    words = false;
    if (t.length < 3 || !key.includes(t)) return 0;
  }
  return words ? 2 : 1;
}

/** Bester Rang über alle Schlüssel eines Eintrags. */
export function entryRank(e: SearchEntry, q: string, toks: string[]): number {
  let best = 0;
  for (const k of e.keys) {
    const r = matchRank(k, q, toks);
    if (r > best) { best = r; if (r === 3) break; }
  }
  return best;
}

/** Gesamtwert: Trefferart vor Bekanntheit vor Namenslänge. */
export const scoreOf = (rank: number, e: SearchEntry) => rank * 1000 + e.boost * 60 - Math.min(50, e.name.length);

export interface SearchResult {
  query: string;
  groups: SearchGroup[];
  total: number;
  /** Rechenzeit in ms. */
  ms: number;
}

// Schneller Weg: je Eintrag EINE Zeichenkette aller Schlüssel ("\u0001schlüssel1\u0001schlüssel2"),
// damit jede Prüfung ein einziges includes() ist; dazu die Treffer der letzten Eingabe – tippt man
// weiter (gleicher Anfang, ab 3 Zeichen), wird nur noch unter diesen gesucht.
const SEP = '\u0001';
const hayCache = new WeakMap<SearchEntry[], string[]>();
let last: { entries: SearchEntry[]; q: string; idx: number[] } | null = null;
/** Schlüssel vorab verbinden (beim Bau des Index, damit der erste Tastendruck nicht zahlt). */
export function haysOf(entries: SearchEntry[]): string[] {
  let h = hayCache.get(entries);
  if (!h) { h = entries.map((e) => SEP + e.keys.join(SEP)); hayCache.set(entries, h); }
  return h;
}
/** Trefferart über die verbundene Zeichenkette (gleiches Ergebnis wie `entryRank`). */
function hayRank(h: string, q: string, toks: string[]): number {
  if (h.includes(SEP + q)) return 3;
  if (toks.length === 1) {
    if (h.includes(' ' + q)) return 2;
    return q.length >= 3 && h.includes(q) ? 1 : 0;
  }
  let words = true;
  for (const t of toks) {
    if (h.includes(SEP + t) || h.includes(' ' + t)) continue;
    words = false;
    if (t.length < 3 || !h.includes(t)) return 0;
  }
  // Wortanfänge über verschiedene Schlüssel verteilt zählen nicht als „alle Wörter in einem Namen“ –
  // genauer Vergleich je Schlüssel (selten, nur bei mehreren Wörtern).
  return words ? 2 : 1;
}

/** Durchsucht die Einträge; je Gruppe höchstens `cap` Treffer (sortiert), `total` zählt alle. */
export function runSearch(entries: SearchEntry[], raw: string, cap = 5): SearchResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const q = fold(raw);
  const groups = new Map<SearchKind, SearchGroup>();
  let total = 0;
  if (q) {
    const toks = q.split(' ');
    const hays = haysOf(entries);
    const narrow = last && last.entries === entries && last.q.length >= 3 && q.startsWith(last.q) ? last.idx : null;
    const idx: number[] = [];
    const n = narrow ? narrow.length : entries.length;
    for (let j = 0; j < n; j++) {
      const i = narrow ? narrow[j] : j;
      let r = hayRank(hays[i], q, toks);
      if (!r) continue;
      const e = entries[i];
      if (toks.length > 1) { r = entryRank(e, q, toks); if (!r) continue; }
      idx.push(i);
      total++;
      const s = scoreOf(r, e);
      let gr = groups.get(e.kind);
      if (!gr) groups.set(e.kind, gr = { kind: e.kind, hits: [], total: 0, best: 0 });
      gr.total++;
      if (s > gr.best) gr.best = s;
      const h = gr.hits;
      // Bestenliste der Länge `cap` (Einfügen sortiert, Name als Gleichstand-Regel)
      if (h.length >= cap && !better(s, e, h[h.length - 1])) continue;
      let k = h.length;
      while (k > 0 && better(s, e, h[k - 1])) k--;
      h.splice(k, 0, { e, score: s });
      if (h.length > cap) h.pop();
    }
    last = { entries, q, idx };
  }
  // Gruppen: beste Trefferart zuerst (bei gleicher Art feste Reihenfolge); Wiki-Artikel nie vor
  // Treffern aus der Spielwelt mit Wortanfang (sie erklären nur).
  const lvl = (gr: SearchGroup) => Math.min(Math.floor(gr.best / 1000), gr.kind === 'wiki' ? 1 : 3);
  const list = [...groups.values()].sort((a, b) => lvl(b) - lvl(a) || KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return { query: raw, groups: list, total, ms: t1 - t0 };
}

/** Zwischenspeicher der letzten Eingabe leeren (game/resetModuleState.ts). */
export function resetSearchCache(): void { last = null; }

function better(s: number, e: SearchEntry, h: SearchHit): boolean {
  // Gleichstand: einfacher Zeichenvergleich (localeCompare wäre bei tausenden Treffern zu langsam).
  return s > h.score || (s === h.score && e.name < h.e.name);
}

// -----------------------------------------------------------------------------
// Zuletzt gesucht (localStorage, je Spielstand)
// -----------------------------------------------------------------------------
export interface RecentItem { kind: SearchKind; id: string; name: string }
const RECENT_MAX = 8;
const recentKey = (save: string) => `fm_search_recent:${save}`;

export function loadRecent(save: string): RecentItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(recentKey(save)) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === 'string' && typeof x.kind === 'string').slice(0, RECENT_MAX) : [];
  } catch { return []; }
}
export function pushRecent(save: string, e: Pick<SearchEntry, 'kind' | 'id' | 'name'>): RecentItem[] {
  const list = [{ kind: e.kind, id: e.id, name: e.name }, ...loadRecent(save).filter((x) => !(x.kind === e.kind && x.id === e.id))].slice(0, RECENT_MAX);
  try { localStorage.setItem(recentKey(save), JSON.stringify(list)); } catch { /* voll/gesperrt: ohne Verlauf */ }
  return list;
}
export function clearRecent(save: string): void {
  try { localStorage.removeItem(recentKey(save)); } catch { /* egal */ }
}
