// =============================================================================
// SPRACHSCHICHT – öffentliche Schnittstelle
// =============================================================================
// • `initI18n()` einmal vor dem ersten Rendern (main.tsx, editor/main.tsx): liest die
//   Sprache aus den Einstellungen (fehlt sie: Systemsprache, Wahl Pascal 11.12.2026),
//   lädt das Wörterbuch und schaltet die Übersetzung der Oberfläche ein (dom.ts).
// • `t('Deutscher Text', …werte)` für Texte außerhalb des DOM (Fenstertitel, Canvas,
//   Bestätigungsfragen) und für Wörter, die die Automatik bewusst auslässt (AMBIGUOUS).
// • `setLanguage('en')` wechselt sofort, ohne Neuladen.
// Deutsch ist die Quellsprache: Bei 'de' läuft nichts davon, das Spiel bleibt unverändert.
// Neue Sprache: Ordner src/i18n/locales/<code>/ + Eintrag in LANGUAGES + loader in catalog.ts.
// Ablauf für Übersetzer: docs/systems/i18n.md.
// =============================================================================
import { buildCatalog, format, translateWith, type Catalog } from './engine';
import { loadDicts } from './catalog';
import { installDomTranslation, refreshDom, uninstallDomTranslation } from './dom';
import { installLocalePatch } from './locale';

export type Lang = 'de' | 'en';
export const LANGUAGES: { id: Lang; label: string }[] = [
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'English' },
];

let lang: Lang = 'de';
let catalog: Catalog | null = null;
const listeners = new Set<(l: Lang) => void>();

export const getLang = (): Lang => lang;
export const isGerman = () => lang === 'de';
/** Gebietsschema für Zahlen/Daten der aktuellen Sprache. */
export const numLocale = () => (lang === 'de' ? 'de-DE' : 'en-GB');

/** Systemsprache (Browser/Electron): Deutsch bei deutschem System, sonst Englisch. */
export function systemLang(): Lang {
  // Automatisierte Tests (Playwright, navigator.webdriver) starten auf Deutsch: sie suchen deutsche
  // Knopftexte. Englisch testen: Einstellung `language: 'en'` vorher in localStorage setzen.
  if (typeof navigator !== 'undefined' && navigator.webdriver) return 'de';
  const langs = typeof navigator !== 'undefined' ? (navigator.languages?.length ? navigator.languages : [navigator.language]) : [];
  return (langs[0] ?? '').toLowerCase().startsWith('de') ? 'de' : 'en';
}

export function resolveLang(setting: string | undefined | null): Lang {
  return setting === 'de' || setting === 'en' ? setting : systemLang();
}

/** Übersetzt einen Text (ohne Treffer: Original); Werte für {0}, {1} … */
export function t(de: string, ...args: unknown[]): string {
  if (lang === 'de' || !catalog) return format(de, args);
  const hit = translateWith(catalog, de);
  return format(hit ?? de, args);
}

/** Übersetzt beliebigen fertigen Text, falls bekannt (sonst unverändert). */
export function tr(text: string): string {
  if (lang === 'de' || !catalog) return text;
  return translateWith(catalog, text) ?? text;
}

/** Doppeldeutiges Wort mit Zusammenhang: zuerst „Wort@ctx“, sonst wie t(). Beispiel:
 *  tx('Abschluss', 'attr') = „Finishing“, ohne Zusammenhang „Wrap-up“ (Saisonende). */
export function tx(de: string, ctx: string): string {
  if (lang === 'de' || !catalog) return de;
  return translateWith(catalog, `${de}@${ctx}`) ?? translateWith(catalog, de) ?? de;
}

/** Nur der wörtliche Eintrag (ohne Muster) oder null – für Grammatik-Regeln mit #symbol#/{slot}. */
export function exactText(text: string): string | null {
  if (lang === 'de' || !catalog) return null;
  return catalog.exact.get(text.replace(/\s+/g, " ").trim()) ?? null;
}

/** Nur für die DOM-Automatik: Übersetzung oder null. */
export function lookupText(text: string): string | null {
  return catalog ? translateWith(catalog, text) : null;
}

/** Eine Zeile „Wettbewerb: Runde: Ereignis“: wörtlich, sonst je Abschnitt zwischen den Doppelpunkten. */
export function trLine(text: string): string {
  if (lang === 'de' || !catalog || !text.trim()) return text;
  const whole = exactText(text);
  if (whole != null) return whole;
  if (!text.includes(': ')) return lookupText(text) ?? text;
  return text.split(': ').map((x) => exactText(x) ?? lookupText(x) ?? x).join(': ');
}

/** Mehrzeiliger Text (Meldungen, Kalender-Tooltips): wörtlich als Ganzes, sonst Zeile für Zeile,
 *  Aufzählungen „• Titel – Text“ je Teil. Muster greifen so nie über Zeilen hinweg. null = nichts übersetzt. */
export function lookupLines(text: string): string | null {
  if (!catalog) return null;
  if (!text.includes('\n')) return lookupText(text);
  const whole = exactText(text);
  if (whole != null) return whole;
  let any = false;
  let miss = false;
  const part = (s: string) => exactText(s) ?? lookupText(s);
  // Zeilen „Wettbewerb: Runde: Ereignis“ je Abschnitt, damit kein Muster über die Doppelpunkte greift.
  const one = (s: string) => {
    if (!/[A-Za-zÄÖÜäöüß]{2}/.test(s)) return s;
    const r = exactText(s) ?? lookupText(s);
    if (r != null) { any = true; return r; }
    if (!s.includes(': ')) { miss = true; return s; }
    return s.split(': ').map((x) => { const y = part(x); if (y != null) any = true; else if (/[a-zäöüß]{3}/.test(x)) miss = true; return y ?? x; }).join(': ');
  };
  const out = text.split('\n').map((l) => {
    const m = /^(\s*•\s*)(.*)$/.exec(l);
    if (!m) return one(l);
    const r = lookupText(m[2]);
    if (r != null) { any = true; return m[1] + r; }
    const d = /^(.*?) – (.*)$/.exec(m[2]);
    return d ? `${m[1]}${one(d[1])} – ${one(d[2])}` : one(l);
  }).join('\n');
  if (!miss) return any ? out : null;
  // Nicht jede Zeile bekannt: vielleicht kennt das Wörterbuch die Meldung als Ganzes (Zeilenumbruch = Leerzeichen).
  return lookupText(text) ?? (any ? out : null);
}

async function activate(l: Lang) {
  if (l === 'de') {
    catalog = null;
    lang = 'de';
    uninstallDomTranslation();
    return;
  }
  const dicts = await loadDicts(l);
  catalog = buildCatalog(dicts);
  lang = l;
  installLocalePatch(numLocale);
  installDomTranslation();
}

export async function initI18n(setting: string | undefined | null): Promise<void> {
  try {
    await activate(resolveLang(setting));
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  } catch (e) {
    console.error('Sprachdateien konnten nicht geladen werden', e);
    lang = 'de';
  }
}

export async function setLanguage(l: Lang): Promise<void> {
  if (l === lang) return;
  await activate(l);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
  refreshDom();
  listeners.forEach((f) => f(lang));
}

export function onLanguageChange(f: (l: Lang) => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

// Für Tests (tests/i18n-coverage.mjs): Sprache von außen umschalten.
if (typeof window !== 'undefined') (window as unknown as { __setLang?: (l: Lang) => Promise<void> }).__setLang = setLanguage;
