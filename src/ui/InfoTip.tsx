// =============================================================================
// <InfoTip k="…" /> — kleines „i“ mit Erklärung (Hover, Fokus, Klick/Touch)
// =============================================================================
// Texte zentral in data/infoTexts.ts. Das Popover liegt per Portal über allen
// Boxen/Popups, bleibt im Bildschirm (klappt nach oben, wenn unten kein Platz)
// und schließt mit Esc, Klick daneben oder Scrollen. Klick heftet es an.
// Verweis ins Wiki: GameShell registriert `setWikiOpener`.
// =============================================================================
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { INFO_TEXTS, type InfoKey } from '../data/infoTexts';
import { placeNear, uiScale } from './floating';
import { localMoneyText } from '../engine/moneyText';
import { _displayYear } from './format';
import { cancelRest, claimHover } from './hoverRing';

let wikiOpener: ((articleId: string) => void) | null = null;
/** Von GameShell gesetzt: öffnet das Wiki mit einem Artikel. Rückgabe = Abmelden. */
export function setWikiOpener(fn: ((articleId: string) => void) | null): () => void {
  wikiOpener = fn;
  return () => { if (wikiOpener === fn) wikiOpener = null; };
}

/** Wiki-Artikel öffnen (z. B. Info-Knopf in Popups); false, wenn kein Wiki angemeldet ist. */
export function openWiki(articleId: string): boolean {
  if (!wikiOpener) return false;
  wikiOpener(articleId);
  return true;
}

const W = 290;
const GAP = 8;

type TipSrc = {
  /** Schlüssel in data/infoTexts.ts. */
  k?: InfoKey;
  /** Alternativ: Titel/Text direkt (nur für Einzelfälle; Text darf Markup sein, z. B. Liste). */
  title?: string;
  text?: ReactNode;
  wiki?: string;
  /** Zusatzzeile unter dem Text (z. B. Ziel eines klickbaren Box-Kopfs). */
  extra?: ReactNode;
};

/** Gemeinsamer Kern von InfoTip und Box-Kopf-Erklärung: Zustand, Lage, Schließen, Popover. */
function useTip<E extends HTMLElement>({ k, title, text, wiki, extra }: TipSrc) {
  const entry = k ? INFO_TEXTS[k] : undefined;
  const head = title ?? entry?.title ?? '';
  const raw = text ?? entry?.text ?? '';
  const body = typeof raw === 'string' ? localMoneyText(raw, _displayYear) : raw; // Beispielbeträge in der Heimatwährung
  const wikiId = wiki ?? entry?.wiki;
  const id = useId();
  const anchor = useRef<E>(null);
  const pop = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const quiet = useRef(false); // nach Schließen per Klick erst nach Verlassen wieder öffnen
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; s: number } | null>(null);

  const close = useCallback(() => { setOpen(false); setPinned(false); setPos(null); }, []);
  const later = (fn: () => void, ms: number) => { window.clearTimeout(timer.current); timer.current = window.setTimeout(fn, ms); };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Lage berechnen (nach dem Rendern, damit die Höhe bekannt ist)
  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    // Größe folgt der UI-Skalierung (DisplayFrame), Lage in Bildschirm-Pixeln
    const s = uiScale();
    const h = (pop.current?.offsetHeight ?? 100) * s;
    const { left, top } = placeNear(anchor.current.getBoundingClientRect(), W * s, h, GAP);
    setPos((p) => (p && p.left === left && p.top === top && p.s === s ? p : { left, top, s }));
  }, [open, head, body]);

  // Schließen: Esc, Klick daneben, Scrollen/Größe
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { close(); anchor.current?.focus(); } };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (anchor.current?.contains(t) || pop.current?.contains(t)) return;
      close();
    };
    const onScroll = (e: Event) => { if (!pop.current?.contains(e.target as Node)) close(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open, close]);

  const empty = !head && !body;
  // Hover: Erklärungen öffnen sofort, ohne Ladekreis (Regel Pascal 6.12.2026, gilt für alle „i“ im Spiel).
  // Der Ladekreis (ui/hoverRing.ts) bleibt nur für übrige Hover-Erklärungen (RestTip, title-Attribute …).
  const hoverIn = (e: React.MouseEvent) => {
    if (!claimHover(e.nativeEvent) || quiet.current) return;
    window.clearTimeout(timer.current);
    cancelRest(); // einen laufenden Kreis der umgebenden Fläche stoppen
    if (!open) setOpen(true);
  };
  const hoverOut = () => { quiet.current = false; if (!pinned) later(() => setOpen(false), 160); };
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  const popup = open && !empty && typeof document !== 'undefined' ? createPortal(
    <div ref={pop} id={id} role="tooltip" className="itip-pop"
      style={{ width: W, left: pos?.left ?? -9999, top: pos?.top ?? -9999, transform: `scale(${pos?.s ?? 1})`, transformOrigin: 'top left' }}
      onMouseEnter={() => window.clearTimeout(timer.current)} onMouseLeave={hoverOut}
      onClick={stop} onPointerDown={stop}>
      {head && <div className="itip-title">{head}</div>}
      {body && <div className="itip-text">{body}</div>}
      {extra && <div className="itip-extra">{extra}</div>}
      {wikiId && wikiOpener && (
        <button type="button" className="itip-wiki" onClick={() => { const fn = wikiOpener; close(); fn?.(wikiId); }}>
          Mehr im Wiki
        </button>
      )}
    </div>,
    document.body,
  ) : null;

  return { id, head, empty, open, pinned, setOpen, setPinned, close, quiet, timer, anchor, pop, hoverIn, hoverOut, stop, popup };
}

export function InfoTip({ className, ...src }: TipSrc & { className?: string }) {
  const t = useTip<HTMLButtonElement>(src);
  if (t.empty) return null;
  return (
    <>
      <button ref={t.anchor} type="button" className={`itip${t.open ? ' open' : ''}${className ? ` ${className}` : ''}`}
        aria-label={`Erklärung: ${t.head}`} aria-expanded={t.open} aria-describedby={t.open ? t.id : undefined}
        onMouseEnter={t.hoverIn} onMouseMove={t.hoverIn} onMouseLeave={t.hoverOut}
        onFocus={() => t.setOpen(true)}
        onBlur={(e) => { if (!t.pinned && !t.pop.current?.contains(e.relatedTarget as Node)) t.setOpen(false); }}
        onPointerDown={t.stop} onMouseDown={t.stop}
        onClick={(e) => {
          e.stopPropagation(); e.preventDefault();
          if (t.pinned) { t.close(); t.quiet.current = true; } else { window.clearTimeout(t.timer.current); t.setOpen(true); t.setPinned(true); }
        }}>
        <span aria-hidden="true">i</span>
      </button>
      {t.popup}
    </>
  );
}

/** Erklärung am Box-Kopf ohne „i“ (Wunsch Pascal 6.12.2026): der ganze Kopf ist die Fläche, Hover
 *  öffnet sofort. `skip` nimmt eigene Elemente im Kopf (Knöpfe, Auswahl) aus. Rückgabe: Ref und
 *  Ereignisse für den Kopf, dazu das Popover. */
export function useHeadTip<E extends HTMLElement>(src: TipSrc, skip?: (t: EventTarget | null) => boolean) {
  const t = useTip<E>(src);
  if (t.empty) return { ref: t.anchor, bind: {}, popup: null };
  const move = (e: React.MouseEvent) => {
    // Ereignisse aus dem Popover (Portal) laufen in React durch den Kopf: dort offen lassen.
    if (t.pop.current?.contains(e.target as Node)) { window.clearTimeout(t.timer.current); return; }
    if (skip?.(e.target)) { t.hoverOut(); return; }
    t.hoverIn(e);
  };
  return {
    ref: t.anchor,
    bind: { onMouseEnter: move, onMouseMove: move, onMouseLeave: t.hoverOut, 'aria-describedby': t.open ? t.id : undefined },
    popup: t.popup,
  };
}
