// =============================================================================
// Bausteine der Bewertungsrunde im Aufbau „Analyse“ (Mockup 06, Wahl Pascal 12/2026):
//   links          Überblick – alle Spieler alphabetisch, Ergebnisse erscheinen nacheinander
//   rechts oben    aktueller Spieler: alt → neu und Treppendiagramm „Woher die Punkte kommen“
//   rechts unten   Was sich verändert hat – Fähigkeiten nach Ursache (Training, Einsätze, Alter)
// Am Ende rechts oben die Bilanz, rechts unten die größten Sprünge bzw. Verluste.
// Rahmen + Steuerung in RatingShow.tsx, Stil in 31-rating.css (.rv-*).
// =============================================================================
import { useEffect, useRef, useState } from 'react';
import PlayerAvatar from '../../components/PlayerAvatar';
import PosBadge from '../../components/PosBadge';
import { ATTR_DE, type AttrKey } from '../../components/player/shared';
import type { AttrGain, GainWhy } from '../../engine/attrGrowth';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { BOOST_DE } from '../../engine/teamBoost';
import type { Club } from '../../types';
import { DashBox } from '../../ui/DashPage';
import type { ShowRow } from './ratingScript';
import type { RatingPhase } from './useRatingPlayer';
import { RatingWaterfall } from './RatingWaterfall';
import { fmtPts, reasonLabel, reasonPoints } from './reasonPoints';

export const sgn = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0');
export const cls = (d: number) => (d > 0 ? 'up' : d < 0 ? 'down' : 'flat');

/** Kleines Richtungszeichen (Dreieck auf/ab, Strich bei unverändert). */
export function Trend({ d, size = 14 }: { d: number; size?: number }) {
  return (
    <svg className={`rv-trend ${cls(d)}`} viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
      {d > 0 ? <path d="M8 2 L15 13 H1 Z" fill="currentColor" />
        : d < 0 ? <path d="M8 14 L15 3 H1 Z" fill="currentColor" />
        : <rect x="2" y="7" width="12" height="2.4" rx="1" fill="currentColor" />}
    </svg>
  );
}

/** Zahl zählt ruhig von `from` nach `to`. */
function CountUp({ from, to, run, ms }: { from: number; to: number; run: boolean; ms: number }) {
  const [v, setV] = useState(run ? from : to);
  useEffect(() => {
    if (!run || from === to || ms <= 0) { setV(to); return; }
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, run, ms]);
  return <>{v}</>;
}

const verdictOf = (row: ShowRow) => {
  const d = row.delta;
  const base = d > 0 ? 'Aufgewertet' : d < 0 ? 'Abgewertet' : 'Unverändert';
  const tag = row.r.tag && d !== 0 ? ` · ${row.r.tag}` : '';
  const b = row.r.boost;
  const boost = b ? ` · ${b.kind === 'verloren' ? 'Teambonus weg' : `Teambonus ${BOOST_DE[b.to!]}`}` : '';
  return base + tag + boost;
};

/** Rechts oben: aktueller (oder angeklickter) Spieler mit Treppendiagramm. */
export function StageBox({ row, club, phase, reduced, countMs, index, total }: {
  row: ShowRow; club: Club | undefined; phase: RatingPhase; reduced: boolean; countMs: number; index: number; total: number;
}) {
  const p = row.p;
  const counting = phase === 'count' || phase === 'hold' || phase === 'done';
  const holding = phase === 'hold' || phase === 'done';
  const d = row.delta;
  const pts = reasonPoints(row);
  const notes = row.reasons.filter((x) => x.v === 0).slice(0, 2);
  return (
    <DashBox className="rv-stage" title={<>{row.first} {row.last} · {row.r.position}</>} right={`Spieler ${index + 1} von ${total}`}>
      <div className="rv-stage-in" key={row.r.playerId}>
        <div className="rv-who">
          <span className="rv-face">{p ? <PlayerAvatar key={p.id} player={p} club={club} size={104} priority /> : null}</span>
          <div className="rv-vals">
            <span className="rv-old">{row.r.oldOverall}</span>
            <svg className={`rv-arrow ${counting ? cls(d) : ''}`} viewBox="0 0 60 24" width="50" height="20" aria-hidden="true"><path d="M2 12 H52 M42 3 L54 12 L42 21" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span className={`rv-new ${holding ? cls(d) : ''}`}>
              {counting ? <CountUp from={row.r.oldOverall} to={row.r.newOverall} run={!reduced && phase === 'count'} ms={countMs} /> : <span className="rv-q">?</span>}
            </span>
            {holding && <span className={`rv-delta ${cls(d)}`}>{sgn(d)}</span>}
          </div>
          <div className="rv-meta">
            <span className="rv-kick"><PosBadge pos={row.r.position} /> {row.r.age} Jahre{p ? ` · Nr. ${p.shirtNumber}` : ''}</span>
            {holding && <span className={`rv-verdict ${cls(d)}`}>{verdictOf(row)}</span>}
          </div>
        </div>
        {phase === 'call' && <div className="rv-wait"><span /><span /><span /></div>}
        {holding && (pts.length ? (
          <>
            <div className="rv-h">Woher die Punkte kommen · Stärkepunkte je Grund</div>
            <div className="rv-wf-wrap"><RatingWaterfall old={row.r.oldOverall} neu={row.r.newOverall} points={pts} animate={!reduced && phase === 'hold'} /></div>
          </>
        ) : (
          <div className="rv-calm">{d === 0 ? 'Keine Veränderung: Was er dazugelernt hat, reicht noch nicht für einen ganzen Punkt.' : 'Ohne Einzelnachweis.'}</div>
        ))}
        {holding && notes.length > 0 && <div className="rv-notes">{notes.map((x, i) => <span key={i}>{x.text}</span>)}</div>}
      </div>
    </DashBox>
  );
}

const WHY_DE: Record<GainWhy, string> = { training: 'Durch das Training', spiele: 'Durch Einsätze', alter: 'Durch das Alter', rest: 'Allgemeine Entwicklung' };
const whyLabel = (g: AttrGain) => (g.why === 'spiele' && g.pos ? `Durch Einsätze als ${POSITION_NAMES_DE[g.pos]}` : WHY_DE[g.why]);

/** Rechts unten: Fähigkeiten, die sich verändert haben – nach Ursache gruppiert. */
export function ChangesBox({ row, holding }: { row: ShowRow | undefined; holding: boolean }) {
  const gains = holding && row ? row.r.gains ?? [] : [];
  const groups = new Map<string, AttrGain[]>();
  for (const g of gains) groups.set(whyLabel(g), [...(groups.get(whyLabel(g)) ?? []), g]);
  const list = [...groups.entries()].sort((a, b) => b[1].reduce((s, g) => s + g.d, 0) - a[1].reduce((s, g) => s + g.d, 0));
  const d = row?.delta ?? 0;
  return (
    <DashBox className="rv-changes" title="Was sich verändert hat">
      {!holding || !row ? <div className="rv-empty">Erscheint, sobald der Spieler bewertet ist.</div>
        : list.length ? (
          <div className="rv-gains">
            {list.map(([why, gs]) => (
              <div key={why} className="rv-gain">
                <span className="rv-gain-why">{why}</span>
                <span className="rv-gain-items">
                  {gs.sort((a, b) => b.d - a.d).map((g) => <span key={g.k} className="rv-gain-it">{ATTR_DE[g.k as AttrKey] ?? g.k} <b>+{g.d}</b></span>)}
                </span>
              </div>
            ))}
          </div>
        ) : <div className="rv-empty">{d < 0 ? 'Der Verlust verteilt sich nach der Alterskurve, zuerst auf Tempo und Kraft.' : 'Keine Fähigkeit hat sich verändert.'}</div>}
    </DashBox>
  );
}

/** Die wichtigsten Gründe in Richtung des Ergebnisses (Wunsch Pascal: bei +2 nicht nur „+1,0 Alter“ –
 *  darum bis zu zwei Gründe und der Rest als „weitere“, damit klar ist, dass es nicht die Summe ist). */
function MainWhy({ row, n = 2 }: { row: ShowRow; n?: number }) {
  const pts = reasonPoints(row);
  const dir = Math.sign(row.delta);
  const fit = pts.filter((p) => Math.sign(p.pts) === dir);
  const shown = fit.slice(0, n);
  const more = pts.length - shown.length;
  return (
    <>
      {shown.map((p, i) => <span key={i} className="rv-why"><b className={p.pts > 0 ? 'up' : 'down'}>{fmtPts(p.pts)}</b> {reasonLabel(p.x).replace(/:.*$/, '')}</span>)}
      {more > 0 && <span className="rv-why-more">+ {more} weitere</span>}
    </>
  );
}

/** Rechts oben am Ende: Bilanz der Runde. */
export function SummaryBox({ rows, prevLine, onPick }: { rows: ShowRow[]; prevLine: string | null; onPick: (i: number) => void }) {
  const changed = rows.map((r, i) => ({ r, i })).filter(({ r }) => r.delta !== 0).sort((a, b) => b.r.delta - a.r.delta || a.r.last.localeCompare(b.r.last, 'de'));
  const ups = rows.filter((r) => r.delta > 0).length, downs = rows.filter((r) => r.delta < 0).length;
  const sum = rows.reduce((a, r) => a + r.delta, 0);
  return (
    <DashBox className="rv-stage" title="Bilanz der Runde" right="Spieler anklicken für Details">
      <div className="rv-sum">
        <div className="rv-kpis">
          <div><b className="up">{ups}</b><span>besser</span></div>
          <div><b className="down">{downs}</b><span>schlechter</span></div>
          <div><b>{rows.length - ups - downs}</b><span>unverändert</span></div>
          <div><b>{sgn(sum)}</b><span>Stärkepunkte</span></div>
        </div>
        <div className="rv-sum-line">{sum === 0 ? 'Unterm Strich ist deine Mannschaft gleich stark geblieben.'
          : `Insgesamt hat deine Mannschaft ${Math.abs(sum)} Stärkepunkt${Math.abs(sum) === 1 ? '' : 'e'} ${sum > 0 ? 'gewonnen' : 'verloren'}.`}</div>
        {prevLine && <div className="rv-sum-prev">{prevLine}</div>}
        {changed.length > 0 && (
          <div className="rv-sum-list">
            <div className="rv-sum-head rv-h"><span>Alle Veränderungen</span><span>Wichtigste Gründe (Stärkepunkte)</span></div>
            {changed.map(({ r, i }) => {
              return (
                <button key={r.r.playerId} type="button" className="rv-sum-row" onClick={() => onPick(i)}>
                  <Trend d={r.delta} /><PosBadge pos={r.r.position} />
                  <span className="rv-sum-name"><b>{r.last}</b>, {r.first}</span>
                  <span className="rv-sum-why"><MainWhy row={r} /></span>
                  <span className="rv-sum-v">{r.r.oldOverall} → <b className={cls(r.delta)}>{r.r.newOverall}</b></span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </DashBox>
  );
}

/** Rechts unten am Ende: größte Sprünge bzw. Verluste. */
export function TopBox({ rows, club, onPick }: { rows: ShowRow[]; club: Club | undefined; onPick: (i: number) => void }) {
  const [mode, setMode] = useState<'up' | 'down'>('up');
  const list = rows.map((r, i) => ({ r, i })).filter(({ r }) => (mode === 'up' ? r.delta > 0 : r.delta < 0))
    .sort((a, b) => (mode === 'up' ? b.r.delta - a.r.delta : a.r.delta - b.r.delta) || b.r.r.newOverall - a.r.r.newOverall).slice(0, 3);
  return (
    <DashBox className="rv-changes" title={mode === 'up' ? 'Größte Sprünge' : 'Größte Verluste'} right={
      <span className="seg-group rv-seg">
        <button type="button" className={`seg-btn ${mode === 'up' ? 'active' : ''}`} onClick={() => setMode('up')} aria-label="Größte Sprünge"><Trend d={1} size={11} /></button>
        <button type="button" className={`seg-btn ${mode === 'down' ? 'active' : ''}`} onClick={() => setMode('down')} aria-label="Größte Verluste"><Trend d={-1} size={11} /></button>
      </span>}>
      {list.length === 0 ? <div className="rv-empty">{mode === 'up' ? 'Niemand wurde aufgewertet.' : 'Niemand wurde abgewertet.'}</div>
        : <div className="rv-top">{list.map(({ r, i }) => {
          return (
            <button key={r.r.playerId} type="button" className="rv-top-row" onClick={() => onPick(i)}>
              <span className="rv-top-face">{r.p && <PlayerAvatar player={r.p} club={club} size={40} />}</span>
              <span className="rv-top-txt"><b>{r.first} {r.last}</b><span><PosBadge pos={r.r.position} /> <MainWhy row={r} /></span></span>
              <span className="rv-top-val"><b className={cls(r.delta)}>{sgn(r.delta)}</b><span>{r.r.oldOverall} → {r.r.newOverall}</span></span>
            </button>
          );
        })}</div>}
    </DashBox>
  );
}

/** Links: Überblick aller Spieler (alphabetisch), Ergebnisse erscheinen nacheinander. */
export function Overview({ rows, shown, current, picked, onPick, right }: {
  rows: ShowRow[]; shown: number; current: number; picked: number | null; onPick: (i: number) => void; right: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => { (ref.current?.querySelector('tr.cur') as HTMLElement | null)?.scrollIntoView?.({ block: 'nearest' }); }, [current]);
  return (
    <DashBox className="rv-over" title="Überblick" right={right} rows={2} flush>
      <div className="rv-scroll" ref={ref}>
        <table className="dtable rv-table">
          <thead>
            <tr><th className="rv-c-st" /><th>Pos.</th><th>Spieler</th><th className="num">Alter</th><th className="num">Alt</th><th className="num">Neu</th><th className="num">+/−</th></tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const done = i < shown;
              const sel = picked != null ? picked === i : current === i;
              return (
                <tr key={row.r.playerId} className={`${done ? 'done ' + cls(row.delta) : 'open'} ${sel ? 'cur' : ''}`} onClick={done ? () => onPick(i) : undefined}>
                  <td className="rv-c-st">{done ? <Trend d={row.delta} /> : <span className="rv-open" />}</td>
                  <td><PosBadge pos={row.r.position} /></td>
                  <td className="rv-c-name"><b>{row.last}</b>, {row.first}</td>
                  <td className="num">{row.r.age}</td>
                  <td className="num">{row.r.oldOverall}</td>
                  <td className={`num rv-c-new ${done ? cls(row.delta) : ''}`}>{done ? row.r.newOverall : '·'}</td>
                  <td className={`num rv-c-d ${done ? cls(row.delta) : ''}`}>{done && row.delta ? sgn(row.delta) : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DashBox>
  );
}
