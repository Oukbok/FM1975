// =============================================================================
// Wechsel-Bildschirm, Reiter „Aufstellung“ links: Spielerliste Startelf + Bank
// im Stil der Transfermarkt-Tabelle (Paket 5, Wunsch Pascal 12/2026): Pos. · Spieler (Gesicht,
// Name, darunter Rückennummer + Stammposition) · Note · Stärke · Fitness · Energie · Form · Moral · Potenzial.
// Klick wählt einen Spieler, zweiter Klick tauscht (Wechsel oder Positionstausch);
// Zeilen lassen sich auch ziehen – auf eine andere Zeile, einen Slot oder Bankspieler.
// =============================================================================
import { LeaderName } from '../../../components/player/LeaderMark';
import { FitnessIcon, FormIcon, FreshnessIcon, MoraleIcon, fitness100, form100, playerMorale100 } from '../../../components/status';
import Icon from '../../../components/Icon';
import { grade } from '../../../engine/match/finish';
import type { MatchSim } from '../../../engine/match/sim';
import { onPitch } from '../../../engine/match/state';
import type { MPlayer, Side } from '../../../engine/match/types';
import { ScoutStarBar } from '../../../views/shared';
import { vColor } from '../../../ui/format';
import { fmtGrade, gradeCls, gradeEarly } from '../board/LineupBoard';
import { draftPlayers, draftStrength, playerSlot, type Draft } from './draft';
import { PosTag } from '../../../components/PosBadge';
import FaceThumb from '../../../components/FaceThumb';
import { POSITION_NAMES_DE } from '../../../engine/positions';
import type { PointerEvent as RPE } from 'react';
import type { DndState } from '../useDnd';

export function PlayerTable({ sim, side, d, sel, drag, down, onPick, onPlayer }: {
  sim: MatchSim; side: Side; d: Draft; sel: string | null; drag: DndState; down: (e: RPE, key: string) => void;
  onPick: (id: string) => void; onPlayer: (id: string) => void;
}) {
  const { field, benchList } = draftPlayers(sim, side, d);
  const nowOn = new Set(onPitch(sim.team(side)).map((m) => m.id));
  const early = gradeEarly(sim);
  const row = (m: MPlayer, onField: boolean) => {
    const sid = playerSlot(d, m.id);
    const pos = sid ? d.slots.find((s) => s.id === sid)?.position ?? m.pos : null;
    const tag = onField && !nowOn.has(m.id) ? 'rein' : !onField && nowOn.has(m.id) ? 'raus' : null;
    const st = onField ? draftStrength(sim, side, d, m.id) : Math.round(m.p.overall);
    const playing = nowOn.has(m.id) || m.minuteIn > 0;
    return (
      <tr key={m.id} className={`tm-cs-row ${onField ? 'field' : 'bench'} ${sel === m.id ? 'sel' : ''} ${tag ?? ''} ${drag?.over === m.id ? 'over' : ''} ${drag?.key === m.id ? 'dragging' : ''}`}
        data-dnd={m.id} data-pid={m.id} onPointerDown={(e) => down(e, m.id)} tabIndex={0} onClick={() => onPick(m.id)} onKeyDown={(e) => { if (e.key === 'Enter') onPick(m.id); }}>
        <td className="tm-c-pos">{onField && pos ? <PosTag pos={pos} /> : <span className="tm-bench-word">Bank</span>}</td>
        <td className="pl-c-player">
          <span className="pl-player">
            <span className="pl-face"><FaceThumb p={m.p} size={136 / 3} /></span>
            <span className="pl-who">
              <span className="pl-name">
                <button type="button" className="tm-plink tm-name pl-pname" onClick={(e) => { e.stopPropagation(); onPlayer(m.id); }}><LeaderName p={m.p}>{m.p.fullName}</LeaderName></button>
                {tag && <span className={`tm-tag ${tag}`}>{tag}</span>}
                {m.injured && <Icon name="injury" size={18} />}
                {m.yellow > 0 && <i className="ms-card y" />}
              </span>
              <span className="pl-sub">{m.p.shirtNumber ? <b className="tm-nr">{m.p.shirtNumber}</b> : null}{POSITION_NAMES_DE[m.p.naturalPosition] ?? m.p.naturalPosition}</span>
            </span>
          </span>
        </td>
        <td className="ctr">{early || !playing ? <span className="tm-dim">–</span> : <span className={`ms-grade ${gradeCls(grade(sim, m))}`}>{fmtGrade(grade(sim, m))}</span>}</td>
        <td className="ctr mk-num"><b className="mk-ov" style={{ color: vColor(st) }}>{st}</b></td>
        <td className="ctr"><FitnessIcon value={fitness100(m.p)} size={20} /></td>
        <td className="ctr"><FreshnessIcon kind="kraft" value={Math.round(m.energy)} size={20} /></td>
        <td className="ctr"><FormIcon value={form100(m.p)} size={20} /></td>
        <td className="ctr"><MoraleIcon value={playerMorale100(m.p)} size={20} /></td>
        <td className="nowrap"><ScoutStarBar p={m.p} /></td>
      </tr>
    );
  };
  const head = (label: string, w: string, cls = '', title?: string) => <th className={`${w} ${cls}`} title={title}>{label}</th>;
  return (
    <div className="tm-cs-table mk pl own tm-pl">
      <div className="mk-scroll tm-cs-list">
        <table className="dtable mk-table pl-table">
          <thead><tr>
            {head('Pos.', 'pl-w-slot', '', 'Position im Spiel')}
            {head('Spieler', 'pl-w-player', '', 'Name (darunter Rückennummer und Stammposition)')}
            {head('Note', 'pl-w-note', 'ctr', 'Note in diesem Spiel')}
            {head('Stärke', 'pl-w-ov', 'ctr', 'Stärke auf der Position')}
            {head('Fitness', 'pl-w-icon-s', 'ctr')}
            {head('Energie', 'pl-w-icon-s', 'ctr', 'Kraft im Spiel')}
            {head('Form', 'pl-w-icon-s', 'ctr')}
            {head('Moral', 'pl-w-icon-s', 'ctr')}
            {head('Potenzial', 'pl-w-pot', '')}
          </tr></thead>
          <tbody>{field.map((m) => row(m, true))}</tbody>
          <tbody>
            <tr className="tm-sec-row"><td colSpan={9}>Ersatzbank</td></tr>
            {benchList.map((m) => row(m, false))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
