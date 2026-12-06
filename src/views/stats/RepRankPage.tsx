// =============================================================================
// Wettbewerbe › International › Ruf (Wunsch Pascal 12/2026): alle Länder der Welt mit eigener
// Liga nach ihrem Ligaruf, im Stil der Fünfjahreswertung (feine Linie + leichter Zebrastreifen,
// eigenes Land hervorgehoben). Spalten: Platz | Vorjahr mit Bewegung | Land | Liga | Kontinent |
// Ruf (Balken + Wert) | ± Vorsaison | ± fünf Saisons | Fünfjahreswertung | Nationalteam (Stärke,
// Weltrangliste). Filter nach Kontinent, sortierbar nach Ruf/Veränderung/Nationalteam. Klick auf
// eine Zeile öffnet das Länderprofil (`data-country`, CountryProfileContext). Daten game/countryRepBoard.ts.
// =============================================================================
import { useMemo, useState } from 'react';
import { CountryFlag } from '../../components/competition/CountryFlag';
import { countryRepBoard, REP_CONFS, type CountryRepRow, type RepConf } from '../../game/countryRepBoard';
import type { Game } from '../../game/state';
import { DashBox, DashPage, Empty } from '../../ui/DashPage';
import Seg from '../../ui/Seg';

type Sort = 'rep' | 'd1' | 'd5' | 'nat';
const GRID = { gridTemplateColumns: '40px 74px minmax(170px, 1.8fr) minmax(150px, 1.6fr) minmax(130px, 1.2fr) minmax(170px, 1.7fr) minmax(64px, 0.7fr) minmax(64px, 0.7fr) minmax(90px, 0.9fr) minmax(90px, 0.9fr) minmax(90px, 0.9fr)' };
const CONF_LABEL = Object.fromEntries(REP_CONFS.map((c) => [c.v, c.label])) as Record<RepConf, string>;

function Delta({ v, title }: { v: number | null; title: string }) {
  if (v == null) return <span className="cfx-n cfx-dim" title={title}>–</span>;
  const r = Math.round(v);
  return <span className={`cfx-n rkx-d ${r > 0 ? 'up' : r < 0 ? 'down' : ''}`} title={title}>{r === 0 ? '±0' : `${r > 0 ? '+' : '−'}${Math.abs(r)}`}</span>;
}

export function RepRankPage({ g }: { g: Game }) {
  const today = g.calendar.currentDate;
  const all = useMemo(() => countryRepBoard(g), [g, g.season, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const [conf, setConf] = useState<RepConf | 'all'>('all');
  const [sort, setSort] = useState<Sort>('rep');
  const rows = useMemo(() => {
    const list = conf === 'all' ? all : all.filter((r) => r.conf === conf);
    if (sort === 'rep') return list;
    const val = (r: CountryRepRow) => (sort === 'nat' ? r.nat : sort === 'd1' ? r.d1 : r.d5) ?? -999;
    return [...list].sort((a, b) => val(b) - val(a) || a.rank - b.rank);
  }, [all, conf, sort]);
  const own = all.find((r) => r.home);
  const confs = REP_CONFS.filter((c) => all.some((r) => r.conf === c.v));
  const head = (s: Sort, label: string, title: string) => (
    <button type="button" className={`cfx-n cfx-sort ${sort === s ? 'on' : ''}`} onClick={() => setSort(s)} title={`${title} – Klick sortiert danach`}>{label}</button>
  );
  const right = (
    <span className="rkx-right">
      {own && <span className="cfx-own"><CountryFlag country={own.key} height={14} /><b>{own.name}: {own.rank}.</b><span>Ruf {own.rep.toFixed(0)}</span></span>}
      <Seg<RepConf | 'all'> size="s" maxSeg={8} value={conf} onChange={setConf} aria-label="Kontinent"
        options={[{ v: 'all' as const, label: 'Alle' }, ...confs.map((c) => ({ v: c.v, label: c.label }))]} />
    </span>
  );

  if (!all.length) return <DashPage><DashBox title="Ruf der Länder" info="rufLaender" span={3} rows={2}><Empty icon="international">Keine Ligen in diesem Spielstand.</Empty></DashBox></DashPage>;
  return (
    <DashPage>
      <DashBox title="Ruf der Länder" info="rufLaender" span={3} rows={2} flush className="cfx-box rkx-box" right={right}>
        <div className="cfx-wrap">
          <div className="cfx-row cfx-head" style={GRID}>
            <span className="cfx-c" title="Platz nach Ligaruf (weltweit)">Pl.</span>
            <span className="cfx-c" title="Platz nach dem Ligaruf der Vorsaison">Vorjahr</span>
            <span>Land</span>
            <span>Liga</span>
            <span>Kontinent</span>
            <button type="button" className={`cfx-sort rkx-rephead ${sort === 'rep' ? 'on' : ''}`} onClick={() => setSort('rep')} title="Ligaruf 0–100 – Klick sortiert danach">Ruf</button>
            {head('d1', '± Vorj.', 'Veränderung des Rufs zur Vorsaison')}
            {head('d5', '± 5 J.', 'Veränderung des Rufs über fünf Saisons')}
            <span className="cfx-n" title="Platz in der Fünfjahreswertung (nur Europa)">5-J.-Wertung</span>
            {head('nat', 'Nationalteam', 'Stärke der Nationalmannschaft')}
            <span className="cfx-n" title="Platz der Nationalmannschaft in der Weltrangliste">Weltrangl.</span>
          </div>
          <div className="cfx-list rkx-list">
            {rows.map((r) => <Row key={r.key} r={r} />)}
          </div>
          <div className="cfx-foot">
            <div className="cfx-note">
              Ligaruf 0–100 der höchsten Liga jedes Landes – die beste Liga einer Zeit steht bei rund 90, bis 100 kommt nur, wer mehrere Jahre hintereinander fast alle Europapokale gewinnt ·
              4 Punkte Ruf = 1 Punkt Stärke für alle Vereine des Landes · Platz „Vorjahr“ nach dem Ruf der Vorsaison · Fünfjahreswertung nur für Europa · Klick auf ein Land öffnet das Länderprofil
            </div>
          </div>
        </div>
      </DashBox>
    </DashPage>
  );
}

function Row({ r }: { r: CountryRepRow }) {
  const mv = r.prev == null ? null : r.prev - r.rank;
  return (
    <div className={`cfx-row rkx-row ${r.home ? 'me' : ''}`} style={GRID} data-country={r.key} data-country-row={r.key} title={`Länderprofil ${r.name}`}>
      <span className="cfx-c cfx-rank">{r.rank}</span>
      <span className="cfx-c cfx-prev">
        {r.prev ?? '–'}{mv != null && mv !== 0 && <i className={`cfx-mv ${mv > 0 ? 'up' : 'down'}`}>{mv > 0 ? `+${mv}` : `−${-mv}`}</i>}
      </span>
      <span className="cfx-land"><span className="cflag-link"><CountryFlag country={r.key} height={14} noLink />{r.name}</span>{r.home && <em>Dein Land</em>}</span>
      <span className="cfx-dim rkx-league">{r.league}</span>
      <span className="cfx-dim">{CONF_LABEL[r.conf]}</span>
      <span className="rkx-rep">
        <span className="rkx-bar"><i style={{ width: `${Math.max(2, Math.min(100, r.rep))}%` }} /></span>
        <b>{r.rep.toFixed(0)}</b>
      </span>
      <Delta v={r.d1} title="Veränderung zur Vorsaison" />
      <Delta v={r.d5} title="Veränderung über fünf Saisons" />
      <span className={`cfx-n ${r.coefRank ? '' : 'cfx-dim'}`}>{r.coefRank ? `${r.coefRank}.` : '–'}</span>
      <span className="cfx-n rkx-nat">{r.nat != null ? Math.round(r.nat) : '–'}</span>
      <span className={`cfx-n ${r.natRank ? '' : 'cfx-dim'}`}>{r.natRank ? `${r.natRank}.` : '–'}</span>
    </div>
  );
}
