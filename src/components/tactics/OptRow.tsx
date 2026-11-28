// =============================================================================
// Taktik: eine Zeile mit rechteckigen Wahl-Boxen (Wunsch Pascal: keine Pillen,
// Wörter statt Zahlen, gewählte Box dunkel gefüllt). Gemeinsamer Baustein für die
// Mannschafts-Anweisungen, die Einzelanweisungen, die Rollen und den Gegenspieler im
// Fokus – auf der Taktik-Seite und im Wechsel-Bildschirm des Spiels.
// Jede Box ist ein echter Knopf (aria-pressed); gesperrte Wahl bleibt sichtbar, gedämpft,
// mit dem Grund in der Einblendung. Die Einblendung nennt, was die Wahl bringt und kostet.
// CSS `.tax-row`, `.tax-opts`, `.tax-opt` in 28-tactics.css.
// =============================================================================
import type { HTMLAttributes, ReactNode, Ref } from 'react';
import { useFloatTip } from '../status/StatusTip';

export interface Opt {
  label: string;
  /** Kurztext: was die Wahl bringt und kostet. */
  text?: string;
  /** Sperrgrund (Epoche, Formation …); null/undefined = wählbar. */
  lock?: string | null;
  /** Vorgabe der Rolle (dezent gekennzeichnet). */
  preset?: boolean;
  /** Inhalt hinter dem Namen (z. B. i-Hilfe der Rolle). */
  extra?: ReactNode;
}

type BtnTip = HTMLAttributes<HTMLButtonElement> & { ref: Ref<HTMLButtonElement> };

export function OptBox({ o, on, onPick, title }: { o: Opt; on: boolean; onPick: () => void; title: string }) {
  const tip = useFloatTip(() => (
    <>
      <b>{title}: {o.label}</b>
      {o.text && <span>{o.text}</span>}
      {o.preset && <span className="tax-tip-note">Vorgabe der Rolle.</span>}
      {o.lock && <span className="tax-tip-lock">{o.lock}</span>}
    </>
  ), `${o.label}${o.lock ?? ''}${on}`, 'tax-tip');
  const h = tip.handlers as unknown as BtnTip & { onClick: (e: React.MouseEvent) => void };
  return (
    <button {...h} type="button" className={`tax-opt${on ? ' on' : ''}${o.lock ? ' locked' : ''}${o.preset ? ' preset' : ''}`}
      aria-pressed={on} aria-disabled={o.lock ? true : undefined}
      onClick={(e) => { if (!o.lock && !on) onPick(); h.onClick(e); }}>
      <span className="tax-opt-t">{o.label}</span>
      {o.extra}
      {tip.layer}
    </button>
  );
}

/** Zeile: Beschriftung, darunter die Wahl-Boxen. `value` = Index der gewählten Box (−1 = keine). */
export function OptRow({ id, label, about, opts, value, onPick, note, className = '' }: {
  id: string; label?: string; about?: string; opts: Opt[]; value: number; onPick: (i: number) => void;
  /** Kleiner Zusatz rechts neben der Beschriftung (z. B. „eigene Wahl“). */
  note?: ReactNode; className?: string;
}) {
  const name = label ?? id;
  return (
    <div className={`tax-row ${className}`} data-instr={id}>
      {label && <div className="tax-row-l" title={about}><span>{label}</span>{note}</div>}
      <div className="tax-opts" role="group" aria-label={name} style={{ gridTemplateColumns: `repeat(${opts.length}, minmax(0, 1fr))` }}>
        {opts.map((o, i) => <OptBox key={i} o={o} on={i === value} title={name} onPick={() => onPick(i)} />)}
      </div>
    </div>
  );
}
