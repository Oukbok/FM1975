// =============================================================================
// Sprache der Inhalte im Editor (Wunsch Pascal 12.12.2026: Datensatz in jeder Sprache anzeigen
// und bearbeiten). Texte des Datensatzes (Chronik, Ligen, Reformen, Einrichtungen …) stehen in
// der Grundsprache (`meta.lang`, Standard `de`) in den Feldern selbst; Fassungen in anderen
// Sprachen liegen in `ds.i18n[<sprache>][<Grundtext>]`. Die Sprache der Inhalte ist frei wählbar,
// auch Sprachen, die das Spiel selbst noch nicht anbietet (beliebiges Kürzel nach BCP 47).
// =============================================================================
import { useSyncExternalStore } from 'react';
import type { Dataset } from '../data/dataset/schema';
import { builtinFor, getLang, LANGUAGES, setContentTexts } from '../i18n';

const KEY = 'fm1975.editor.contentLang';
let ds: Dataset | null = null;
let lang: string | null = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
let builtin: (t: string) => string | null = () => null;
let builtinOf = '';
let ver = 0;
const subs = new Set<() => void>();
const emit = () => { ver++; subs.forEach((f) => f()); };
let pushTimer: number | undefined;

/** Texte des Datensatzes über die Wörterbücher des Spiels legen (Listen/Titel zeigen sie sofort). */
function push(now = false): void {
  window.clearTimeout(pushTimer);
  const run = () => setContentTexts(ds?.i18n);
  pushTimer = window.setTimeout(run, now ? 0 : 400);
}

function loadBuiltin(): void {
  const l = contentLang();
  if (builtinOf === l) return;
  builtinOf = l; builtin = () => null;
  void builtinFor(l).then((f) => { if (builtinOf === l) { builtin = f; emit(); } });
}

/** Arbeitskopie anmelden (EditorApp, bei jedem Wechsel des Datensatzes). */
export function bindContent(d: Dataset): void {
  if (ds === d) return;
  ds = d; push(true); loadBuiltin();
}

export const baseLang = (): string => ds?.meta.lang || 'de';
export const contentLang = (): string => lang || getLang();
export const isBaseLang = (): boolean => contentLang() === baseLang();

export function setContentLang(l: string): void {
  lang = l;
  try { localStorage.setItem(KEY, l); } catch { /* ohne Speicher gilt die Wahl bis zum Schließen */ }
  loadBuiltin(); emit();
}

export function setBaseLang(l: string): void {
  if (!ds) return;
  if (l === 'de') delete ds.meta.lang; else ds.meta.lang = l;
  emit();
}

/** Gültiges Sprachkürzel (BCP 47, z. B. `fr`, `pt-BR`, `zh-Hant`) in Normalform, sonst null. */
export function canonLang(code: string): string | null {
  try { return code.trim() ? Intl.getCanonicalLocales(code.trim())[0] ?? null : null; } catch { return null; }
}

/** Name einer Sprache in ihrer eigenen Sprache („Français“), sonst das Kürzel. */
export function langName(code: string): string {
  const own = LANGUAGES.find((x) => x.id === code)?.label;
  if (own) return own;
  try {
    const n = new Intl.DisplayNames([code], { type: 'language' }).of(code);
    return n && n !== code ? n.charAt(0).toLocaleUpperCase(code) + n.slice(1) : code;
  } catch { return code; }
}

/** Wählbare Sprachen: die des Spiels, die Grundsprache, alle im Datensatz gepflegten und die gewählte. */
export function contentLangs(): string[] {
  const out = new Set<string>([...LANGUAGES.map((x) => x.id), baseLang(), ...Object.keys(ds?.i18n ?? {}), contentLang()]);
  return [...out];
}

/** Anzahl gepflegter Texte je Sprache (Übersicht › Start). */
export const contentCount = (l: string): number => Object.keys(ds?.i18n?.[l] ?? {}).length;

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Fassung eines Grundtexts in der gewählten Sprache: eigene, sonst die des Spiels, sonst leer. */
export function locValue(base: string): string {
  if (!base || isBaseLang()) return base;
  return ds?.i18n?.[contentLang()]?.[norm(base)] ?? builtin(base) ?? '';
}

/** Stammt die angezeigte Fassung aus dem Datensatz (true) oder aus dem Spiel/fehlt sie (false)? */
export const locOwn = (base: string): boolean => !!ds?.i18n?.[contentLang()]?.[norm(base)];

/** Fassung in der gewählten Sprache schreiben; leer oder gleich der des Spiels = eigene Fassung löschen. */
export function locWrite(base: string, value: string): void {
  if (!ds || !base) return;
  const l = contentLang(), k = norm(base);
  const all = (ds.i18n ??= {});
  const map = (all[l] ??= {});
  if (!value.trim() || value === builtin(base)) delete map[k]; else map[k] = value;
  if (!Object.keys(map).length) delete all[l];
  if (!Object.keys(all).length) delete ds.i18n;
  push();
}

/** Grundtext geändert: gepflegte Fassungen aller Sprachen ziehen zum neuen Text um. */
export function locRekey(oldBase: string, newBase: string): void {
  const a = norm(oldBase), b = norm(newBase);
  if (!ds?.i18n || !a || a === b) return;
  for (const map of Object.values(ds.i18n)) {
    if (!(a in map)) continue;
    if (b && !(b in map)) map[b] = map[a];
    delete map[a];
  }
  push();
}

/** Sprache ganz aus dem Datensatz nehmen. */
export function dropContentLang(l: string): void {
  if (ds?.i18n) { delete ds.i18n[l]; if (!Object.keys(ds.i18n).length) delete ds.i18n; }
  if (lang === l) lang = null;
  push(true); emit();
}

/** Aktuelle Inhaltssprache; rendert neu bei Wechsel und wenn der Vorschlag des Spiels geladen ist. */
export function useContentLang(): string {
  useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => ver);
  return contentLang();
}
