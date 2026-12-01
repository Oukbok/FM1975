// Merkmale als eckige Textmarken (Reiter Charakter). Erklärung erscheint nach einer Sekunde über
// der Marke (Wunsch Pascal 12/2026), ohne Zahlen; Texte in data/traitTexts.ts, Logik engine/playerTraits.ts.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { TraitKey } from '../../engine/playerTraits';
import { TRAIT_TEXT } from '../../data/traitTexts';
import { placeNear, uiScale } from '../../ui/floating';

const W = 260;
export const TRAIT_DELAY_MS = 1000;

function TraitChip({ k }: { k: TraitKey }) {
  const ref = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; s: number } | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const s = uiScale();
    const h = (pop.current?.offsetHeight ?? 80) * s;
    const { left, top } = placeNear(ref.current.getBoundingClientRect(), W * s, h, 8);
    setPos({ left, top, s });
  }, [open]);
  const t = TRAIT_TEXT[k];
  const show = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setOpen(true), TRAIT_DELAY_MS); };
  const hide = () => { window.clearTimeout(timer.current); setOpen(false); setPos(null); };
  return (
    <>
      <span ref={ref} className="trait-chip" data-trait={k} tabIndex={0} aria-label={`${t.label}: ${t.text}`}
        onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>{t.label}</span>
      {open && typeof document !== 'undefined' && createPortal(
        <div ref={pop} role="tooltip" className="itip-pop"
          style={{ width: W, left: pos?.left ?? -9999, top: pos?.top ?? -9999, transform: `scale(${pos?.s ?? 1})`, transformOrigin: 'top left' }}>
          <div className="itip-title">{t.label}</div>
          <div className="itip-text">{t.text}</div>
        </div>,
        document.body,
      )}
    </>
  );
}

export default function TraitChips({ list }: { list: TraitKey[] }) {
  if (!list.length) return <span className="dim">keine besonderen</span>;
  return <span className="trait-chips">{list.map((k) => <TraitChip key={k} k={k} />)}</span>;
}
