// =============================================================================
// Marke „aus der Jugend“ für Jugendspieler, die gerade bei den Profis sind
// (game/youthCall.ts): Kader › Kader, Aufstellung. Ohne Datum nur Kurzform.
// =============================================================================
import type { Player } from '../../types';
import Icon from '../Icon';
import { youthCallLeft } from '../../game/youthCall';
import { proTrainingLeft } from '../../game/youthProTraining';
import { fmtDateShort } from '../../ui/format';
import { clubMgmt } from '../../game/clubMgmt';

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

/** Marke „Profitraining“ für Jugendspieler, die nur mittrainieren (game/youthProTraining.ts) – Jugend, Training. */
export function ProTrainingTag({ g, p }: { g: import('../../game/state').Game; p: Player }) {
  const e = clubMgmt(g).youthProTraining?.[p.id];
  if (!e || p.youthCall) return null;
  const left = proTrainingLeft(g, p.id);
  const title = `Trainiert mit den Profis (${e.until ? `bis ${fmtDateShort(e.until).dmy}` : 'dauerhaft'}), spielt weiter in der Jugend – bei den Profis nicht spielberechtigt. Rechtsklick: ändern oder beenden.`;
  return (
    <span className="ycall-tag ptrain" title={title}>
      <Icon name="training" size={13} /><span>Profitraining{e.until ? ` · ${left}` : ''}</span>
    </span>
  );
}
