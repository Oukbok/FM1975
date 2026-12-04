// =============================================================================
// <RestTip> – Erklärung nach dem Ladekreis, solange die Maus über einem Element ist
// =============================================================================
// Wunsch Pascal 12/2026 (Spielerprofil statt kleiner „i“): Kommt die Maus auf die
// Zeile, läuft der Ladekreis (ui/hoverRing.ts), dann erscheint die Erklärung und
// bleibt, bis die Maus die Zeile verlässt. Tastatur: Fokus zeigt sie nach
// derselben Zeit. Gleiches Aussehen wie die i-Hilfen (`.itip-pop`).
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { placeNear, uiScale } from './floating';
import { RING_DELAY_MS, RING_FILL_MS, cancelRest, claimHover, restAt } from './hoverRing';
import { INFO_TEXTS, type InfoKey } from '../data/infoTexts';

export const REST_DELAY_MS = RING_DELAY_MS + RING_FILL_MS;
const W = 280;

export interface RestTipContent { title: string; text: ReactNode }

/** Erklärung aus data/infoTexts.ts für eine Beschriftung (statt eines „i“ daneben, Wunsch Pascal 12/2026). */
export function infoRest(k: InfoKey): RestTipContent {
  const e = INFO_TEXTS[k];
  return { title: e.title, text: e.text };
}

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
  useEffect(() => () => { window.clearTimeout(timer.current); cancelRest(me); }, [me]);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const s = uiScale();
    const h = (pop.current?.offsetHeight ?? 80) * s;
    setPos({ ...placeNear(ref.current.getBoundingClientRect(), W * s, h, 8), s });
  }, [open]);
  const hide = () => { window.clearTimeout(timer.current); cancelRest(me); setOpen(false); setPos(null); };
  // Kreis → Erklärung; sie bleibt offen, solange die Maus über der Fläche ist (Bewegung bricht nicht ab).
  const rest = (e: React.MouseEvent) => {
    // Innere Erklärung (z. B. ein Merkmal in der Zeile „Charakter“) geht vor der äußeren.
    if (!claimHover(e.nativeEvent)) { if (open) hide(); else cancelRest(me); return; }
    if (open || e.buttons) return;
    restAt(me, e.clientX, e.clientY, () => setOpen(true));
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
