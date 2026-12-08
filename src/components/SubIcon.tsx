// =============================================================================
// <SubIcon /> — Wechselsymbol (Wahl Pascal 12/2026, Mockup 4 „Navy-Scheibe“):
// dunkle runde Plakette mit hellem Ring, roter Pfeil nach unten (raus) links,
// grüner Pfeil nach oben (rein) rechts. Die Plakette hält das Symbol auf Rasen,
// Stadionfoto, dunkler Zeitleiste und Papier gleich gut lesbar.
// Farben nur über Tokens (--sub-in, --sub-out, --sub-disc, --sub-ring in 00-base.css).
// Einsatz: Zeitleiste (Stage.tsx), Ticker (TickerList.tsx), Spielbericht (reportCards.tsx).
// =============================================================================

/** Pfeil als Fläche: Spitze bei y0, Schaft bis y1, Mitte x, Breite über s. */
function arrow(x: number, s: number, y0: number, y1: number, down: boolean): string {
  const h = 5.5 * s, w = 2 * s, hb = y0 + 6.5 * s;
  const pts: [number, number][] = [[x, y0], [x + h, hb], [x + w, hb], [x + w, y1], [x - w, y1], [x - w, hb], [x - h, hb]];
  return pts.map(([a, b]) => `${+a.toFixed(2)},${+(down ? y0 + y1 - b : b).toFixed(2)}`).join(' ');
}
const OUT = arrow(7.9, 0.76, 4.5, 19.5, true);
const IN = arrow(16.1, 0.76, 4.5, 19.5, false);

export default function SubIcon({ size = 20, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg className={`sub-icon${className ? ` ${className}` : ''}`} viewBox="0 0 24 24" width={size} height={size}
      role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <circle className="sub-icon-disc" cx="12" cy="12" r="11.4" />
      <polygon className="sub-icon-out" points={OUT} />
      <polygon className="sub-icon-in" points={IN} />
    </svg>
  );
}
