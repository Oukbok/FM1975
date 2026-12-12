// Anzeige „wobei besser geworden“ (Bewertungsrunde, Entwicklungsprotokoll; engine/attrGrowth.ts).
import type { AttrGain, GainWhy } from '../../engine/attrGrowth';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { type AttrKey } from './shared';
import { attrLabel } from '../../data/attrNames';

const WHY: Record<GainWhy, string> = {
  training: 'Trainingsschwerpunkt',
  spiele: 'Einsätze',
  alter: 'Alter',
  rest: 'allgemeine Entwicklung',
};

function whyText(g: AttrGain): string {
  return g.why === 'spiele' && g.pos ? `Einsätze als ${POSITION_NAMES_DE[g.pos]}` : WHY[g.why];
}

/** Zuwächse nach Grund gruppiert: [{ why: „Trainingsschwerpunkt“, items: „Tackling +2, Deckung +1“ }]. */
export function gainGroups(gains: AttrGain[] | undefined): { why: string; items: string }[] {
  if (!gains?.length) return [];
  const by = new Map<string, AttrGain[]>();
  for (const g of gains) { const w = whyText(g); by.set(w, [...(by.get(w) ?? []), g]); }
  return [...by.entries()]
    .sort((a, b) => sum(b[1]) - sum(a[1]))
    .map(([why, list]) => ({ why, items: list.map((g) => `${attrLabel(g.k as AttrKey) ?? g.k} +${g.d}`).join(', ') }));
}
const sum = (l: AttrGain[]) => l.reduce((a, g) => a + g.d, 0);
