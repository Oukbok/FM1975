import type { ReactNode } from 'react';

// =============================================================================
// EINSTELLUNGEN – Bausteine (Zeile, Schalter, Segmente, Regler)
// Look: Papierfenster wie Briefing/Vorschau (CSS 31-settings.css).
// =============================================================================

/** Eine Einstellung: links Titel + Erklärung, rechts das Bedienelement (feste Spalte). */
export function SetRow({ title, note, children, sub, off }: {
  title: ReactNode; note?: ReactNode; children: ReactNode;
  /** untergeordnete Zeile (gehört zur Zeile darüber, etwas eingerückt) */
  sub?: boolean;
  /** gesperrt, weil die übergeordnete Einstellung aus ist */
  off?: boolean;
}) {
  return (
    <div className={`stw-row${sub ? ' sub' : ''}${off ? ' off' : ''}`}>
      <div className="stw-txt">
        <div className="stw-t">{title}</div>
        {note && <div className="stw-n">{note}</div>}
      </div>
      <div className="stw-ctl">{children}</div>
    </div>
  );
}

/** Abschnitt innerhalb eines Reiters (kleiner Titel in Großbuchstaben). */
export function SetGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="stw-grp">
      <h3 className="stw-h">{title}</h3>
      <div className="stw-list">{children}</div>
    </section>
  );
}

/** Schalter an/aus (Papier-Look, Akzent nur im eingeschalteten Zustand). */
export function Switch({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
      className={`stw-sw${on ? ' on' : ''}`} onClick={() => onChange(!on)}>
      <span className="stw-sw-k" />
      <span className="stw-sw-l">{on ? 'An' : 'Aus'}</span>
    </button>
  );
}

/** Segmente (eine Wahl aus wenigen). */
export function Seg<T extends string>({ value, options, onChange, disabled }: {
  value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; disabled?: boolean;
}) {
  return (
    <div className="seg3 seg3-l stw-seg">
      {options.map(([v, l]) => (
        <button key={v} type="button" disabled={disabled} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

/** Regler mit Wert rechts daneben (Wert groß in --font-display). */
export function Slider({ value, min, max, step, onChange, onRelease, fmt, disabled }: {
  value: number; min: number; max: number; step: number; onChange: (v: number) => void;
  onRelease?: (v: number) => void; fmt: (v: number) => string; disabled?: boolean;
}) {
  return (
    <div className="stw-slider">
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => onChange(+e.target.value)}
        onPointerUp={(e) => onRelease?.(+(e.target as HTMLInputElement).value)} />
      <span className="stw-val">{fmt(value)}</span>
    </div>
  );
}
