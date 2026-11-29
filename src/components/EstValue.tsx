// Geschätzter Wert fremder Spieler (game/knowledge.ts): „62–70“ bzw. genau „66“. Farbe nach der
// Mitte der Spanne (nie nach dem wahren Wert); Tooltip nennt die Schätzung. CSS `28-estimate.css`.
import type { Span } from '../game/knowledge';
import { spanText } from '../game/knowledge';
import { vColor } from '../ui/format';

export function EstValue({ s, className, color = true, tip = 'Geschätzt (Kenntnis deines Stabs)' }: { s: Span; className?: string; color?: boolean; tip?: string }) {
  const range = s.lo !== s.hi;
  return (
    <span className={`${className ?? ''}${range ? ' est-rng' : ''}`} style={color ? { color: vColor(s.mid) } : undefined}
      title={range ? `${tip}: ${s.lo} bis ${s.hi}` : undefined}>
      {range ? <>{s.lo}<i className="est-dash">–</i>{s.hi}</> : spanText(s)}
    </span>
  );
}
