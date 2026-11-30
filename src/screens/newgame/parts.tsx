// Neues Spiel – gemeinsame Bausteine (Schalter-Kachel).
export function Toggle({ on, onChange, label, text }: { on: boolean; onChange: (v: boolean) => void; label: string; text: string }) {
  return (
    <button type="button" className={`ng-toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="ng-switch" aria-hidden />
      <span className="ng-toggle-txt"><b>{label}</b><small>{text}</small></span>
    </button>
  );
}
