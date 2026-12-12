// =============================================================================
// TRANSFERS › LEIHEN (Wunsch Pascal: Leihen gut erreichbar)
// -----------------------------------------------------------------------------
// Drei Reiter:
//   • Ausgeliehen – deine Leihspieler (Einsätze, Minuten, Tore, Stärke seit Beginn,
//     Bedingungen), laufende Leihgespräche, Leihkandidaten anderer Vereine mit
//     „Leihe anfragen“ (großer Knopf in der Box Leihgespräche für den gewählten Spieler), Regeln der Saison.
//   • Verliehen – deine verliehenen Spieler mit Entwicklung beim Leihverein,
//     Einsatzgarantie, Kaufoption/Kaufpflicht und Rückruf; die Leihliste und
//     Vorschläge aus deinem Kader („Zur Leihe anbieten“).
//   • Angebote – Leihangebote anderer Vereine (annehmen, bessere Bedingungen fordern,
//     ablehnen).
// Logik: game/loanTalks.ts, game/loanMarket.ts, game/loanLife.ts, Regeln data/loanRules.ts.
// =============================================================================
import { EmptyStage, photoFor } from '../../../ui/photo/PhotoKit';
import { useState } from 'react';
import { ovSpan, shownPlayer } from '../../../game/knowledge';
import { EstValue } from '../../../components/EstValue';
import { POSITION_NAMES_DE } from '../../../engine/positions';
import PosBadge from '../../../components/PosBadge';
import { CalendarEngine } from '../../../engine/calendar';
import { expectedRole, loanStats, ROLE_DE, termsLines } from '../../../engine/loanDeal';
import { isAiClub } from '../../../game/aiClubs';
import { loanCandidates } from '../../../game/aiLoans';
import { incomingOffers } from '../../../game/incomingOffers';
import { canRecall, loanCount, loanRulesNow, recallLoan } from '../../../game/loanLife';
import { toggleLoanListed } from '../../../game/loanMarket';
import { activeLoanTalks, loanTalkBlocker, startLoanTalk } from '../../../game/loanTalks';
import type { Game } from '../../../game/state';
import { openContractScreen } from '../../../screens/contract/contractOpen';
import type { Player } from '../../../types';
import { DashBox, DashPage, Empty } from '../../../ui/DashPage';
import { fmtPrice, fmtWage, wageHead } from '../../../ui/format';
import { InfoTip } from '../../../ui/InfoTip';
import { SubTabsPage, useSubTab } from '../../../ui/SubTabs';
import { IncomingOffersList, useOfferAnswers } from '../IncomingOffers';
import { ClubName, windowInfo } from '../NegotiationsOverview';
import { PlayerLink, usePlayerProfile } from '../../../components/playerMenu/PlayerLink';
import { PlayerTable, type PlCol } from '../../../components/playerList/PlayerTable';
import { ClubCell, PlayerCell } from '../../../components/playerList/PlayerListCells';
import { NatFlagTip } from '../../../components/competition/CountryFlag';
import { wageSpan } from '../../../game/knownMoney';
import { EstMoney } from '../../../components/EstMoney';

/** Verein in der Tabelle: Wappen + Name (auch Auslandsvereine). */
function LoanClub({ g, id }: { g: Game; id?: string }) {
  const c = id ? g.clubs[id] : undefined;
  return c ? <ClubCell id={c.id} club={c} /> : <ClubName g={g} id={id} />;
}
const who = (p: Player) => ({ id: p.id, name: p.fullName, pos: p.naturalPosition, age: p.age, player: p });
/** Gemeinsame Spalten (Paket 5, Vorbild Transfermarkt): Spieler · Alter · Nat. · Pos. */
function baseCols(g: Game): PlCol<Player>[] {
  return [
    { k: 'name', head: 'Spieler', w: 'pl-w-player', sort: (p) => p.lastName, cell: (p) => <PlayerCell r={who(p)} club={g.clubs[p.clubId]} /> },
    { k: 'age', head: 'Alter', w: 'pl-w-age', cls: 'ctr mk-num', sort: (p) => p.age, cell: (p) => p.age },
    { k: 'nat', head: 'Nat.', w: 'pl-w-nat', cls: 'ctr', cell: (p) => <span className="mk-nat"><NatFlagTip nat={p.nationality} height={64 / 3} /></span> },
    { k: 'pos', head: 'Pos.', w: 'pl-w-pos', cls: 'nowrap pl-c-pos', cell: (p) => <PosBadge p={p} count /> },
  ];
}

type Tab = 'aus' | 'ver' | 'angebote';
const date = (iso: string) => CalendarEngine.formatDate(iso);

/** Kurzfassung der Bedingungen für eine Tabellenzelle. */
function condText(p: Player): string {
  const l = p.loan!, d = l.deal;
  const parts = [d ? `${Math.round(d.share * 100)} % Gehalt` : 'volles Gehalt'];
  if (l.optionFee && !l.noOption) parts.push(`Option ${fmtPrice(l.optionFee)}`);
  if (d?.obligation) parts.push(`Pflicht ${fmtPrice(d.obligation.fee)}`);
  if (d?.recall) parts.push('Rückruf');
  if (d?.noParent) parts.push('nicht gegen Stammverein');
  return parts.join(' · ');
}

function Delta({ p }: { p: Player }) {
  const d0 = p.loan?.deal?.ov0;
  const now = Math.round(p.overall);
  if (d0 == null) return <b>{now}</b>;
  const d = now - d0;
  return <><b>{now}</b><span className={d > 0 ? 'pos' : d < 0 ? 'neg' : 'muted'}> ({d > 0 ? `+${d}` : d})</span></>;
}

function Guarantee({ p }: { p: Player }) {
  const d = p.loan?.deal;
  if (!d?.minApps) return <span className="muted">–</span>;
  const st = loanStats(p);
  return <span className={st.apps >= d.minApps ? 'pos' : ''}>{st.apps}/{d.minApps}</span>;
}

/** Leihspieler (ausgeliehen) bzw. verliehene Spieler. Zurückholen steht in der Kopfzeile der Box
 *  für den gewählten Spieler (Paket 5: keine Knöpfe in Tabellenzeilen). */
function LoanTable({ g, list, out, sel, onSelect }: { g: Game; list: Player[]; out: boolean; sel: string | null; onSelect: (id: string) => void }) {
  const open = usePlayerProfile();
  const cols: PlCol<Player>[] = [
    ...baseCols(g),
    { k: 'club', head: out ? 'Leihverein' : 'Stammverein', w: 'pl-w-club', cls: 'pl-c-club', cell: (p) => <LoanClub g={g} id={out ? p.clubId : p.loan!.fromClubId} /> },
    { k: 'until', head: 'Bis', w: 'pl-w-date', cls: 'ctr mk-num', sort: (p) => p.loan!.until, cell: (p) => <span className="muted">{date(p.loan!.until)}</span> },
    { k: 'apps', head: 'Spiele', w: 'pl-w-int', cls: 'ctr mk-num', sort: (p) => loanStats(p).apps, desc: true, help: 'Einsätze (in Klammern: von Beginn an)',
      cell: (p) => { const st = loanStats(p); return <>{st.apps}{st.starts ? <span className="muted"> ({st.starts})</span> : null}</>; } },
    { k: 'min', head: 'Min.', w: 'pl-w-int', cls: 'ctr mk-num', sort: (p) => loanStats(p).minutes, desc: true, cell: (p) => loanStats(p).minutes.toLocaleString('de-DE') },
    { k: 'goals', head: 'Tore', w: 'pl-w-int', cls: 'ctr mk-num', sort: (p) => loanStats(p).goals, desc: true, cell: (p) => loanStats(p).goals },
    { k: 'ov', head: 'Stärke', w: 'pl-w-ovd', cls: 'ctr mk-num nowrap', sort: (p) => p.overall, desc: true, help: 'Stärke heute (in Klammern: seit Beginn der Leihe)', cell: (p) => <Delta p={p} /> },
    { k: 'gar', head: 'Garantie', w: 'pl-w-int', cls: 'ctr mk-num', help: 'Einsatzgarantie: Spiele bisher / zugesagt', cell: (p) => <Guarantee p={p} /> },
    { k: 'cond', head: 'Bedingungen', w: 'pl-w-player', cls: 'ln-cond', cell: (p) => <span className="muted">{condText(p)}</span> },
  ];
  return <PlayerTable rows={list} rowId={(p) => p.id} cols={cols} selectedId={sel} onSelect={onSelect} onOpen={(id) => open?.open(id)} />;
}

/** Knopf „Zurückholen“ für den gewählten verliehenen Spieler (Kopfzeile der Box). */
function RecallButton({ g, p, onDone }: { g: Game; p?: Player; onDone: (msg: string) => void }) {
  if (!p?.loan?.deal?.recall) return null;
  const ok = canRecall(g, p);
  return <button type="button" className="b3 b3-s" disabled={!ok} title={ok ? 'Rückrufklausel ziehen' : 'Zurückholen geht nur im Januar'}
    onClick={() => onDone(recallLoan(g, p.id))}>{p.lastName} zurückholen</button>;
}

function RulesBox({ g }: { g: Game }) {
  const r = loanRulesNow(g);
  const c = loanCount(g, g.managedClubId);
  const w = windowInfo(g.calendar.currentDate);
  return (
    <DashBox title={`Regeln ${g.season}`} info="leihgrenze">
      <div className="ln-rules">
        <div className="ln-kv"><span>Transferfenster</span><b>{w.text}</b></div>
        <div className="ln-kv"><span>Leihspieler (zählen zur Grenze)</span><b>{c.in} aus · {c.out} ver{r.maxLoans != null ? ` · Grenze ${r.maxLoans}` : ''}</b></div>
        <ul className="ln-notes">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul>
      </div>
    </DashBox>
  );
}

/** Junge Spieler anderer Vereine, die dort kaum spielen und bei dir Spielpraxis bekämen. */
function candidatesFor(g: Game): Player[] {
  const own = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const mine = own.playerIds.map((id) => g.players[id]).filter(Boolean);
  const out: Player[] = [];
  for (const c of Object.values(g.clubs)) {
    if (c.id === own.id || !isAiClub(g, c)) continue;
    for (const p of loanCandidates(g, c, today)) if (expectedRole(shownPlayer(g, p), mine) !== 'bench') out.push(p);
  }
  // Sortiert nach der Schätzung (game/knowledge.ts), nie nach dem wahren Wert.
  return out.sort((a, b) => ovSpan(b, g).mid - ovSpan(a, g).mid).slice(0, 60);
}

function AusgeliehenTab({ g, onChange }: { g: Game; onChange: () => void }) {
  const own = g.clubs[g.managedClubId];
  const inn = own.playerIds.map((id) => g.players[id]).filter((p) => p?.loan);
  const talks = activeLoanTalks(g);
  const [note, setNote] = useState<string | null>(null);
  const mine = own.playerIds.map((id) => g.players[id]).filter(Boolean);
  const cands = candidatesFor(g);
  const [selIn, setSelIn] = useState<string | null>(null);
  const [selC, setSelC] = useState<string | null>(null);
  const open = usePlayerProfile();
  const candCols: PlCol<Player>[] = [
    ...baseCols(g),
    { k: 'club', head: 'Verein', w: 'pl-w-club', cls: 'pl-c-club', cell: (p) => <LoanClub g={g} id={p.clubId} /> },
    { k: 'ov', head: 'Stärke', w: 'pl-w-ov', cls: 'ctr mk-num nowrap', sort: (p) => ovSpan(p, g).mid, desc: true, cell: (p) => <b className="mk-ov"><EstValue s={ovSpan(p, g)} /></b> },
    { k: 'role', head: 'Bei dir', w: 'pl-w-text', help: 'Erwartete Rolle in deinem Kader', cell: (p) => ROLE_DE[expectedRole(shownPlayer(g, p), mine)] },
    { k: 'wage', head: wageHead(), w: 'pl-w-money', cls: 'nowrap', cell: (p) => <EstMoney s={wageSpan(g, p)} kind="wage" /> },
  ];
  const selCand = cands.find((p) => p.id === selC);
  const selBlock = selCand ? loanTalkBlocker(g, selCand) : null;
  const ask = (p: Player) => {
    const r = startLoanTalk(g, p.id);
    if (typeof r === 'string') { setNote(r); return; }
    setNote(null); onChange(); openContractScreen({ kind: 'loan', talkId: r.id });
  };
  return (
    <DashPage>
      <DashBox title="Deine Leihspieler" info="leihspieler" span={2} flush className={inn.length ? '' : 'pk-box'} right={`${inn.length} ausgeliehen`}>
        {inn.length ? <LoanTable g={g} list={inn} out={false} sel={selIn} onSelect={setSelIn} />
          : <EmptyStage src={photoFor(Number(g.calendar.currentDate.slice(0, 4)), { press: ['nachwuchs', 'training'] }, 'empty-loans')}
            cap="Leihen" title="Kein Spieler ausgeliehen"
            sub="Unten stehen Kandidaten, die bei dir spielen würden. Jeden anderen Spieler fragst du über Spielerprofil oder Rechtsklick an („Leihe anfragen“)." />}
      </DashBox>
      <RulesBox g={g} />
      <DashBox title="Leihkandidaten" info="leihen" span={2} flush right={<span className="dbtnrow">
        <span>{cands.length} Spieler</span>
      </span>}>
        {note && <div className="dnote ln-msg bad">{note}</div>}
        {cands.length ? (
          <PlayerTable rows={cands} rowId={(p) => p.id} cols={candCols} selectedId={selC} onSelect={setSelC} onOpen={(id) => open?.open(id)} />
        ) : <Empty icon="watchlist">Gerade bietet sich kein junger Spieler an, der bei dir spielen würde.</Empty>}
      </DashBox>
      <DashBox title="Leihgespräche" right={`${talks.length} laufend`}>
        {/* Gewählter Kandidat mit großem Knopf (Wunsch Pascal 7.12.2026, Variante 4) */}
        <div className="ln-pick">
          <div className="ln-pick-head">Ausgewählter Kandidat</div>
          {selCand ? <>
            <div className="ln-pick-name">{selCand.fullName}</div>
            <div className="ln-pick-sub">{POSITION_NAMES_DE[selCand.naturalPosition] ?? selCand.naturalPosition} · {g.clubs[selCand.clubId]?.name ?? ''} · Stärke <EstValue s={ovSpan(selCand, g)} /></div>
          </> : <>
            <div className="ln-pick-name muted">Kein Kandidat gewählt</div>
            <div className="ln-pick-sub">Wähle links einen Leihkandidaten.</div>
          </>}
          <button type="button" className="b3 b3-xl b3-primary b3-wide" disabled={!selCand || !!selBlock} title={selCand ? (selBlock ?? 'Verhandlungstisch öffnen') : 'Erst einen Kandidaten wählen'}
            onClick={() => selCand && ask(selCand)}>Leihe anfragen</button>
        </div>
        {talks.length ? talks.map((t) => {
          const p = g.players[t.playerId];
          return (
            <div key={t.id} className="dlist-row clickable" data-pid={p?.id} onClick={() => openContractScreen({ kind: 'loan', talkId: t.id })}>
              <span className="grow"><b>{p?.fullName ?? 'Spieler'}</b><span className="muted"> · <ClubName g={g} id={t.lenderId} /> · {t.phase === 'agreed' ? 'Einigung – beginnt im nächsten Fenster' : t.round ? `Runde ${t.round}` : 'noch kein Angebot'}</span></span>
            </div>
          );
        }) : <Empty icon="negotiations">Keine laufenden Leihgespräche.</Empty>}
      </DashBox>
    </DashPage>
  );
}

function VerliehenTab({ g, onChange }: { g: Game; onChange: () => void }) {
  const own = g.clubs[g.managedClubId];
  const out = Object.values(g.players).filter((p) => p.loan?.fromClubId === own.id && p.clubId !== own.id);
  const squad = own.playerIds.map((id) => g.players[id]).filter(Boolean);
  const listed = squad.filter((p) => p.loanListed);
  const sugg = loanCandidates(g, own, g.calendar.currentDate).filter((p) => !p.loanListed);
  const toggle = (p: Player) => { toggleLoanListed(g, p.id); onChange(); };
  const [selOut, setSelOut] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <DashPage>
      <DashBox title="Verliehene Spieler" info="leihspieler" span={3} flush right={<span className="dbtnrow">
        <span>{out.length} verliehen</span>
        <RecallButton g={g} p={out.find((p) => p.id === selOut)} onDone={(m) => { setMsg(m); onChange(); }} />
      </span>}>
        {msg && <div className="dnote ln-msg">{msg}</div>}
        {out.length ? <LoanTable g={g} list={out} out sel={selOut} onSelect={setSelOut} />
          : <Empty icon="swap">Kein Spieler ist verliehen. Setze junge Ergänzungsspieler auf die Leihliste – im Transferfenster melden sich Vereine, bei denen sie spielen würden.</Empty>}
      </DashBox>
      <DashBox title="Zur Leihe angeboten" info="leihangebote" span={2} right={`${listed.length} Spieler`}>
        {listed.length ? listed.map((p) => (
          <div key={p.id} className="dlist-row" data-pid={p.id}>
            <PosBadge p={p} compact />
            <span className="grow"><b><PlayerLink id={p.id}>{p.fullName}</PlayerLink></b><span className="muted"> · {p.age} J. · Stärke {Math.round(p.overall)} · {p.seasonStats.appearances} Einsätze diese Saison</span></span>
            <button type="button" className="b3 b3-s" onClick={() => toggle(p)}>Zurückziehen</button>
          </div>
        )) : <Empty icon="transfers">Niemand steht auf der Leihliste. „Zur Leihe anbieten“ gibt es im Spielerprofil, per Rechtsklick und rechts bei den Vorschlägen.</Empty>}
        <div className="dnote mt8">Angebote kommen nur im Transferfenster (montags und donnerstags) – von Vereinen, bei denen der Spieler spielen würde.</div>
      </DashBox>
      <DashBox title="Vorschläge aus deinem Kader" right={`${sugg.length}`}>
        {sugg.length ? sugg.map((p) => (
          <div key={p.id} className="dlist-row" data-pid={p.id}>
            <PosBadge p={p} compact />
            <span className="grow"><b><PlayerLink id={p.id}>{p.fullName}</PlayerLink></b><span className="muted"> · {p.age} J. · {Math.round(p.overall)}</span></span>
            <button type="button" className="b3 b3-s" onClick={() => toggle(p)}>Anbieten</button>
          </div>
        )) : <Empty icon="squad">Kein junger Ergänzungsspieler bräuchte gerade Spielpraxis woanders.</Empty>}
      </DashBox>
    </DashPage>
  );
}

function AngeboteTab({ g, onChange }: { g: Game; onChange: () => void }) {
  const offers = incomingOffers(g).filter((o) => o.kind === 'loan');
  const [done, setDone] = useOfferAnswers();
  const first = offers[0]?.terms;
  return (
    <DashPage>
      <DashBox title="Leihangebote für deine Spieler" info="leihangebote" span={2} rows={2} right={`${offers.length} offen`}>
        {offers.length || done.length ? <IncomingOffersList g={g} offers={offers} done={done} setDone={setDone} onChange={onChange} />
          : <Empty icon="negotiations">Kein offenes Leihangebot. Angebote kommen im Transferfenster für Spieler auf deiner Leihliste und für junge Ergänzungsspieler.</Empty>}
      </DashBox>
      <DashBox title="Bedingungen im Detail" rows={2}>
        {offers[0]?.player && first ? (
          <div className="ln-rules">
            <div className="ln-kv"><span>{offers[0].player.fullName}</span><b>{offers[0].clubName}</b></div>
            {termsLines(first, fmtPrice, date, fmtWage(offers[0].player.contract.weeklyWage * first.share)).map((l) => <div key={l.k} className="ln-kv"><span>{l.k}</span><b>{l.v}</b></div>)}
            <div className="dnote mt8">„Bessere Bedingungen fordern“ verlangt volles Gehalt und eine Leihgebühr <InfoTip k="leihangebote" />. Braucht der Verein den Spieler dringend, geht er mit – sonst ist das Angebot vom Tisch.</div>
          </div>
        ) : <Empty icon="info">Hier stehen die Bedingungen des nächsten Angebots.</Empty>}
      </DashBox>
    </DashPage>
  );
}

export function LoansView({ g, onChange = () => {} }: { g: Game; onChange?: () => void }) {
  const [tab, setTab] = useSubTab<Tab>('transfers.leihen', 'aus');
  const own = g.clubs[g.managedClubId];
  const inn = own.playerIds.filter((id) => g.players[id]?.loan).length;
  const out = Object.values(g.players).filter((p) => p.loan?.fromClubId === own.id && p.clubId !== own.id).length;
  const offers = incomingOffers(g).filter((o) => o.kind === 'loan').length;
  return (
    <SubTabsPage active={tab} onSelect={setTab}
      tabs={[{ id: 'aus', label: 'Ausgeliehen', count: inn || undefined }, { id: 'ver', label: 'Verliehen', count: out || undefined }, { id: 'angebote', label: 'Angebote', count: offers || undefined }]}>
      {tab === 'aus' ? <AusgeliehenTab g={g} onChange={onChange} /> : tab === 'ver' ? <VerliehenTab g={g} onChange={onChange} /> : <AngeboteTab g={g} onChange={onChange} />}
    </SubTabsPage>
  );
}
