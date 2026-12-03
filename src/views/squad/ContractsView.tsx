import PlayerModal from '../../components/PlayerModal';
import { PlayerTable, type PlCol } from '../../components/playerList/PlayerTable';
import { PlayerCell } from '../../components/playerList/PlayerListCells';
import type { Player } from '../../types';
import { INFO_TEXTS, type InfoKey } from '../../data/infoTexts';
import { CalendarEngine } from '../../engine/calendar';
import { Game } from '../../game/state';
import { DashBox, DashPage, Empty, KV, Kpi, Meter } from '../../ui/DashPage';
import { vColor, fmtDateShort, fmtPrice, fmtWage, wageHead, wageUnit } from '../../ui/format';
import { PlayerRow, monthsUntil } from '../shared';
import { useState } from 'react';
import { openContractScreen } from '../../screens/contract/contractOpen';
import { demandFor, offerContract } from '../../game/contracts';
import { bosmanActive } from '../../engine/contractTalks';
import { isRuleNews } from '../../data/ruleNews';
import PosBadge from '../../components/PosBadge';

// =============================================================================
// VERTRÄGE — Vertragsliste, auslaufende Verträge, Gehaltsstruktur, Zufriedenheit
// =============================================================================
const helpOf = (k: InfoKey): string => { const e = INFO_TEXTS[k] as { title: string; text: unknown }; return typeof e.text === 'string' ? `${e.title}: ${e.text}` : e.title; };

export function ContractsView({ g, onChange }: { g: Game; onChange?: () => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const club = g.clubs[g.managedClubId];
  const today = g.calendar.currentDate;
  const squad = club.playerIds.map((id) => g.players[id]).filter(Boolean)
    .sort((a, b) => a.contract.expiryDate.localeCompare(b.contract.expiryDate) || b.overall - a.overall);
  const wages = squad.reduce((s, p) => s + p.contract.weeklyWage, 0);
  const value = squad.reduce((s, p) => s + p.contract.transferValue, 0);
  const expiring = squad.filter((p) => monthsUntil(today, p.contract.expiryDate) <= 12);
  const byWage = [...squad].sort((a, b) => b.contract.weeklyWage - a.contract.weeklyWage);
  const unhappy = [...squad].sort((a, b) => a.contract.satisfaction - b.contract.satisfaction).slice(0, 5);
  const avgSat = squad.length ? Math.round(squad.reduce((s, p) => s + p.contract.satisfaction, 0) / squad.length) : 0;
  const p = sel ? g.players[sel] : null;
  // Spalten nach dem Transfermarkt-Vorbild (Paket 5); Erklärungen als Tooltip am Spaltenkopf.
  const cols: PlCol<Player>[] = [
    { k: 'name', head: 'Spieler', w: 'pl-w-player', sort: (x) => x.lastName, cell: (pl) => <PlayerCell r={{ id: pl.id, name: pl.fullName, pos: pl.naturalPosition, age: pl.age, player: pl }} club={club} /> },
    { k: 'age', head: 'Alter', w: 'pl-w-age', cls: 'ctr mk-num', sort: (x) => x.age, cell: (pl) => pl.age },
    { k: 'pos', head: 'Pos.', w: 'pl-w-pos', cls: 'nowrap pl-c-pos', cell: (pl) => <PosBadge p={pl} count /> },
    { k: 'ovr', head: 'Stärke', w: 'pl-w-ov', cls: 'ctr mk-num', sort: (x) => x.overall, desc: true, cell: (pl) => <b className="mk-ov" style={{ color: vColor(pl.overall) }}>{pl.overall}</b> },
    { k: 'wage', head: wageHead(), w: 'pl-w-money', cls: 'nowrap mk-num', sort: (x) => x.contract.weeklyWage, desc: true, cell: (pl) => <span className="pl-money">{fmtWage(pl.contract.weeklyWage, { unit: false })}</span> },
    { k: 'until', head: 'Vertrag bis', w: 'pl-w-date', cls: 'ctr mk-num nowrap', sort: (x) => x.contract.expiryDate, cell: (pl) => fmtDateShort(pl.contract.expiryDate).dmy },
    { k: 'rest', head: 'Rest', w: 'pl-w-rest', cls: 'ctr mk-num nowrap', sort: (x) => x.contract.expiryDate, help: helpOf('bosman'),
      cell: (pl) => { const m = monthsUntil(today, pl.contract.expiryDate); return <b className={m <= 6 ? 'neg' : m <= 12 ? 'warn' : ''}>{m} M.</b>; } },
    { k: 'value', head: 'Marktwert', w: 'pl-w-money', cls: 'nowrap mk-num', sort: (x) => x.contract.transferValue, desc: true, help: helpOf('marktwert'), cell: (pl) => <b className="pl-money">{fmtPrice(pl.contract.transferValue)}</b> },
    { k: 'clause', head: 'Klausel', w: 'pl-w-money', cls: 'nowrap mk-num', sort: (x) => x.contract.releaseClause ?? 0, desc: true, help: helpOf('ausstiegsklausel'),
      cell: (pl) => <span className="pl-money muted">{pl.contract.releaseClause ? fmtPrice(pl.contract.releaseClause) : '–'}</span> },
    { k: 'sat', head: 'Zufr.', w: 'pl-w-rest', cls: 'ctr mk-num', sort: (x) => x.contract.satisfaction, desc: true, help: helpOf('zufriedenheit'),
      cell: (pl) => <span style={{ color: vColor(pl.contract.satisfaction) }}>{Math.round(pl.contract.satisfaction)}</span> },
  ];

  return (
    <DashPage>
      <DashBox title="Laufende Verträge" info="restlaufzeit" icon="contracts" span={2} rows={2} flush right={`${squad.length} Spieler`}>
        <PlayerTable rows={squad} rowId={(x) => x.id} cols={cols} onOpen={setSel} />
      </DashBox>

      <DashBox title="Gehaltsstruktur" info="gehaltsbudget" icon="finances">
        <div className="dkpis">
          <Kpi value={fmtWage(wages, { unit: false })} label={`pro ${wageUnit()}`} />
          <Kpi value={fmtPrice(value)} label="Kaderwert" />
        </div>
        <KV k={`Gehaltsbudget / ${wageUnit()}`} v={fmtWage(club.finances.wageBudget, { unit: false })} />
        <Meter label="Budget ausgeschöpft" value={wages} max={Math.max(1, club.finances.wageBudget)}
          text={`${Math.round((wages / Math.max(1, club.finances.wageBudget)) * 100)} %`} color={wages > club.finances.wageBudget ? 'var(--red)' : undefined} />
        <div className="dsec">Topverdiener</div>
        {byWage.slice(0, 3).map((x) => <PlayerRow key={x.id} p={x} value={fmtWage(x.contract.weeklyWage)} color="var(--text)" onClick={() => setSel(x.id)} />)}
      </DashBox>

      <DashBox title="Handlungsbedarf" info="zufriedenheit" icon="negotiations" right={`Ø Zufriedenheit ${avgSat}`}>
        <div className="dsec">Laufen in 12 Monaten aus ({expiring.length})</div>
        {expiring.length ? expiring.slice(0, 5).map((x) => (
          <PlayerRow key={x.id} p={x} sub={CalendarEngine.formatDate(x.contract.expiryDate)} value={`${monthsUntil(today, x.contract.expiryDate)} M.`} color="var(--yellow)" onClick={() => openContractScreen({ kind: 'renew', pid: x.id })} />
        )) : <Empty icon="contracts">Keine Verträge laufen bald aus.</Empty>}
        <div className="dsec">Unzufriedenste Spieler</div>
        {unhappy.map((x) => <PlayerRow key={x.id} p={x} value={Math.round(x.contract.satisfaction)} onClick={() => setSel(x.id)} />)}
        <div className="dnote mt8">{bosmanActive(today) ? `${isRuleNews(1996, Number(today.slice(0, 4))) ? 'Seit dem Bosman-Urteil gehen' : 'Nach Vertragsende gehen'} Spieler ablösefrei – und können im Winter Vorverträge woanders unterschreiben.` : 'Spieler ohne neuen Vertrag wechseln im Sommer – noch gegen Ablöse (bis zum Bosman-Urteil 1995).'} Auslaufende Verträge oben anklicken öffnet den Verhandlungstisch.</div>
      </DashBox>

      {p && <PlayerModal player={p} club={club} squad={squad} today={today} season={g.season} onClose={() => setSel(null)} initialTab="contract"
        negotiation={{ demand: (x) => demandFor(g, x), offer: (x, w, y) => { const r = offerContract(g, x.id, w, y); onChange?.(); return r; } }} />}
    </DashPage>
  );
}
