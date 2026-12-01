// =============================================================================
// <RestTip> – Erklärung, wenn die Maus eine Sekunde ruhig über einem Element steht
// =============================================================================
// Wunsch Pascal 12/2026 (Spielerprofil statt kleiner „i“): Ruht die Maus 0,5 s über
// der Zeile, startet neben dem Zeiger ein Ladekreis (1 s, ui/hoverRing.ts), dann
// erscheint die Erklärung – zusammen 1,5 s wie in Crusader Kings. Eine echte
// Bewegung (ab 4 px) schließt sie und startet neu. Tastatur: Fokus zeigt sie nach
// derselben Zeit. Gleiches Aussehen wie die i-Hilfen (`.itip-pop`).
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { placeNear, uiScale } from './floating';
import { RING_DELAY_MS, RING_FILL_MS, cancelRest, restAt } from './hoverRing';

export const REST_DELAY_MS = RING_DELAY_MS + RING_FILL_MS;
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
  const me = useRef({}).current;
  const openAt = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => () => { window.clearTimeout(timer.current); cancelRest(me); }, [me]);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const s = uiScale();
    const h = (pop.current?.offsetHeight ?? 80) * s;
    setPos({ ...placeNear(ref.current.getBoundingClientRect(), W * s, h, 8), s });
  }, [open]);
  const hide = () => { window.clearTimeout(timer.current); cancelRest(me); openAt.current = null; setOpen(false); setPos(null); };
  // Ruhe → Kreis → Erklärung; echte Bewegung schließt und startet neu.
  const rest = (e: React.MouseEvent) => {
    const x = e.clientX, y = e.clientY;
    if (openAt.current) {
      if (Math.hypot(x - openAt.current.x, y - openAt.current.y) < 4) return;
      hide();
    }
    restAt(me, x, y, () => { openAt.current = { x, y }; setOpen(true); });
  };
  const focusRest = () => { hide(); timer.current = window.setTimeout(() => setOpen(true), REST_DELAY_MS); };
  const Tag = as as 'div';
  if (!tip) return <Tag className={className} style={style} onClick={onClick}>{children}</Tag>;
  return (
    <>
      <Tag ref={ref as React.Ref<HTMLDivElement>} className={className} style={style} onClick={onClick}
        onMouseMove={rest} onMouseEnter={rest} onMouseLeave={hide} onMouseDown={hide} onFocus={focusRest} onBlur={hide}>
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
