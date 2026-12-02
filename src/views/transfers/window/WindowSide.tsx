// =============================================================================
// Transferbilanz: linke Spalte (Liga + „Transfer des Fensters“) und die
// Nachrichten-Kästen Vertragsverlängerungen / Gerüchteküche / Trainerkarussell.
// =============================================================================
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import { ovSpan, spanText, suitSpan } from '../../../game/knowledge';
import { ClubLink } from '../../../components/club/ClubLink';
import type { Game } from '../../../game/state';
import type { TLNews, TLRow } from '../../../game/transferLogView';
import type { Position } from '../../../types';
import { vColor } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import type { InfoKey } from '../../../data/infoTexts';
import { AnyCrest, Face, feeText, fmtDate, PotStars } from './parts';
import PosBadge from '../../../components/PosBadge';
import { NatFlag } from '../../../components/competition/CountryFlag';

/** Positionen mit Stärke: Stammposition + bis zu zwei Nebenpositionen. */
function positionsOf(r: TLRow, g: Game): { pos: string; v: number; t: string }[] {
  const p = r.player;
  if (!p) return [{ pos: r.e.pos, v: r.e.ov, t: String(r.e.ov) }];
  // Fremde Spieler: Schätzung (game/knowledge.ts).
  const sp = (pos: Position, i: number) => (i === 0 ? ovSpan(p, g) : suitSpan(p, pos, g));
  const list: Position[] = [p.naturalPosition, ...(p.secondaryPositions ?? []).filter((x) => x !== p.naturalPosition)].slice(0, 3);
  return list.map((pos, i) => { const s = sp(pos, i); return { pos, v: s.mid, t: spanText(s) }; });
}

export function WindowSide({ g, league, label, top, onOpen }: { g: Game; league: string; label: string; top?: TLRow; onOpen: (id: string) => void }) {
  return (
    <aside className="tw-side">
      <div className="tw-league">
        <div className="tw-league-name">{league}</div>
        <div className="tw-league-sub">Transferfenster {label}</div>
      </div>
      <div className="tw-sec">Transfer des Fensters<InfoTip k="transferbilanz" /></div>
      {top ? (
        <div className="tw-totw">
          <div className={`tw-totw-pic ${top.player ? 'clickable' : ''}`} onClick={() => top.player && onOpen(top.e.p)}>
            <Face g={g} row={top} size={150} />
            <span className="tw-totw-crest"><ClubLink id={top.toId}><AnyCrest g={g} id={top.toId} size={68} /></ClubLink></span>
          </div>
          <div className={`tw-totw-name ${top.player ? 'clickable' : ''}`} onClick={() => top.player && onOpen(top.e.p)}>{top.e.n}</div>
          <div className="tw-kv"><span>Nationalität</span><b><NatFlag nat={top.e.nat} height={16} /></b></div>
          <div className="tw-kv"><span>Potenzial</span><b><PotStars r={top} /></b></div>
          <div className="tw-kv"><span>Position</span><b className="tw-posrow">{positionsOf(top, g).map((x) => <PosBadge key={x.pos} pos={x.pos} />)}</b></div>
          <div className="tw-kv"><span>Stärke</span><b className="tw-posrow">{positionsOf(top, g).map((x) => <span key={x.pos} className="tw-posv" style={{ color: vColor(x.v) }}>{x.t}</span>)}</b></div>
          <div className="tw-kv"><span>Alter</span><b>{top.e.age}</b></div>
          <div className="tw-kv"><span>Ablöse</span><b>{feeText(top)}</b></div>
          <div className="tw-kv"><span>Vertragsende</span><b>{fmtDate(top.expiry)}</b></div>
          <p className="tw-totw-text"><PlayerLink id={top.e.p}>{top.e.n}</PlayerLink> wechselt von <ClubLink id={top.fromId}>{top.fromName}</ClubLink> zu <ClubLink id={top.toId}>{top.toName}</ClubLink>.</p>
        </div>
      ) : <div className="tw-empty">Kein Wechsel in diesem Fenster.</div>}
    </aside>
  );
}

export function NewsList({ g, items, empty, onOpen }: { g: Game; items: TLNews[]; empty: string; onOpen: (id: string) => void }) {
  if (!items.length) return <div className="tw-empty sm">{empty}</div>;
  return (
    <div className="tw-news">
      {items.map((x) => (
        <div key={x.key} className={`tw-news-row ${x.clubId === g.managedClubId ? 'me' : ''}`}>
          <ClubLink id={x.clubId}><span className="tw-news-crest"><AnyCrest g={g} id={x.clubId} size={34} /></span></ClubLink>
          <span className={`tw-news-text ${x.playerId && g.players[x.playerId] ? 'clickable' : ''}`}
            onClick={() => x.playerId && g.players[x.playerId] && onOpen(x.playerId)}>{x.text}</span>
        </div>
      ))}
    </div>
  );
}

export function NewsBox({ title, info, children }: { title: string; info?: InfoKey; children: React.ReactNode }) {
  return (
    <section className="tw-box">
      <div className="tw-box-h">{title}{info && <InfoTip k={info} />}</div>
      <div className="tw-box-b">{children}</div>
    </section>
  );
}
