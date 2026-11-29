// =============================================================================
// <PctBar> — Ziel in 10-%-Schritten als Balken wählen (Wunsch Pascal: „Statt Wochenwahl
// ein Balken in 10-%-Schritten, wie weit man den/die Spieler ca. scouten möchte“).
// Zusammenhängende Felder, gefüllt bis zum gewählten Wert; unter jedem Schritt eine
// Zusatzzeile (z. B. Dauer). Tastatur: Pfeil links/rechts, Pos1/Ende. CSS `.pctb` in 28-scoutx.css.
// =============================================================================
import type { KeyboardEvent } from 'react';

export default function PctBar({ steps, value, onChange, sub, label = 'Ziel' }: {
  steps: readonly number[]; value: number; onChange: (v: number) => void;
  /** Zusatz unter dem Schritt (z. B. „12 Tage“) */ sub?: (v: number) => string;
  label?: string;
}) {
  const idx = Math.max(0, steps.findIndex((s) => Math.abs(s - value) < 1e-6));
  const key = (e: KeyboardEvent) => {
    const to = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? idx + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? idx - 1
      : e.key === 'Home' ? 0 : e.key === 'End' ? steps.length - 1 : null;
    if (to == null) return;
    e.preventDefault();
    e.stopPropagation();
    onChange(steps[Math.max(0, Math.min(steps.length - 1, to))]);
  };
  const pct = (v: number) => `${Math.round(v * 100)} %`;
  return (
    <div className="pctb" role="slider" tabIndex={0} aria-label={label} aria-valuemin={Math.round(steps[0] * 100)}
      aria-valuemax={Math.round(steps[steps.length - 1] * 100)} aria-valuenow={Math.round(value * 100)} aria-valuetext={pct(value)} onKeyDown={key}>
      <div className="pctb-track">
        {steps.map((s, i) => (
          <button key={s} type="button" tabIndex={-1} className={`pctb-cell${i <= idx ? ' on' : ''}${i === idx ? ' cur' : ''}`}
            onClick={() => onChange(s)} title={`${pct(s)}${sub ? ` · ${sub(s)}` : ''}`}>
            <span className="pctb-v">{pct(s)}</span>
          </button>
        ))}
      </div>
      {sub && (
        <div className="pctb-subs" aria-hidden>
          {steps.map((s, i) => <span key={s} className={i === idx ? 'cur' : ''}>{sub(s)}</span>)}
        </div>
      )}
    </div>
  );
}
