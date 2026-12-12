// =============================================================================
// Spielerinfo-Box rechts neben der Tabelle (Transfermarkt › Transfermarkt, Wunsch Pascal,
// Mockup „#8“): Kopf mit Gesicht vor dem Vereinswappen, Empfehlung als Band, Stärke und
// Potenzial, Charakter als Kacheln, „Das weiß dein Scout“, Preisblock und zwei Reihen
// Knöpfe (Beobachten/Scouten, Mit Verein/Mit Spieler verhandeln – Knöpfe verschwinden nie,
// gesperrt sind sie grau mit Grund). Daten: game/marketInfoBox.ts. CSS 28-marketinfo.css.
// =============================================================================
import { useMemo, useState } from 'react';
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { tr } from '../../i18n';
import { marketInfoFor, tileLabel, type DealButton, type InfoTile, type MarketInfoBox as Box, type ScoutPoint } from '../../game/marketInfoBox';
import type { MarketInfo } from '../../game/marketView';
import type { PoolRow } from '../../game/playerPool';
import { poolRows } from '../../game/playerPool';
import { moveToList, unwatch } from '../../game/watchlist';
import { openScoutOrder } from '../../components/scouting/ScoutOrder';
import { startTalk } from '../../game/transferTalks';
import { materializeWorldPlayer } from '../../game/worldPool';
import { openContractScreen } from '../../screens/contract/contractOpen';
import PlayerAvatar from '../../components/PlayerAvatar';
import ClubCrest from '../../components/ClubCrest';
import { ClubLink } from '../../components/club/ClubLink';
import { PosTag } from '../../components/PosBadge';
import { NatFlagTip, CountryName } from '../../components/competition/CountryFlag';
import { StarRating } from '../../components/StarRating';
import { useFloatTip } from '../../components/status/StatusTip';
import Icon from '../../components/Icon';
import { countryInfo, countryOfNat } from '../../data/countryFlags';
import { playablePositions } from '../../ui/positionBadges';
import { fmtPriceFullRange, fmtWageFullRange } from '../../ui/format';
import { InfoTip } from '../../ui/InfoTip';
import { clubObj } from './pool/poolParts';
import { CharacterScale } from '../../components/player/CharacterScale';
import type { CharacterLevel } from '../../game/characterView';
import { personOf } from '../../game/person';

/** Positionen als eckige Marken: volle Spieler wie PosBadge (bis zwei), sonst die Hauptposition. */
function PosMarks({ p, pos }: { p?: Player; pos: string }) {
  const list = p ? playablePositions(p).slice(0, 2).map((e) => e.pos) : [pos];
  return <>{(list.length ? list : [pos]).map((x) => <PosTag key={x} pos={x} />)}</>;
}

function Head({ g, b }: { g: Game; b: Box }) {
  const club = b.clubId ? clubObj(g, b.clubId, poolRows(g).clubs) : undefined;
  const key = countryOfNat(b.nat || 'GER');
  const land = key ? countryInfo(key).name : b.nat;
  const who = b.player ?? ({ id: b.id, face: b.row.face, dateOfBirth: `${b.row.born}-07-01`, age: b.age, fullName: b.name } as unknown as Player);
  return (
    <div className="mib-head">
      <div className="mib-portrait">
        <div className="mib-crest">
          {club ? <ClubCrest club={club} size={116} /> : (
            <svg viewBox="2 1 20 22" width={116} height={134} aria-hidden="true" className="mib-crest-none">
              <path d="M3 2H21V10C21 16 17 20 12 22C7 20 3 16 3 10Z" />
            </svg>
          )}
        </div>
        <div className="mib-face"><PlayerAvatar key={b.id} player={who} club={club} size={134} priority /></div>
      </div>
      <div className="mib-id">
        <div className="mib-marks"><PosMarks p={b.player} pos={b.row.pos} />{b.status.map((s) => <span key={s} className="mib-status">{s}</span>)}</div>
        <div className="mib-namebox"><h3 className={`mib-name${b.name.length > 18 ? ' xlong' : b.name.length > 13 ? ' long' : ''}`} title={b.name}>{b.name}</h3></div>
        <div className="mib-line"><NatFlagTip nat={b.nat} /><span>{b.age} Jahre · <CountryName country={key}>{land}</CountryName></span></div>
        <div className="mib-line mib-club">
          {club ? <ClubLink id={club.id}><span className="mib-club-in"><ClubCrest club={club} size={20} /><span>{club.name}</span></span></ClubLink>
            : <span className="mib-free">vereinslos</span>}
        </div>
      </div>
    </div>
  );
}

function Tile({ t }: { t: InfoTile }) {
  const tip = useFloatTip(() => <><b>{t.label}: </b><span className="st-tip-val">{t.word}</span><div className="mk-tip-note">{t.info}</div></>, t.word);
  return (
    <span {...tip.handlers} tabIndex={0} className={`mib-tile ${t.tone}`} aria-label={`${t.label}: ${t.word}`}>
      <span className="mib-tile-l">{tileLabel(t.label)}</span>
      <CharacterScale e={{ level: (t.lv ?? null) as CharacterLevel | null, levelHi: t.hi as CharacterLevel | undefined, word: t.word }} />
      <b className="mib-tile-w">{t.word}</b>
      {tip.layer}
    </span>
  );
}

function Bullet({ s }: { s: ScoutPoint }) {
  return (
    <li className="mib-pt">
      <span className={`mib-b ${s.kind === '+' ? 'plus' : s.kind === '-' ? 'minus' : 'dot'}`} aria-label={s.kind === '+' ? 'positiv' : s.kind === '-' ? 'negativ' : 'neutral'}>
        {s.kind === '+' ? '+' : s.kind === '-' ? '−' : <i />}
      </span>
      <span>{s.text}</span>
    </li>
  );
}

function Deal({ b, onClick }: { b: DealButton; onClick: () => void }) {
  return (
    <button type="button" className={`mib-deal ${b.look}`} aria-disabled={!b.action || undefined} title={b.tip} onClick={() => { if (b.action) onClick(); }}>
      <span className="mib-deal-t">{b.label}</span>
      <span className="mib-deal-s">{b.sub}</span>
    </button>
  );
}

/** Zeile Arbeitserlaubnis im Preisblock: ja/nein + Kurzgrund, Aufschlüsselung im Tooltip. */
function PermitRow({ pm }: { pm: NonNullable<Box['permit']> }) {
  const tip = useFloatTip(() => <><b>Arbeitserlaubnis: </b><span className="st-tip-val">{pm.short}</span>{pm.lines.map((l) => <div key={l} className="mk-tip-note">{l}</div>)}</>, pm.short);
  return (
    <span className="mib-kv mib-permit" {...tip.handlers} tabIndex={0} aria-label={`Arbeitserlaubnis: ${pm.short}`}>
      <span>Arbeitserlaubnis</span><b className={pm.ok ? 'ok' : 'bad'}>{pm.ok ? 'ja' : 'nein'}{pm.brief ? ` · ${pm.brief}` : ''}</b>
      {tip.layer}
    </span>
  );
}

export function MarketInfoBox({ g, id, row, info, onChange }: { g: Game; id: string; row?: PoolRow; info?: MarketInfo; onChange: () => void }) {
  const [msg, setMsg] = useState<{ id: string; text: string } | null>(null);
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const b = useMemo(() => marketInfoFor(g, id, row, info), [g, id, row, info, tick, g.calendar.currentDate, personOf(g).scouting?.jobs.length, personOf(g).scouting?.queue?.length, (personOf(g).transferTalks ?? []).length]);
  if (!b) return <div className="mib mib-empty">Wähle links einen Spieler.</div>;
  const note = msg?.id === b.id ? msg.text : b.note;
  const refresh = () => { setTick((n) => n + 1); onChange(); };

  // Beobachten → Standardliste „Beobachtet“, sonst Beobachtung beenden (game/watchlist.ts).
  const watch = () => {
    const e = b.watched ? (unwatch(g, [b.id]), null) : moveToList(g, [b.id]);
    setMsg(e ? { id: b.id, text: e } : null);
    refresh();
  };
  const scout = () => {
    const r = b.row;
    // Dauer wählen (components/scouting/ScoutOrder.tsx)
    openScoutOrder({ id: r.id, name: r.name, clubName: g.clubs[r.clubId]?.name ?? poolRows(g).clubs.get(r.clubId)?.name ?? '', abroad: r.country !== 'Deutschland', youth: r.youth,
      done: (text) => { setMsg(text ? { id: r.id, text } : null); refresh(); } });
  };
  const deal = (d: DealButton) => {
    if (d.action === 'talk' && b.talkId) { openContractScreen({ kind: 'transfer', talkId: b.talkId }); return; }
    const p = b.player && g.players[b.id] ? b.player : materializeWorldPlayer(g, b.id);
    if (!p) { setMsg({ id: b.id, text: 'Spieler nicht gefunden.' }); return; }
    const r = startTalk(g, p.id, d.action === 'club' ? { preContract: false } : {});
    if (typeof r === 'string') { setMsg({ id: b.id, text: r }); refresh(); return; }
    setMsg(null); refresh(); openContractScreen({ kind: 'transfer', talkId: r.id });
  };
  const sc = b.scouting;
  const scoutBusy = sc.state === 'running' || sc.state === 'queued';
  const exact = b.strength.exact;

  return (
    <div className="mib" aria-label={`Spielerinfo ${b.name}`}>
      <Head g={g} b={b} />
      <div className={`mib-rec t${b.rec.tone}`}>
        <span className="mib-rec-n">{b.rec.grade}</span>
        <div className="mib-rec-txt"><b>{b.rec.text}</b><span>Empfehlung deines Scouts</span></div>
      </div>
      <div className="mib-keys">
        <div className="mib-key"><span>Stärke<InfoTip k="staerke" /></span><b className="mib-key-v">{exact ? b.strength.mid : `${b.strength.lo}–${b.strength.hi}`}</b></div>
        <div className="mib-key"><span>Potenzial<InfoTip k="potenzial" /></span><StarRating lo={b.potential.lo} hi={b.potential.hi} size={30} label="Potenzial" /></div>
      </div>
      {b.tiles.length > 0 && (
        <section className="mib-sec">
          <h4 className="mib-h">Charakter und Einstellung</h4>
          <div className="mib-tiles">{b.tiles.map((t) => <Tile key={t.key} t={t} />)}</div>
        </section>
      )}
      <section className="mib-sec">
        <h4 className="mib-h">Das weiß dein Scout</h4>
        <ul className="mib-pts">{b.scout.map((s) => <Bullet key={s.text} s={s} />)}</ul>
      </section>
      <div className="mib-fill" />
      <div className="mib-price">
        {b.price.map((l) => (
          <div key={l.label} className="mib-kv"><span>{l.label}</span>
            <b>{l.kind === 'text' ? l.text : l.kind === 'fee' ? fmtPriceFullRange(l.lo!, l.hi!) : fmtWageFullRange(l.lo!, l.hi!)}</b></div>
        ))}
        {b.permit && <PermitRow pm={b.permit} />}
      </div>
      <div className="mib-row">
        <button type="button" className={`mib-small ${b.watched ? 'on' : ''}`} aria-pressed={b.watched} onClick={watch}
          title={b.watched ? `Steht in deiner Beobachtungsliste „${b.watchList === 'Beobachtet' ? tr(b.watchList) : b.watchList}“ (Transfermarkt › Beobachtung). Klick beendet die Beobachtung.` : 'In die Beobachtungsliste „Beobachtet“ setzen (Transfermarkt › Beobachtung).'}>
          <Icon name="eyeMono" size={20} />{b.watched ? 'Wird beobachtet' : 'Beobachten'}
        </button>
        <button type="button" className={`mib-small ${scoutBusy ? 'on' : ''}`} aria-pressed={scoutBusy} disabled={scoutBusy} title={sc.tip} onClick={scout}>
          <Icon name="search" size={20} />{sc.state === 'running' ? 'Wird gescoutet' : sc.state === 'queued' ? 'Vorgemerkt' : sc.state === 'full' ? 'Vormerken' : 'Scouten'}
        </button>
      </div>
      <div className="mib-row">
        <Deal b={b.club} onClick={() => deal(b.club)} />
        <Deal b={b.pl} onClick={() => deal(b.pl)} />
      </div>
      <div className="mib-note">{note ?? ''}</div>
    </div>
  );
}
