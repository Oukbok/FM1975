// =============================================================================
// KitImage — Trikot aus dem Trikot-Studio (WebGL, gemeinsamer Renderer) mit Vereinswappen
// =============================================================================
// Aufruf mit Verein (Heim/Auswärts wird aufgelöst: Editor-Override → Spielstand → erzeugt)
// oder mit einem Design (`kit`, z. B. Editor-Vorschau). Hochgeladenes Trikotbild hat Vorrang.
// Quadratisch: `size` = Breite = Höhe in CSS-Pixeln. Ohne WebGL: altes Vektor-Trikot.
// =============================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Club, Kit } from '../../types';
import { getClubKitDisplay, kitKey, luma, resolveKit } from '../../data/kits';
import { resolveCrestImage } from '../../data/clubOverrides';
import { crestSvgDataUrl } from '../ClubCrest';
import JerseySVG from '../JerseySVG';
import { cachedKit, kitCanvas, kitPixels } from './kitRenderer';

/** Wappen eines Vereins für die Brust: hochgeladen/mitgeliefert, sonst das generierte SVG. */
export function crestSrcOf(club: Club): string {
  return resolveCrestImage(club) ?? crestSvgDataUrl(club);
}

export default function KitImage({ club, which = 'home', kit, image, crest, size = 120, number, live, className, title }: {
  club?: Club;
  which?: 'home' | 'away';
  /** Design statt Vereinstrikot (Editor). */
  kit?: Kit;
  /** Hochgeladenes Trikotbild (Vorrang). */
  image?: string;
  /** Wappen-Adresse; null = ohne Wappen; fehlt = Wappen des Vereins. */
  crest?: string | null;
  size?: number;
  /** Rückennummer auf der Brust (kleine Karten). */
  number?: number | string;
  /** Nicht zwischenspeichern (Live-Vorschau beim Ziehen der Regler). */
  live?: boolean;
  className?: string;
  title?: string;
}) {
  // Jedes Rendern neu auflösen (billig): Editor-Änderungen und Saisonwechsel greifen sofort.
  const disp = club && !kit ? getClubKitDisplay(club, which) : null;
  const resolved = resolveKit(kit ?? disp!.kit);
  const key = kitKey(resolved);
  const spec = useMemo(() => resolved, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const img = image ?? (kit ? undefined : disp?.image);
  // Mit Nummer (kleine Karten) ohne Wappen – die Nummer steht auf der Brust.
  const crestSrc = crest !== undefined ? crest : club && number == null ? crestSrcOf(club) : null;
  const px = kitPixels(size);
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (img) return;
    let alive = true;
    const paint = (cv: HTMLCanvasElement) => {
      const el = ref.current;
      if (!el) return;
      if (el.width !== px) { el.width = px; el.height = px; }
      const x = el.getContext('2d');
      if (!x) return;
      x.clearRect(0, 0, px, px);
      x.drawImage(cv, 0, 0, px, px);
    };
    const hit = cachedKit(spec, crestSrc, px);
    if (hit) { paint(hit); return; }
    kitCanvas(spec, crestSrc, px, live).then((cv) => {
      if (!alive) return;
      if (cv) { setFallback(false); paint(cv); } else setFallback(true);
    });
    return () => { alive = false; };
  }, [spec, crestSrc, px, img, live]);

  const box = { width: size, height: size };
  if (img) {
    return <img src={img} alt="Vereinstrikot" className={`kt-img ${className ?? ''}`} style={{ ...box, objectFit: 'contain' }} title={title} />;
  }
  const ink = luma(spec.primary) > 0.55 ? 'var(--kt-ink-dark)' : 'var(--kt-ink-light)';
  return (
    <span className={`kt-img ${className ?? ''}`} style={box} title={title} data-kit={spec.style}>
      {fallback
        ? <JerseySVG primary={spec.primary} secondary={spec.secondary} pattern={spec.pattern} size={size * 0.95} />
        : <canvas ref={ref} width={px} height={px} style={box} aria-label="Vereinstrikot" role="img" />}
      {number != null && number !== '' && <span className="kt-num" style={{ color: ink, fontSize: Math.max(10, size * 0.3) }}>{number}</span>}
    </span>
  );
}
