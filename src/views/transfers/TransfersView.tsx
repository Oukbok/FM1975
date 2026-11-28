import ClubCrest from '../../components/ClubCrest';
import { ClubLink } from '../../components/club/ClubLink';
import { ClubByName, LinkedText } from '../../ui/LinkedText';
import PlayerModal from '../../components/PlayerModal';
import { CalendarEngine } from '../../engine/calendar';
import { getAvailablePlayers } from '../../engine/transfers';
import { activeTalks, sellerOf, startTalk, talkBlocker, TransferTalk } from '../../game/transferTalks';
import { openContractScreen } from '../../screens/contract/contractOpen';
import { Game } from '../../game/state';
import { Player } from '../../types';
import { YouthScoutBox } from './YouthScoutBox';
import { DashBox, DashPage, Empty, KV, Kpi, Meter } from '../../ui/DashPage';
import { fmtDM, vColor, fmtPrice, wageHead } from '../../ui/format';
import { GROUP_DE, PlayerRow, ScoutStars, avg, groupOf, monthsUntil, scoutMid, squadOf } from '../shared';
import { useState } from 'react';
import { SubTabsPage, useSubTab } from '../../ui/SubTabs';
import { InfoTip } from '../../ui/InfoTip';
import { PlayerSearchModal } from './search/PlayerSearchModal';
import { TransferWindowModal } from './window/TransferWindowModal';
import { activeCount, runSearch, type SearchCriteria } from '../../game/playerSearch';
import PosBadge from '../../components/PosBadge';
import FaceThumb from '../../components/FaceThumb';
import { NatFlag } from '../../components/competition/CountryFlag';
import { CommittedBox, LoansBox, RunningTalksBox } from './NegotiationsOverview';
import { MarketTable } from './MarketTable';
import { MarketInfoBox } from './MarketInfoBox';
import { watchIds } from '../../game/watchlist';
import { poolRows } from '../../game/playerPool';
import { worldPreviewPlayer } from '../../game/worldPool';
import { EMPTY_FILTER, FilterButton, filterCount, passes, type MarketFilter } from './MarketFilter';
import { marketInfoRows, rowsFor } from '../../game/marketView';
import { homeCountryOf } from '../../game/state';
import { incomingOffers } from '../../game/incomingOffers';

/** Nationalität der Einheimischen (für „Herkunft“ im Filter). */
const homeNat = (g: Game): string => homeCountryOf(g).toUpperCase();
/** Obergrenzen für „Transferwert bis“ (1975-Basis). */
const VALUE_STEPS = [50_000, 100_000, 200_000, 400_000, 700_000, 1_000_000, 1_500_000, 2_500_000, 4_000_000];

// =============================================================================
// TRANSFERS — Transfermarkt, Beobachtung (Scouting-Vorschläge), Verhandlungen
// =============================================================================
const GROUPS = ['GK', 'DEF', 'MID', 'ATT'];
const IDEAL: Record<string, number> = { GK: 2, DEF: 6, MID: 6, ATT: 4 };

/** Vereins-Bedarf je Mannschaftsteil: Anzahl und Ø Stärke gegen Richtwert. */
function needs(g: Game) {
  const sq = squadOf(g);
  return GROUPS.map((k) => {
    const xs = sq.filter((p) => groupOf(p) === k);
    return { k, n: xs.length, avg: Math.round(avg(xs.map((p) => p.overall))), short: xs.length < IDEAL[k] };
  });
}

function usePlayerModal(g: Game) {
  const [sel, setSel] = useState<string | null>(null);
  const p = sel ? g.players[sel] ?? worldPreviewPlayer(g, sel) ?? null : null; // Weltspieler: Vorschau-Profil wie im Spielerpool
  const modal = p ? (
    <PlayerModal player={p} club={g.clubs[p.clubId]} squad={g.clubs[p.clubId]?.playerIds.map((id) => g.players[id])}
      today={g.calendar.currentDate} season={g.season} onClose={() => setSel(null)} />
  ) : null;
  return { open: setSel, modal };
}

/** Verhandlung öffnen (neu starten oder fortsetzen). */
function useTalk(g: Game, onChange: () => void) {
  const [err, setErr] = useState<string | null>(null);
  const open = (playerId: string) => {
    const r = startTalk(g, playerId);
    if (typeof r === 'string') { setErr(r); return; }
    setErr(null); onChange(); openContractScreen({ kind: 'transfer', talkId: r.id });
  };
  // Verhandelt wird am Verhandlungstisch (screens/negotiation/TransferFlow.tsx).
  return { open, openTalk: (t: TransferTalk) => openContractScreen({ kind: 'transfer', talkId: t.id }), modal: null, err };
}

function TalkButton({ g, p, onTalk }: { g: Game; p: Player; onTalk: (id: string) => void }) {
  const running = activeTalks(g).some((t) => t.playerId === p.id);
  const block = running ? null : talkBlocker(g, p);
  return <button className={`dchip ${block ? '' : 'on'}`} title={block ?? undefined} disabled={!!block} onClick={() => onTalk(p.id)}>{running ? 'Fortsetzen' : 'Verhandeln'}</button>;
}

function NeedsBox({ g }: { g: Game }) {
  return (
    <DashBox title="Kaderbedarf" info="kaderbedarf" icon="dashKader">
      {needs(g).map((n) => (
        <Meter key={n.k} label={`${GROUP_DE[n.k]} · Ø ${n.avg || '–'}`} value={n.n} max={IDEAL[n.k] + 2}
          text={`${n.n} / ${IDEAL[n.k]}`} color={n.short ? 'var(--red)' : undefined} />
      ))}
      <div className="dnote mt8">Richtwert: 2 Torhüter, je 6 Abwehr- und Mittelfeldspieler, 4 Stürmer. Rot = zu dünn besetzt.</div>
    </DashBox>
  );
}

// --- TRANSFERMARKT ----------------------------------------------------------
export function TransfersView({ g, onDone }: { g: Game; onDone: () => void }) {
  const [grp, setGrp] = useSubTab<string>('transfers.markt', 'all');
  const { open, modal } = usePlayerModal(g);
  const talk = useTalk(g, onDone);
  const [search, setSearch] = useState<SearchCriteria | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bilanz, setBilanz] = useState(false);
  const all = search ? runSearch(g, search) : getAvailablePlayers(g.players, g.managedClubId);
  const [mf, setMf] = useState<MarketFilter>(EMPTY_FILTER);
  // Filter-Popup (Wunsch Pascal): nach dem Wissen des Stabs, vor dem Kürzen auf 60 Zeilen
  const grpRows = rowsFor(g, all.filter((p) => grp === 'all' || groupOf(p) === grp));
  const info = marketInfoRows(g, grpRows);
  const list = grpRows.filter((r) => passes(mf, r, info.get(r.id), homeNat(g))).slice(0, search ? 200 : 60);
  // Spielerinfo-Box (Wunsch Pascal „#8“): gewählte Zeile, beim Öffnen der erste Spieler (MarketTable).
  const [selId, setSelId] = useState<string | null>(null);
  const selRow = list.find((r) => r.id === selId) ?? list[0];


  // Drittes Menü: Mannschaftsteile (ui/SubTabs). Die Box hat keinen eigenen Kopf mehr (der Name steht
  // im Bereichskopf, Wunsch Pascal: mehr Zeilen) – Suche/Transferbilanz sitzen rechts in der Leiste.
  const tabs = [{ id: 'all', label: 'Alle', count: all.length },
    ...GROUPS.map((k) => ({ id: k, label: GROUP_DE[k], count: all.filter((p) => groupOf(p) === k).length }))];

  return (
    <SubTabsPage tabs={tabs} active={grp} onSelect={setGrp}
      extra={<>
        <FilterButton f={mf} onChange={setMf} valueSteps={VALUE_STEPS} />
        <span className="sub3-right">
          <button className={`dchip b3-s ${search ? 'on' : ''}`} onClick={() => setSearchOpen(true)}>Spieler suchen{search ? ` · ${activeCount(search)}` : ''}</button>
          {search && <button className="dchip b3-s" onClick={() => setSearch(null)} title="Wieder alle abgabebereiten Spieler zeigen">Suche aufheben</button>}
          <button className="dchip b3-s" onClick={() => setBilanz(true)}>Transferbilanz</button>
        </span>
      </>}>
    <DashPage className="mk-split">
      <DashBox bare title={search ? 'Suchergebnis' : 'Transfermarkt'} span={1} rows={2} flush className="mk-box-wide">
        {list.length ? <MarketTable g={g} rows={list} info={info} onOpen={open} selectedId={selRow?.id ?? null} onSelect={setSelId} filtered={!!search || grp !== 'all' || filterCount(mf) > 0}
          extra={<>
            {/* Transferbudget/Gehaltsspielraum stehen im Bereichskopf (shell/areaFacts.ts) */}
            <span className="mk-kv">Bedarf{needs(g).map((n) => <span key={n.k} className={`mk-need ${n.short ? 'short' : ''}`} title={`${GROUP_DE[n.k]}: ${n.n} von ${IDEAL[n.k]} · Ø ${n.avg || '–'}`}>{GROUP_DE[n.k]} {n.n}/{IDEAL[n.k]}</span>)}<InfoTip k="kaderbedarf" /></span>
          </>}
          action={(r) => r.player ? <TalkButton g={g} p={r.player} onTalk={talk.open} /> : null} />
          : <Empty icon="transfers">{filterCount(mf) ? 'Keine Spieler zu deinen Filtern.' : search ? 'Keine Spieler zu deiner Suche – lockere die Vorgaben.' : 'Derzeit keine Spieler auf dem Markt.'}</Empty>}
        {talk.err && <div className="dnote mk-err">{talk.err}</div>}
      </DashBox>
      <DashBox bare title="Spielerinfo" span={1} rows={2} className="mib-box">
        {selRow ? <MarketInfoBox g={g} id={selRow.id} row={selRow} info={info.get(selRow.id)} onChange={onDone} /> : <Empty icon="transfers">Kein Spieler gewählt.</Empty>}
      </DashBox>

      {modal}
      {talk.modal}
      {searchOpen && <PlayerSearchModal g={g} initial={search} onClose={() => setSearchOpen(false)} onSearch={(c) => { setSearch(c); setGrp('all'); setSearchOpen(false); }} />}
      {bilanz && <TransferWindowModal g={g} onClose={() => setBilanz(false)} />}
    </DashPage>
    </SubTabsPage>
  );
}

// --- BEOBACHTUNGSLISTE (Scouting-Vorschläge aus der Liga) --------------------
type ScoutMode = 'contract' | 'young' | 'need' | 'watch';
export function BeobachtungView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [mode, setMode] = useSubTab<ScoutMode>('transfers.beobachtung', 'need');
  const { open, modal } = usePlayerModal(g);
  const talk = useTalk(g, onChange);
  const today = g.calendar.currentDate;
  const others = Object.values(g.players).filter((p) => p.clubId && p.clubId !== g.managedClubId && g.clubs[p.clubId] && !p.isYouth);
  const ns = needs(g);
  const weakest = [...ns].sort((a, b) => (Number(b.short) - Number(a.short)) || a.avg - b.avg)[0];
  const lists: Record<ScoutMode, Player[]> = {
    need: others.filter((p) => groupOf(p) === weakest.k && p.overall > weakest.avg).sort((a, b) => b.overall - a.overall),
    contract: others.filter((p) => monthsUntil(today, p.contract.expiryDate) <= 12).sort((a, b) => b.overall - a.overall),
    young: others.filter((p) => p.age <= 21).sort((a, b) => scoutMid(b) - scoutMid(a) || b.overall - a.overall),
    watch: [],
  };
  // Beobachtungsliste (Knopf „Beobachten“ in der Spielerinfo-Box, game/watchlist.ts): volle Spieler und Weltspieler.
  const byId = new Map(poolRows(g).rows.map((r) => [r.id, r]));
  const watched = watchIds(g).map((id) => byId.get(id) ?? (g.players[id] ? rowsFor(g, [g.players[id]])[0] : undefined)).filter((r) => !!r && r.clubId !== g.managedClubId) as ReturnType<typeof rowsFor>;
  const list = lists[mode].slice(0, 50);
  const label: Record<ScoutMode, string> = { need: `Verstärkung ${GROUP_DE[weakest.k]}`, contract: 'Vertrag läuft aus', young: 'Junge Talente (bis 21)', watch: 'Beobachtet' };

  return (
    <SubTabsPage active={mode} onSelect={setMode}
      tabs={(['need', 'contract', 'young', 'watch'] as ScoutMode[]).map((m) => ({ id: m, label: label[m], count: m === 'watch' ? watched.length : lists[m].length }))}>
    <DashPage>
      <DashBox title={mode === 'watch' ? 'Deine Beobachtungsliste' : `Scouting-Vorschläge · ${label[mode]}`} info="beobachtung" span={2} rows={2} flush>
        {mode === 'watch'
          ? (watched.length ? <MarketTable g={g} rows={watched} onOpen={open} compact filtered action={(r) => r.player ? <TalkButton g={g} p={r.player} onTalk={talk.open} /> : null} />
            : <Empty icon="watchlist">Noch niemand auf der Liste. Im Transfermarkt setzt „Beobachten“ in der Spielerinfo einen Spieler hierher.</Empty>)
          : list.length ? <MarketTable g={g} rows={rowsFor(g, list)} onOpen={open} compact filtered action={(r) => r.player ? <TalkButton g={g} p={r.player} onTalk={talk.open} /> : null} /> : <Empty icon="watchlist">Keine passenden Spieler gefunden.</Empty>}
      </DashBox>

      <DashBox title="Auffällig" icon="trophy">
        <div className="dsec">Stärkster Spieler mit auslaufendem Vertrag</div>
        {lists.contract[0] ? <PlayerRow p={lists.contract[0]} sub={g.clubs[lists.contract[0].clubId]?.shortName} value={lists.contract[0].overall} onClick={() => open(lists.contract[0].id)} /> : <div className="dnote">–</div>}
        <div className="dsec">Größtes Talent der Liga</div>
        {lists.young[0] ? <PlayerRow p={lists.young[0]} sub={`${lists.young[0].age} J. · ${g.clubs[lists.young[0].clubId]?.shortName}`} value={lists.young[0].overall} onClick={() => open(lists.young[0].id)} /> : <div className="dnote">–</div>}
        <div className="dsec">Bester für {GROUP_DE[weakest.k]}</div>
        {lists.need[0] ? <PlayerRow p={lists.need[0]} sub={g.clubs[lists.need[0].clubId]?.shortName} value={lists.need[0].overall} onClick={() => open(lists.need[0].id)} /> : <div className="dnote">–</div>}
        {talk.err && <div className="dnote mt8" style={{ color: 'var(--red)', fontWeight: 700 }}>{talk.err}</div>}
      </DashBox>

      <YouthScoutBox g={g} onChange={onChange} />
      {modal}
      {talk.modal}
    </DashPage>
    </SubTabsPage>
  );
}

// --- AKTIVE VERHANDLUNGEN ---------------------------------------------------
type NegTab = 'uebersicht' | 'bilanz';
export function VerhandlungenView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [tab, setTab] = useSubTab<NegTab>('transfers.verhandlungen', 'uebersicht');
  const talk = useTalk(g, onChange);
  const running = activeTalks(g).filter((t) => t.phase !== 'agreed').length + incomingOffers(g).length;
  return (
    <SubTabsPage active={tab} onSelect={setTab}
      tabs={[{ id: 'uebersicht', label: 'Übersicht', count: running || undefined }, { id: 'bilanz', label: 'Meldungen & Bilanz' }]}>
      {tab === 'uebersicht' ? (
        <DashPage>
          <RunningTalksBox g={g} onOpen={talk.openTalk} onChange={onChange} />
          <CommittedBox g={g} onOpen={talk.openTalk} />
          <LoansBox g={g} />
          {talk.modal}
        </DashPage>
      ) : <NegotiationsLedger g={g} onChange={onChange} />}
    </SubTabsPage>
  );
}

function NegotiationsLedger({ g, onChange }: { g: Game; onChange: () => void }) {
  const club = g.clubs[g.managedClubId];
  const { open, modal } = usePlayerModal(g);
  const talk = useTalk(g, onChange);
  const talks = [...(g.transferTalks ?? [])].sort((a, b) => b.lastAction.localeCompare(a.lastAction));
  const PHASE: Record<string, string> = { club: 'Gespräch mit dem Verein', player: 'Gespräch mit dem Spieler', agreed: 'Einigung – Wechsel im nächsten Fenster', done: 'abgeschlossen', failed: 'gescheitert' };
  const news = g.messages.filter((m) => m.category === 'transfer' || m.category === 'contract');
  const moves = Object.values(g.players).flatMap((p) => (p.history?.transfers ?? [])
    .filter((t) => t.toClub === club.name || t.fromClub === club.name).map((t) => ({ p, t })))
    .sort((a, b) => b.t.date.localeCompare(a.t.date));
  const tx = club.finances.transactions ?? [];
  const spent = Math.abs(tx.filter((t) => t.category === 'transfer_expense').reduce((s, t) => s + t.amount, 0));
  const earned = tx.filter((t) => t.category === 'transfer_income').reduce((s, t) => s + t.amount, 0);
  const ownListed = squadOf(g).filter((p) => p.transferListed);
  const unsettled = squadOf(g).filter((p) => p.transferListed || p.contract.satisfaction < 60 || monthsUntil(g.calendar.currentDate, p.contract.expiryDate) <= 12)
    .sort((a, b) => a.contract.satisfaction - b.contract.satisfaction);

  return (
    <DashPage>
      <DashBox title="Verhandlungen & Meldungen" span={2} right={`${activeTalks(g).length} laufend`}>
        {talks.map((t) => {
          const pl = g.players[t.playerId];
          return (
            <div key={t.id} className="dlist-row clickable" onClick={() => talk.openTalk(t)}>
              <PosBadge p={pl} compact />
              <span className="grow"><b>{pl?.fullName ?? 'Spieler'}</b><span className="muted"> · <ClubLink id={t.sellerId}>{sellerOf(g, t.sellerId)?.shortName}</ClubLink> · {PHASE[t.phase]}</span></span>
              <span className="val" style={{ color: t.phase === 'failed' ? 'var(--red)' : t.phase === 'done' || t.phase === 'agreed' ? 'var(--green)' : 'var(--accent)' }}>{t.phase === 'club' && t.round ? fmtPrice(t.currentAsk) : t.pkg ? fmtPrice(t.pkg.fee) : ''}</span>
            </div>
          );
        })}
        {talks.length > 0 && <div className="dsec">Meldungen</div>}
        {news.length ? news.map((m) => (
          <div key={m.id} className="dlist-row">
            <span className="meta" style={{ minWidth: 150 }}>{CalendarEngine.formatDate(m.date)}</span>
            <span className="grow"><b style={{ fontWeight: m.read ? 600 : 900 }}><LinkedText g={g} text={m.subject} /></b><span className="dnote" style={{ display: 'block' }}><LinkedText g={g} text={m.shortText} /></span></span>
          </div>
        )) : talks.length ? null : <Empty icon="negotiations">Keine laufenden Gespräche. Verhandeln kannst du im Transfermarkt und in der Beobachtungsliste.</Empty>}
      </DashBox>

      <DashBox title="Wechselkandidaten im eigenen Kader" info="wechselgefahr" icon="contracts" span={2} right={`${unsettled.length} Spieler`}>
        {unsettled.length ? unsettled.map((p) => (
          <PlayerRow key={p.id} p={p} onClick={() => open(p.id)} value={Math.round(p.contract.satisfaction)}
            sub={[p.transferListed && 'auf der Transferliste', p.contract.satisfaction < 60 && 'unzufrieden – für andere Vereine verfügbar',
              monthsUntil(g.calendar.currentDate, p.contract.expiryDate) <= 12 && `Vertrag endet ${CalendarEngine.formatDate(p.contract.expiryDate)}`].filter(Boolean).join(' · ')} />
        )) : <Empty icon="contracts">Alle Spieler sind zufrieden und vertraglich gebunden.</Empty>}
        <div className="dnote mt8">Spieler mit einer Vertragszufriedenheit unter 60 können von anderen Vereinen abgeworben werden.</div>
      </DashBox>

      <DashBox title="Transferbilanz" icon="finances">
        <div className="dkpis">
          <Kpi value={fmtDM(earned)} label="Einnahmen" color="var(--green)" />
          <Kpi value={fmtDM(spent)} label="Ausgaben" color="var(--red)" />
        </div>
        <KV k="Saldo" v={fmtDM(earned - spent)} strong color={earned - spent >= 0 ? 'var(--green)' : 'var(--red)'} />
        <KV k="Eigene Spieler auf der Transferliste" v={ownListed.length} />
        {ownListed.slice(0, 3).map((p) => <PlayerRow key={p.id} p={p} value={fmtPrice(p.contract.transferValue)} color="var(--text-1)" onClick={() => open(p.id)} />)}
      </DashBox>

      <DashBox title="Wechsel des Vereins" icon="transfers" right={`${moves.length}`}>
        {moves.length ? moves.slice(0, 10).map(({ p, t }) => (
          <PlayerRow key={p.id + t.date} p={p} onClick={() => open(p.id)}
            sub={t.toClub === club.name ? <>von <ClubByName g={g} name={t.fromClub} /></> : <>zu <ClubByName g={g} name={t.toClub} /></>}
            value={fmtDM(t.fee)} color={t.toClub === club.name ? 'var(--red)' : 'var(--green)'} />
        )) : <Empty icon="transfers">Noch keine Wechsel.</Empty>}
      </DashBox>
      {modal}
      {talk.modal}
    </DashPage>
  );
}
