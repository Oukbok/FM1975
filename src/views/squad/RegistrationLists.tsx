// =============================================================================
// KADER › SPIELERMELDUNG: Box „Meldelisten“ (Paket 3, 12/2026) – ersetzt hier die Box
// „Registrierung“, die schon in Kader › Kader steht (keine doppelten Boxen).
// Zeigt je Spieler, für welche Wettbewerbe er gemeldet ist (vor der Bestätigung: Vorschlag
// des Trainerteams). Die Knöpfe je Wettbewerb (→ Popup RegistrationModal) stehen als
// RegistrationButtons unten in der Box „Kaderauflagen der Liga“.
// Logik: game/registrationComps.ts.
// =============================================================================
import { useState } from 'react';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { compConfirmed, compList, regRows, type CompKey } from '../../game/registrationComps';
import { DashBox } from '../../ui/DashPage';
import PosBadge from '../../components/PosBadge';
import { PlayerLink } from '../../components/playerMenu/PlayerLink';
import FaceThumb from '../../components/FaceThumb';
import { RegistrationModal } from './RegistrationModal';

const fmtDate = (d: string | null) => (d ? `${d.slice(8, 10)}.${d.slice(5, 7)}.` : '–');

export function RegistrationLists({ g, squad }: { g: Game; squad: Player[] }) {
  const rows = regRows(g);
  const lists = rows.map((r) => ({ r, ids: new Set(compList(g, r.key)), conf: compConfirmed(g, r.key) }));
  const club = g.clubs[g.managedClubId];
  return (
    <DashBox title="Meldelisten" span={2} flush info="registrierung" className="rgl-box">
      <table className="dtable rl-players rgl-table">
        <thead><tr>
          <th>Spieler</th><th className="ctr">Pos</th><th className="num">Alter</th><th className="num">Stärke</th>
          {lists.map(({ r, conf }) => <th key={r.key} className="ctr" title={r.sub}>{r.label}{conf ? '' : ' (Vorschlag)'}</th>)}
        </tr></thead>
        <tbody>
          {squad.map((p) => (
            <tr key={p.id} data-pid={p.id}>
              <td className="nowrap rl-name"><span className="tm-name"><FaceThumb p={p} club={club} size={24} /><PlayerLink id={p.id}>{p.fullName}</PlayerLink></span></td>
              <td className="ctr"><PosBadge p={p} /></td>
              <td className="num">{p.age}</td>
              <td className="num"><b className="mk-ov">{p.overall}</b></td>
              {lists.map(({ r, ids }) => (
                <td key={r.key} className={`ctr rgl-cell ${ids.has(p.id) ? 'on' : ''}`}>{ids.has(p.id) ? 'gemeldet' : '–'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </DashBox>
  );
}

/** Große Knöpfe je Wettbewerb („melden“/„ansehen“) → Popup RegistrationModal. Stehen unten in der
 *  Box „Kaderauflagen der Liga“ (Wunsch Pascal 7.12.2026, Variante 6); offene Meldung = Hauptknopf. */
export function RegistrationButtons({ g, onChange }: { g: Game; onChange?: () => void }) {
  const [open, setOpen] = useState<CompKey | null>(null);
  const rows = regRows(g);
  const today = g.calendar.currentDate;
  return (
    <div className="rgl-foot">
      <div className="dsec">Meldelisten je Wettbewerb</div>
      <div className={rows.length <= 2 ? 'b3-xl-row' : 'rgl-stack'}>
        {rows.map((r) => (
          <button key={r.key} type="button" className={`b3 b3-xl${r.status !== 'gemeldet' ? ' b3-primary' : ''}`} onClick={() => setOpen(r.key)}
            title={`${r.label}: ${r.status === 'offen' ? 'melden' : 'ansehen'}${r.status === 'offen' && r.deadline && r.deadline >= today ? ` · Meldefrist ${fmtDate(r.deadline)}` : ''}`}>
            <span className="rgl-btn-txt">{r.label}: {r.status === 'offen' ? 'melden' : 'ansehen'}</span>
          </button>
        ))}
      </div>
      {open && <RegistrationModal g={g} comp={open} onClose={() => setOpen(null)} onChange={onChange} />}
    </div>
  );
}
