// Reiter „Kader“: Kadertabelle wie im Transfermarkt (Klick wählt, Doppelklick = Spielerprofil,
// „Verhandeln“ für den gewählten Spieler in der Kopfzeile) | Kaderstruktur | Vertragslage
import { PlayerTable, type PlCol } from '../playerList/PlayerTable';
import { PlayerCell } from '../playerList/PlayerListCells';
import { NatFlagTip } from '../competition/CountryFlag';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { LeaderName } from '../player/LeaderMark';
import { useState } from 'react';
import { activeTalks, talkBlocker } from '../../game/transferTalks';
import { Player } from '../../types';
import { DashBox, Empty, KV, Kpi, Meter } from '../../ui/DashPage';
import { fmtPrice, vColor } from '../../ui/format';
import { GROUP_DE, ScoutStarBar, ScoutStars, avg, groupOf, monthsUntil, scoutMid } from '../../views/shared';
import { ClubTabProps } from './shared';
import PosBadge from '../PosBadge';
import { ovSpan, shownPlayer } from '../../game/knowledge';
import { EstAvg, EstValue } from '../EstValue';
import { valueSpan } from '../../game/knownMoney';
import { knowCtx } from '../../game/playerPool';
import { EstMoney } from '../EstMoney';

const GROUP_ORDER = ['GK', 'DEF', 'MID', 'ATT'];
const IDEAL: Record<string, number> = { GK: 2, DEF: 6, MID: 6, ATT: 4 };

export default function SquadTab({ g, d, openPlayer, onTalk, talkErr }: ClubTabProps & { onTalk: (id: string) => void; talkErr: string | null }) {
  const [sel, setSel] = useState<string | null>(null);
  const [grp, setGrp] = useState('all');
  const today = g.calendar.currentDate;
  // Fremde Vereine: Schätzung (game/knowledge.ts) – sortiert/gemittelt nach der Mitte der Spanne.
  const all = d.squad.map((p) => shownPlayer(g, p));
  // Marktwert fremder Spieler als Spanne (game/knownMoney.ts); Sortierung nach der Mitte.
  const kctx = knowCtx(g);
  const val = new Map(all.map((p) => [p.id, valueSpan(g, p, kctx)]));
  if (!all.length) {
    return (
      <DashBox title="Kader" icon="squad" span={3} rows={2}>
        <Empty icon="squad">Für {d.name} liegt kein detaillierter Kader vor. Der Verein spielt in einer rein simulierten Liga – die Scouts kennen nur die Gesamtstärke (Ø {d.strength}).</Empty>
      </DashBox>
    );
  }
  const mid = new Map(all.map((p) => [p.id, scoutMid(p, g)]));
  const potOf = (p: Player) => mid.get(p.id) ?? scoutMid(p, g);
  // Grundreihenfolge: Mannschaftsteil, darin Stärke; Spaltenköpfe sortieren um (Paket 5, Vorbild Transfermarkt).
  const list = all.filter((p) => grp === 'all' || groupOf(p) === grp)
    .sort((a, b) => GROUP_ORDER.indexOf(groupOf(a)) - GROUP_ORDER.indexOf(groupOf(b)) || b.overall - a.overall);
  const club = d.crestClub;
  const cols: PlCol<Player>[] = [
    { k: 'nr', head: 'Nr.', w: 'pl-w-nr', cls: 'ctr mk-num', sort: (p) => p.shirtNumber || 999, cell: (p) => <span className="muted">{p.shirtNumber || ''}</span> },
    { k: 'name', head: 'Spieler', w: 'pl-w-player', sort: (p) => `${p.lastName} ${p.fullName}`,
      cell: (p) => <PlayerCell r={{ id: p.id, name: p.fullName, pos: p.naturalPosition, age: p.age, player: p }} club={club}
        sub={<>{POSITION_NAMES_DE[p.naturalPosition] ?? p.naturalPosition}{p.transferListed && <> · <span className="pl-squadrole xi">Transferliste</span></>}</>} /> },
    { k: 'age', head: 'Alter', w: 'pl-w-age', cls: 'ctr mk-num', sort: (p) => p.age, cell: (p) => p.age },
    { k: 'nat', head: 'Nat.', w: 'pl-w-nat', cls: 'ctr', cell: (p) => <span className="mk-nat"><NatFlagTip nat={p.nationality} height={64 / 3} /></span> },
    { k: 'pos', head: 'Pos.', w: 'pl-w-pos', cls: 'nowrap pl-c-pos', cell: (p) => <PosBadge p={p} count /> },
    { k: 'ovr', head: 'Stärke', w: 'pl-w-ov', cls: 'ctr mk-num nowrap', sort: (p) => ovSpan(p).mid, desc: true, cell: (p) => <b className="mk-ov"><EstValue s={ovSpan(p)} /></b> },
    { k: 'pot', head: 'Potenzial', w: 'pl-w-pot', cls: 'nowrap', sort: potOf, desc: true, cell: (p) => <ScoutStarBar p={p} /> },
    { k: 'val', head: 'Marktwert', w: 'pl-w-money', cls: 'nowrap', sort: (p) => val.get(p.id)?.mid ?? 0, desc: true, cell: (p) => <b className="pl-money"><EstMoney s={val.get(p.id) ?? valueSpan(g, p, kctx)} kind="price" /></b> },
    { k: 'ctr', head: 'Vertrag', w: 'pl-w-rest', cls: 'ctr mk-num nowrap', sort: (p) => p.contract.expiryDate, help: 'Restlaufzeit in Monaten',
      cell: (p) => <span className="muted">{monthsUntil(today, p.contract.expiryDate)} M.</span> },
  ];
  const running = new Set(activeTalks(g).map((t) => t.playerId));
  const selP = list.find((p) => p.id === sel);
  const selBlock = selP && !running.has(selP.id) ? talkBlocker(g, selP) : null;
  const expiring = all.filter((p) => monthsUntil(today, p.contract.expiryDate) <= 12).sort((a, b) => b.overall - a.overall);
  const unhappy = all.filter((p) => p.transferListed || p.contract.satisfaction < 60).sort((a, b) => b.overall - a.overall);

  return (
    <>
      <DashBox title={`Kader (${all.length})`} icon="squad" span={2} rows={2} flush
        right={<span className="dbtnrow">
          {!d.isPlayerClub && selP && <button className={`dchip ${selBlock ? '' : 'on'}`} title={selBlock ?? 'Transferverhandlung starten'} aria-disabled={!!selBlock || undefined}
            onClick={() => { if (!selBlock) onTalk(selP.id); }}>{running.has(selP.id) ? `${selP.lastName}: fortsetzen` : `Mit ${selP.lastName} verhandeln`}</button>}
          <button className={`dchip ${grp === 'all' ? 'on' : ''}`} onClick={() => setGrp('all')}>Alle</button>
          {GROUP_ORDER.map((k) => <button key={k} className={`dchip ${grp === k ? 'on' : ''}`} onClick={() => setGrp(k)}>{GROUP_DE[k]}</button>)}
        </span>}>
        <PlayerTable rows={list} rowId={(p) => p.id} cols={cols} selectedId={sel} onSelect={setSel} onOpen={openPlayer} />
      </DashBox>

      <DashBox title="Kaderstruktur" icon="dashKader">
        <div className="dkpis">
          <Kpi value={<EstAvg e={d.eleven} fallback={d.strength} />} label="Ø Stärke Elf" />
          <Kpi value={avg(all.map((p) => p.age)).toFixed(1)} label="Ø Alter" />
        </div>
        {GROUP_ORDER.map((k) => {
          const xs = all.filter((p) => groupOf(p) === k);
          return <Meter key={k} label={`${GROUP_DE[k]} (${xs.length})`} value={xs.length} max={IDEAL[k] + 2}
            text={xs.length ? `Ø ${Math.round(avg(xs.map((p) => p.overall)))}` : '–'} color={xs.length < IDEAL[k] ? 'var(--red)' : undefined} />;
        })}
        <KV k="Unter 23 Jahren" v={all.filter((p) => p.age < 23).length} />
        <KV k="Über 30 Jahre" v={all.filter((p) => p.age > 30).length} />
      </DashBox>

      <DashBox title="Vertragslage" icon="contracts" right={d.isPlayerClub ? undefined : 'Gelegenheiten'}>
        <div className="dsec">Vertrag endet in 12 Monaten ({expiring.length})</div>
        {expiring.length ? expiring.slice(0, 4).map((p) => (
          <div key={p.id} data-pid={p.id} className="dlist-row clickable" onClick={() => openPlayer(p.id)}>
            <PosBadge p={p} compact /><span className="grow"><LeaderName p={p}>{p.fullName}</LeaderName></span>
            <EstValue className="val" s={ovSpan(p)} />
          </div>
        )) : <div className="dnote">Niemand.</div>}
        <div className="dsec">Wechselwillig oder auf der Transferliste ({unhappy.length})</div>
        {unhappy.length ? unhappy.slice(0, 4).map((p) => (
          <div key={p.id} data-pid={p.id} className="dlist-row clickable" onClick={() => openPlayer(p.id)}>
            <PosBadge p={p} compact /><span className="grow"><LeaderName p={p}>{p.fullName}</LeaderName></span>
            <EstValue className="val" s={ovSpan(p)} />
          </div>
        )) : <div className="dnote">Alle Spieler sind zufrieden.</div>}
        {talkErr && <div className="dnote mt8" style={{ color: 'var(--red)', fontWeight: 700 }}>{talkErr}</div>}
      </DashBox>
    </>
  );
}
