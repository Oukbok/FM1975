// PRESSEKONFERENZEN — Risiko einer Antwort (eigene Datei, damit build.ts und apply.ts es ohne Kreis nutzen)
import type { PcAnswerT } from './types';

/** Risiko einer Antwort: 0 sicher, 1 mittel, 2 hoch. */
export function riskOf(a: Pick<PcAnswerT, 'tone' | 'fx'>): 0 | 1 | 2 {
  if (a.fx.claim || a.tone === 'kampf') return 2;
  if (a.tone === 'stolz' || a.tone === 'druck') return 1;
  if (a.tone === 'lob' && (a.fx.player ?? 0) > 0) return 1;
  if (a.fx.rival) return 1;
  return 0;
}
