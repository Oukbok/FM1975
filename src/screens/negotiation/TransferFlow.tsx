// =============================================================================
// VERHANDLUNGSTISCH — ein Transfer von Anfang bis Ende an einem Tisch:
//   1. Verein (Ablöse) → 2. Medizincheck → 3. Spieler (Vertrag) → 4. Abschluss.
// Vorverträge (ablösefrei nach Bosman) beginnen beim Medizincheck. Jeder Schritt endet
// mit einem klaren Ergebnis; nach der Einigung mit dem Verein geht es per Knopf
// zum Medizincheck (game/medicalCheck.ts) und von dort zum Spielergespräch.
// =============================================================================
import { useState } from 'react';
import { medicalPending } from '../../game/medicalCheck';
import type { Game } from '../../game/state';
import type { TransferTalk } from '../../game/transferTalks';
import { ClubTalk } from './ClubTalk';
import { MedicalTalk } from './MedicalTalk';
import type { NegStep } from './NegFrame';
import { PlayerTalk } from './PlayerTalk';
import { personOf } from '../../game/person';

export function TransferFlow({ g, talkId, onClose, onChange }: { g: Game; talkId: string; onClose: () => void; onChange: () => void }) {
  const t: TransferTalk | undefined = (personOf(g).transferTalks ?? []).find((x) => x.id === talkId);
  // Beim Öffnen im Vereinsgespräch: die Einigung dort erst zeigen, dann per Knopf weiter.
  const [atClub, setAtClub] = useState(() => t?.phase === 'club');
  const [, force] = useState(0);
  if (!t) return <PlayerTalk g={g} req={{ kind: 'transfer', talkId }} onClose={onClose} onChange={onChange} />;
  const clubFailed = t.phase === 'failed' && !t.pkg && !t.freeAgent;
  const showClub = !t.freeAgent && (t.phase === 'club' || clubFailed || (atClub && t.phase === 'player'));
  const showMed = !showClub && medicalPending(t);
  const done = t.phase === 'agreed' || t.phase === 'done';
  const medDone = !!t.medical?.ack || done || (t.phase === 'player' && !!t.pRound);
  const preClub = t.phase === 'club' || clubFailed;
  const steps: NegStep[] = [
    ...(t.freeAgent ? [] : [{ label: 'Verein', state: clubFailed ? 'fail' : t.phase === 'club' ? 'now' : 'done' } as NegStep]),
    { label: 'Medizincheck', state: preClub || showClub ? 'todo' : showMed ? 'now' : medDone ? 'done' : t.phase === 'failed' ? 'fail' : 'todo' },
    { label: 'Spieler', state: preClub ? 'todo' : t.phase === 'failed' ? 'fail' : done ? 'done' : showClub || showMed ? 'todo' : 'now' },
    { label: 'Abschluss', state: done ? 'done' : 'todo' },
  ];
  if (showClub) return <ClubTalk g={g} talk={t} onClose={onClose} onChange={onChange} onNext={() => setAtClub(false)} steps={steps} />;
  if (showMed) return <MedicalTalk g={g} talk={t} onClose={onClose} onChange={onChange} onNext={() => force((x) => x + 1)} steps={steps} />;
  return <PlayerTalk g={g} req={{ kind: 'transfer', talkId }} onClose={onClose} onChange={onChange} steps={steps} />;
}
