// Neues Spiel – gemeinsame Bausteine (Schalter-Kachel).
import { InfoTip } from '../../ui/InfoTip';
import type { InfoKey } from '../../data/infoTexts';

/** Schalter-Kachel; `tip` = „i“ oben rechts (außerhalb des Knopfs, öffnet sofort beim Hover). */
export function Toggle({ on, onChange, label, text, tip, id }: { on: boolean; onChange: (v: boolean) => void; label: string; text: string; tip?: InfoKey; id?: string }) {
  const btn = (
    <button type="button" className={`ng-toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => onChange(!on)} data-toggle={id}>
      <span className="ng-switch" aria-hidden />
      <span className="ng-toggle-txt"><b>{label}</b><small>{text}</small></span>
    </button>
  );
  if (!tip) return btn;
  return <div className="ng-toggle-wrap">{btn}<span className="ng-toggle-tip"><InfoTip k={tip} /></span></div>;
}
