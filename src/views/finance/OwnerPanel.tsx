// Mehrheitseigner in der Box „Rechtsform & Anteile“ (Wunsch Pascal): Art, Zufriedenheit,
// Forderung der Saison, Verwarnungen. Logik game/majorityOwner.ts.
import type { Club } from '../../types';
import { demandText, MAJORITY_AT, OWNER_KIND_LABEL, ownerOf } from '../../game/majorityOwner';
import { KV, Meter } from '../../ui/DashPage';
import { InfoTip } from '../../ui/InfoTip';

export function OwnerPanel({ club }: { club: Club }) {
  const o = ownerOf(club);
  if (!o) return null;
  const tone = o.mood >= 60 ? 'var(--green)' : o.mood >= 35 ? 'var(--yellow)' : 'var(--red)';
  return (
    <div className="own-panel">
      <div className="dsec">Mehrheitseigner<InfoTip k="mehrheitseigner" /></div>
      <KV k={club.corporate?.investorName ?? 'Investor'} v={OWNER_KIND_LABEL[o.kind]} strong />
      <Meter label="Zufriedenheit" value={o.mood} color={tone} text={String(o.mood)} />
      <KV k="Forderung der Saison" v={o.demand ? demandText(o.demand) : 'folgt zum 1. August'} />
      <KV k="Verwarnungen" v={o.strikes >= 2 ? `${o.strikes} von 3 – Ultimatum` : `${o.strikes} von 3`} color={o.strikes >= 2 ? 'var(--red)' : o.strikes ? 'var(--orange)' : undefined} />
    </div>
  );
}

/** Hinweis an den Investor-Knöpfen: Wird der Investor mit diesem Verkauf Mehrheitseigner? */
export function crossesMajority(club: Club, share: number): boolean {
  const now = club.corporate?.investorShare ?? 0;
  return now <= MAJORITY_AT && now + share > MAJORITY_AT;
}
