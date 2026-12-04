// Merkmale als eckige Textmarken (Reiter Charakter). Erklärung nach dem Ladekreis über der Marke
// (ui/RestTip.tsx, Wunsch Pascal 12/2026), ohne Zahlen; Texte in data/traitTexts.ts, Logik engine/playerTraits.ts.
import type { TraitKey } from '../../engine/playerTraits';
import { TRAIT_TEXT } from '../../data/traitTexts';
import { RestTip } from '../../ui/RestTip';

function TraitChip({ k }: { k: TraitKey }) {
  const t = TRAIT_TEXT[k];
  return <RestTip as="span" className="trait-chip" tip={{ title: t.label, text: t.text }}>{t.label}</RestTip>;
}

export default function TraitChips({ list }: { list: TraitKey[] }) {
  if (!list.length) return <span className="dim">keine besonderen</span>;
  return <span className="trait-chips">{list.map((k) => <TraitChip key={k} k={k} />)}</span>;
}
