// Grund der Spielunterbrechung neben den Reitern des Wechsel-Bildschirms
// (Wahl Pascal 12/2026, Mockup 2 „Farbscheibe ohne Fläche“): Farbscheibe mit
// Symbol je Art, Stichwort in derselben Farbe, dahinter der Satz. Farben = Tokens --stop-*.
import Icon, { type IconName } from '../../../components/Icon';
import type { StopKind, StopReason } from '../board/stops';

const STOP_META: Record<StopKind, { label: string; icon: IconName }> = {
  injuryUrgent: { label: 'Verletzung', icon: 'injury' },
  injury: { label: 'Verletzung', icon: 'medCross' },
  red: { label: 'Platzverweis', icon: 'cardRed' },
  coachSub: { label: 'Co-Trainer wechselt', icon: 'swap' },
  behind: { label: 'Rückstand', icon: 'trendDown' },
  late: { label: 'Schlussphase', icon: 'hourglass' },
  halftime: { label: 'Halbzeit', icon: 'whistle' },
};

export function StopNotice({ reason }: { reason: StopReason }) {
  const m = STOP_META[reason.kind];
  return (
    <div className={`tm-cs-stop stop-${reason.kind}`} role="status" title={`${m.label}: ${reason.text}`}>
      <span className="tm-cs-stop-ic"><Icon name={m.icon} size={24} /></span>
      <span className="tm-cs-stop-tx"><b>{m.label}</b>{reason.text}</span>
    </div>
  );
}
