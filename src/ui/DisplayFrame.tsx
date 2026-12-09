import { DisplayMode } from '../engine/save';
import { desktopApi } from '../engine/saveStore';
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';

// =============================================================================
// ANZEIGE / AUFLÖSUNG — Konstanten, Helfer & Rahmen
// =============================================================================

/** Auswählbare Auflösungen, gruppiert nach Seitenverhältnis. */
export const RESOLUTION_GROUPS: { label: string; options: string[] }[] = [
  { label: '16:9', options: ['1280x720', '1600x900', '1920x1080', '2560x1440', '3840x2160'] },
  { label: '16:10', options: ['1280x800', '1680x1050', '1920x1200', '2560x1600'] },
  { label: '21:9 (Ultrawide)', options: ['2560x1080', '3440x1440', '3840x1600'] },
];

/**
 * Wendet den Anzeige-Modus an. "Vollbild" und "Randlos" nutzen die
 * Fullscreen-API (Randlos = funktional Vollbild, aber getrennt wählbar),
 * "Fenster" verlässt den Vollbild. Robust gegen fehlende API/abgelehnte Gesten.
 */
export function applyDisplayMode(mode: DisplayMode): void {
  if (typeof document === 'undefined') return;
  // Desktop-Fassung: echtes Fenster-Vollbild über die Hülle (F11/Alt+Enter schalten dort ebenfalls um).
  const desktop = desktopApi();
  if (desktop) { desktop.setFullscreen(mode !== 'window').catch(() => {}); return; }
  const el = document.documentElement;
  try {
    if (mode === 'fullscreen' || mode === 'borderless') {
      if (!document.fullscreenElement && el.requestFullscreen) {
        const p = el.requestFullscreen();
        if (p && typeof p.catch === 'function') p.catch(() => { /* Geste/Support fehlt */ });
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        const p = document.exitFullscreen();
        if (p && typeof p.catch === 'function') p.catch(() => { /* ignore */ });
      }
    }
  } catch {
    /* Fullscreen nicht verfügbar — kein Crash */
  }
}

/**
 * Zoom der Spielfläche: das Design ist für 2560 × 1440 CSS-Pixel gebaut und wird auf dem
 * 4K-Canvas (3840 × 2160) mit 1,5 gezeichnet. Ein Quellwert, gilt für jede Auflösung.
 */
export const DESIGN_ZOOM = 1.5;

/**
 * Festes Design-Canvas. 3840 × 2160 (4K) ist die verbindliche Referenz-Auflösung (Wunsch
 * Pascal 12/2026: „1:1 herunterskalieren, am Laptop genau gleiche Proportionen“). Jede
 * kleinere Auflösung zeigt dasselbe Bild gleichmäßig verkleinert – kein Umbruch, keine
 * schmaleren Spalten, keine andere Schriftgröße.
 */
export const DESIGN_CANVAS = { w: 3840, h: 2160 };

/**
 * Fläche und Maßstab für eine Zielgröße: Maßstab = wie das 4K-Canvas hineinpasst (× UI-Skalierung),
 * die Fläche hat genau das Seitenverhältnis der Zielgröße. Der Rahmen gibt als Zielgröße nie das
 * Browserfenster, sondern das 16:9-Canvas bzw. die gewählte Auflösung – so bleiben die Proportionen
 * fest (Wunsch Pascal 4.12.2026), das Fenster bekommt Ränder statt einer gestreckten Fläche.
 */
export function frameFor(target: { w: number; h: number }, manual = 1): { box: { w: number; h: number }; scale: number } {
  const c = DESIGN_CANVAS;
  const w = target.w > 0 ? target.w : c.w, h = target.h > 0 ? target.h : c.h;
  const scale = Math.min(w / c.w, h / c.h) * (manual > 0 ? manual : 1);
  return { box: { w: Math.round(w / scale), h: Math.round(h / scale) }, scale };
}

/**
 * Rahmen um das gesamte Spiel. Modus „Automatisch“: Zielgröße ist das 16:9-Canvas, feste
 * Auflösung: die gewählte Auflösung. Die Zielgröße wird als Ganzes ins Fenster eingepasst
 * (Letterboxing, dunkle Ränder) – das Bild skaliert mit dem Fenster nur gleichmäßig und
 * verändert nie seine Proportionen. Innen gilt immer dasselbe 4K-Design.
 * UI-Skalierung > 100 % macht alles größer (die Fläche wird dafür kleiner, ab < 2400 bzw.
 * < 2100 CSS-px rücken Kopfleiste/Tabellen über `data-ui` enger zusammen).
 */
export function DisplayFrame({ resolution, uiScale, fontLift, children }: {
  resolution: string; uiScale: number; fontLift?: boolean; children: ReactNode;
}) {
  const parsed = resolution !== 'auto' ? parseResolution(resolution) : null;

  const [vp, setVp] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1920,
    h: typeof window !== 'undefined' ? window.innerHeight : 1080,
  }));

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Feste Proportionen: nie das Fenster selbst als Zielgröße (sonst wächst die Fläche mit dem
  // Seitenverhältnis des Fensters und wird z. B. in einem hohen Browserfenster gestreckt).
  const target = parsed ?? DESIGN_CANVAS;
  const { box, scale } = frameFor(target, (uiScale || 100) / 100);
  // Die Zielgröße als Ganzes ins Fenster einpassen.
  const fit = scale * Math.min(vp.w / target.w, vp.h / target.h);

  // Breite der Fläche in CSS-Pixeln (2560 = Design). Nur bei UI-Skalierung > 100 % kleiner.
  const cssW = box.w / DESIGN_ZOOM;
  const ui = cssW < 2100 ? 'narrow' : cssW < 2400 ? 'compact' : undefined;
  // Größere Schrift nur auf Wunsch (Einstellung „Schrift auf kleinen Bildschirmen vergrößern“) –
  // sie ändert die Proportionen; styles/34-compact-fonts.css (erzeugt von scripts/compact-fonts.mjs).
  const fs = fontLift && fit * DESIGN_ZOOM < FONT_LIFT_BELOW ? 'lift' : undefined;

  // Safari/iPhone (WebKit): erst per `zoom` auf 2560 × 1440 CSS-px, dann `scale()` – WebKit zeichnet
  // eine per Transform verkleinerte Fläche in voller Größe (× Pixeldichte), das iPhone beendet die Seite.
  const zoomed = useZoomFrame();
  return (
    <div className={zoomed ? 'display-outer display-zoom' : 'display-outer'}>
      <div
        data-ui={ui}
        data-fs={fs}
        className="display-inner"
        style={zoomed ? { width: box.w, height: box.h, zoom: FRAME_ZOOM, transform: `scale(${fit / FRAME_ZOOM})` } : {
          width: box.w,
          height: box.h,
          transform: `translate(-50%, -50%) scale(${fit})`,
        }}
      >
        <div className="display-content" style={frameVars(box, DESIGN_ZOOM)}>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Ob der Rahmen über `zoom` statt `transform: scale()` verkleinert (Absturz iPhone 9.12.2026).
 * WebKit-Browser (Safari, jeder Browser auf iPhone/iPad) rastern eine eigene Ebene in ihrer
 * ungezoomten Größe: 3840 × 2160 CSS-px × Pixeldichte 3 ≈ 300 MB je Puffer – der Tab stürzt
 * schon im Hauptmenü ab (gemessen mit WebKitGTK, Pixeldichte 3: 3,6 GB). Mit `zoom` ist die Fläche
 * nur noch 2560 × 1440 groß (Faktor 2,25 weniger), dazu ruhen dort die Dauer-Animationen
 * (`html.wk-frame`, styles 02-startmenu.css). Chromium/Electron
 * rastern Transform-Ebenen verkleinert und behalten `scale()` (unverändertes Verhalten).
 * Zum Testen erzwingbar: localStorage `fm1975_frame_zoom` = '1' bzw. '0'.
 */
export function prefersZoomFrame(): boolean {
  if (typeof navigator === 'undefined') return false;
  try {
    const f = localStorage.getItem('fm1975_frame_zoom');
    if (f === '1') return true;
    if (f === '0') return false;
  } catch { /* ohne Speicher: Browser entscheidet */ }
  const ua = navigator.userAgent;
  return /AppleWebKit/i.test(ua) && !/(Chrome|Chromium|Edg|OPR)\//.test(ua);
}

/**
 * Anteil der Verkleinerung über `zoom` (Rest per `scale()`). 2/3 × DESIGN_ZOOM 1,5 = 1: Schrift
 * kommt nie unter ihre angegebene Größe – Safari hebt per `zoom` verkleinerte Schrift sonst auf
 * mindestens 9 px an (Mindestschrift), und die Seiten würden umbrechen.
 */
export const FRAME_ZOOM = 1 / DESIGN_ZOOM;

let zoomFrame: boolean | null = null;
/** Einmal je Sitzung entschieden (`prefersZoomFrame`). */
export function useZoomFrame(): boolean {
  if (zoomFrame === null) {
    zoomFrame = prefersZoomFrame();
    if (zoomFrame) document.documentElement.classList.add('wk-frame');
  }
  return zoomFrame;
}

/** Unter diesem Maßstab (Bildschirm-Pixel je CSS-Pixel) hebt die Einstellung `fontLift` kleine Schrift an. */
export const FONT_LIFT_BELOW = 0.7;

/**
 * Stil der gezoomten Spielfläche. `vh`/`vw` beziehen sich auf das Browserfenster, nicht auf die
 * Fläche hinter Einpassen und Zoom – bei 3840 × 2160 war `100vh` (2160 CSS-px × 1,5) größer als
 * die Fläche (1440 CSS-px) und `.display-inner` scrollte die Kopfleiste weg. Das CSS nutzt deshalb
 * `calc(N * var(--vh, 1vh))`; hier steht 1 % der Fläche in CSS-Pixeln (Rückfall außerhalb = vh).
 */
export function frameVars(box: { w: number; h: number }, designZoom: number): CSSProperties {
  return {
    zoom: designZoom,
    height: '100%',
    ['--vh' as string]: `${box.h / designZoom / 100}px`,
    ['--vw' as string]: `${box.w / designZoom / 100}px`,
  };
}

/** Parst "BREITExHÖHE" zu Zahlen; null bei ungültigem Wert. */
export function parseResolution(v: string): { w: number; h: number } | null {
  const m = /^(\d+)x(\d+)$/.exec(v);
  if (!m) return null;
  const w = +m[1], h = +m[2];
  if (!w || !h) return null;
  return { w, h };
}
