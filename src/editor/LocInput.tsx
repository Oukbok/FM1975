// =============================================================================
// Textfeld für Inhalte, die je Sprache gepflegt werden (`Col.loc`, siehe contentLang.ts).
// In der Grundsprache des Datensatzes bearbeitet es das Feld selbst; in jeder anderen Sprache
// zeigt und schreibt es die Fassung in `ds.i18n[<sprache>]` (Vorschlag: Übersetzung des Spiels,
// Grundtext als grauer Platzhalter und beim Überfahren). Schreibrichtung folgt dem Text (`dir=auto`).
// Für Tests: `.ed-loc[data-lang]`, Marke `.ed-loc-tag`.
// =============================================================================
import { useRef, useState } from 'react';
import { baseLang, isBaseLang, locOwn, locRekey, locValue, locWrite, useContentLang } from './contentLang';

interface Props {
  /** Grundtext (Wert des Felds im Datensatz). */
  value: string;
  /** Grundtext schreiben. */
  onBase: (v: string) => void;
  /** Nach einer Änderung an einer Sprachfassung (Arbeitskopie sichern). */
  onChange: () => void;
  long?: boolean;
  className?: string;
  placeholder?: string;
  /** Standardtext des Spiels, der gilt, solange das Feld leer ist (Wettbewerbs- und Rundennamen). */
  fallback?: string;
  /** Für Tests: `data-field` am Eingabefeld. */
  field?: string;
}

export function LocInput({ value, onBase, onChange, long, className, placeholder, fallback, field }: Props) {
  const lang = useContentLang();
  const start = useRef<string | null>(null);
  /** Feld war beim Betreten leer: bis zum Verlassen entsteht der Grundtext. */
  const asBase = useRef(false);
  const [draft, setDraft] = useState<string | null>(null);
  const key = value || fallback || '';
  const base = isBaseLang() || !key || asBase.current;
  const shown = base ? value : draft ?? locValue(key);
  const cls = `ed-in ${long ? 'ed-long' : ''} ${className ?? ''}`;
  const p = {
    className: cls, dir: 'auto' as const, 'data-i18n': 'off', lang: base ? baseLang() : lang, value: shown,
    placeholder: base ? placeholder ?? fallback : key,
    title: base ? undefined : key,
    'data-field': field,
    onFocus: () => { start.current = value; asBase.current = !isBaseLang() && !key; },
    onBlur: () => {
      if (base && start.current != null && start.current !== value) locRekey(start.current, value);
      start.current = null; asBase.current = false; setDraft(null);
    },
    onChange: (e: { target: { value: string } }) => {
      const v = e.target.value;
      if (base) { onBase(v); return; }
      setDraft(v); locWrite(key, v); onChange();
    },
  };
  return (
    <span className={`ed-loc ${long ? 'long' : ''} ${!base && locOwn(key) ? 'own' : ''}`} data-lang={base ? baseLang() : lang}>
      {long ? <textarea {...p} /> : <input {...p} />}
      <span className="ed-loc-tag" title={base ? 'Grundsprache des Datensatzes' : 'Fassung in der gewählten Sprache der Inhalte. Leer = Text des Spiels.'}><span translate="no">{base ? baseLang() : lang}</span></span>
    </span>
  );
}
