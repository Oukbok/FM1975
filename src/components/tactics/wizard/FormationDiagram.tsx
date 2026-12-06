// =============================================================================
// Kleines Formationsbild (Taktikerstellung, Schritt Formation): Rasen in Streifen,
// Linien, Spieler als Punkte (Torwart lila) – groß mit Positionsetiketten.
// Eigenes Tor unten, wie auf der Taktik-Seite. CSS `.twz-fd` in 28-tactic-wizard.css.
// =============================================================================
import type { Formation } from '../../../data/formations';
import { PosTag } from '../../PosBadge';

export function FormationDiagram({ f, w, h, big = false }: { f: Formation; w: number; h: number; big?: boolean }) {
  const px = (x: number) => 8 + (x / 100) * (w - 16);
  const py = (y: number) => 6 + ((y - 4) / 92) * (h - 12);
  return (
    <div className={`twz-fd${big ? ' big' : ''}`} style={{ width: w, height: h }} aria-hidden>
      <svg width={w} height={h}>
        <rect x={1} y={1} width={w - 2} height={h - 2} rx={3} />
        <line x1={1} y1={h / 2} x2={w - 1} y2={h / 2} />
        <circle cx={w / 2} cy={h / 2} r={w * 0.12} />
        <rect x={w * 0.25} y={1} width={w * 0.5} height={h * 0.14} />
        <rect x={w * 0.25} y={h - 1 - h * 0.14} width={w * 0.5} height={h * 0.14} />
      </svg>
      {f.slots.map((s) => big
        ? <span key={s.id} className="twz-fd-b" style={{ left: px(s.x), top: py(s.y) }}><PosTag pos={s.position} /></span>
        : <i key={s.id} className={`twz-dot${s.position === 'TW' ? ' gk' : ''}`} style={{ left: px(s.x), top: py(s.y) }} />)}
    </div>
  );
}
