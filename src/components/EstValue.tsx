// Geschätzter Wert fremder Spieler (game/knowledge.ts): „62–70“ bzw. genau „66“. Farbe nach der
// Mitte der Spanne (nie nach dem wahren Wert); Tooltip nennt die Schätzung. CSS `28-estimate.css`.
import type { Span } from '../game/knowledge';
import { spanText } from '../game/knowledge';
import { vColor } from '../ui/format';
import type { ElevenEstimate } from '../game/knownMoney';

export function EstValue({ s, className, color = true, tip = 'Geschätzt (Kenntnis deines Stabs)' }: { s: Span; className?: string; color?: boolean; tip?: string }) {
  const range = s.lo !== s.hi;
  return (
    <span className={`${className ?? ''}${range ? ' est-rng' : ''}`} style={color ? { color: vColor(s.mid) } : undefined}
      title={range ? `${tip}: ${s.lo} bis ${s.hi}` : undefined}>
      {range ? <>{s.lo}<i className="est-dash">–</i>{s.hi}</> : spanText(s)}
    </span>
  );
}

/**
 * Ø Stärke der stärksten Elf (game/knownMoney.ts `bestEleven`): Zahl ohne Spanne, bei überwiegend
 * kaum bekannten Spielern mit „≈“ und Tooltip (Wunsch Pascal).
 */
export function EstAvg({ e, fallback, color = true }: { e: ElevenEstimate | null | undefined; fallback?: number; color?: boolean }) {
  const v = e ? e.avg : fallback ?? 0;
  return (
    <span className={e?.estimated ? 'est-avg' : undefined} title={e ? e.note : undefined} style={color ? { color: vColor(v) } : undefined}>
      {e?.estimated && <i className="est-approx">≈</i>}{v || '–'}
    </span>
  );
}
