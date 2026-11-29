// =============================================================================
// Marke „aus der Jugend“ für Jugendspieler, die gerade bei den Profis sind
// (game/youthCall.ts): Kader › Kader, Aufstellung. Ohne Datum nur Kurzform.
// =============================================================================
import type { Player } from '../../types';
import Icon from '../Icon';
import { youthCallLeft } from '../../game/youthCall';
import { fmtDateShort } from '../../ui/format';

export function YouthCallTag({ p, today, short = false }: { p: Player; today?: string; short?: boolean }) {
  const c = p.youthCall;
  if (!c) return null;
  const left = today ? youthCallLeft(p, today) : c.mode === 'spiel' ? '1 Spiel' : `bis ${fmtDateShort(c.until).dmy.slice(0, 6)}`;
  const title = `Aus der Jugend – ${c.mode === 'spiel' ? 'bis nach dem nächsten Pflichtspiel' : `bis ${fmtDateShort(c.until).dmy}`}. Rechtsklick: Dauer ändern oder zurückschicken.`;
  return (
    <span className={`ycall-tag${short ? ' short' : ''}`} title={title}>
      <Icon name="youth" size={13} />{!short && <span>{left}</span>}
    </span>
  );
}
