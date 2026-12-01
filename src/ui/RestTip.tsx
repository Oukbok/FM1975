// =============================================================================
// <RestTip> – Erklärung, wenn die Maus eine Sekunde ruhig über einem Element steht
// =============================================================================
// Wunsch Pascal 12/2026 (Spielerprofil statt kleiner „i“): Die Erklärung erscheint
// erst, wenn die Maus 1 s still über der Zeile verharrt, und verschwindet bei der
// nächsten Bewegung wieder (danach zählt die Sekunde neu). Tastatur: Fokus zeigt
// sie nach derselben Zeit. Gleiches Aussehen wie die i-Hilfen (`.itip-pop`).
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { placeNear, uiScale } from './floating';

export const REST_DELAY_MS = 1000;
const W = 280;

export interface RestTipContent { title: string; text: ReactNode }

export function RestTip({ tip, className, style, children, as = 'div', onClick }: {
  tip?: RestTipContent | null;
  onClick?: () => void;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  as?: 'div' | 'span' | 'td' | 'tr';
}) {
  const ref = useRef<HTMLElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; s: number } | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const s = uiScale();
    const h = (pop.current?.offsetHeight ?? 80) * s;
    setPos({ ...placeNear(ref.current.getBoundingClientRect(), W * s, h, 8), s });
  }, [open]);
  const hide = () => { window.clearTimeout(timer.current); setOpen(false); setPos(null); };
  // Jede Bewegung schließt und startet die Sekunde neu.
  const rest = () => { hide(); timer.current = window.setTimeout(() => setOpen(true), REST_DELAY_MS); };
  const Tag = as as 'div';
  if (!tip) return <Tag className={className} style={style} onClick={onClick}>{children}</Tag>;
  return (
    <>
      <Tag ref={ref as React.Ref<HTMLDivElement>} className={className} style={style} onClick={onClick}
        onMouseMove={rest} onMouseEnter={rest} onMouseLeave={hide} onMouseDown={hide} onFocus={rest} onBlur={hide}>
        {children}
      </Tag>
      {open && typeof document !== 'undefined' && createPortal(
        <div ref={pop} role="tooltip" className="itip-pop rest-pop"
          style={{ width: W, left: pos?.left ?? -9999, top: pos?.top ?? -9999, transform: `scale(${pos?.s ?? 1})`, transformOrigin: 'top left' }}>
          <div className="itip-title">{tip.title}</div>
          <div className="itip-text">{tip.text}</div>
        </div>,
        document.body,
      )}
    </>
  );
}
