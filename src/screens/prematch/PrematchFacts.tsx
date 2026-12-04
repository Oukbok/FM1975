// =============================================================================
// Vorschau „Nächstes Spiel“ – Fakten (Stärke, Saison, Tore, Trainer, Hinspiel) und direkter
// Vergleich (Bilanz der letzten zehn Saisons + Ergebnisse, zweispaltig). Redesign 12/2026:
// Papierkarten wie das Briefing. Werte monochrom; Vereinsfarbe nur im Bilanzbalken des eigenen Vereins.
// =============================================================================
import type { H2HRow, PrematchData, PrematchSide } from '../../game/prematch';
import { InfoTip } from '../../ui/InfoTip';

function Split({ l, r }: { l: number; r: number }) {
  const sum = Math.max(0.0001, l + r);
  const lp = (l / sum) * 100;
  return (
    <div className="pm-split" aria-hidden>
      <span className={l >= r ? 'hi' : ''} style={{ width: `${lp}%` }} />
      <span className={r >= l ? 'hi' : ''} style={{ width: `${100 - lp}%` }} />
    </div>
  );
}

const sunTxt = (s: PrematchSide) => (s.season ? `${s.season.won}-${s.season.drawn}-${s.season.lost}` : '–');
const ppg = (s: PrematchSide) => (s.season && s.season.played ? s.season.points / s.season.played : 0);
const goalDiff = (s: PrematchSide) => {
  const [f, a] = (s.season?.goals ?? '0:0').split(':').map(Number);
  return { f: f || 0, a: a || 0 };
};
const rankTip = (s: PrematchSide) => (s.strengthRank ? `Rang ${s.strengthRank} von ${s.strengthOf} in der Liga` : undefined);

export function PrematchFacts({ d }: { d: PrematchData }) {
  const { home: h, away: a } = d;
  const hg = goalDiff(h), ag = goalDiff(a);
  return (
    <section className="pm-col">
      <h3 className="pm-h">Fakten</h3>
      <div className="pm-card">
        <div className="pm-frow">
          <span className="pm-fl"><b>{h.strength.toFixed(1)}</b>{h.strengthRank && <small title={rankTip(h)}>Rang {h.strengthRank}</small>}</span>
          <span className="pm-fc">Mannschaftsstärke <InfoTip k="prematch_staerke" /></span>
          <span className="pm-fr">{a.strengthRank && <small title={rankTip(a)}>Rang {a.strengthRank}</small>}<b>{a.strength.toFixed(1)}</b></span>
          <Split l={Math.max(0, h.strength - 30)} r={Math.max(0, a.strength - 30)} />
        </div>
        <div className="pm-frow">
          <span className="pm-fl"><b>{sunTxt(h)}</b>{h.season && <small>{h.season.points} Pkt.</small>}</span>
          <span className="pm-fc">Saison bisher (S-U-N)</span>
          <span className="pm-fr">{a.season && <small>{a.season.points} Pkt.</small>}<b>{sunTxt(a)}</b></span>
          {h.season && a.season && <Split l={ppg(h) + 0.2} r={ppg(a) + 0.2} />}
        </div>
        <div className="pm-frow">
          <span className="pm-fl"><b>{h.season?.goals ?? '–'}</b></span>
          <span className="pm-fc">Tore</span>
          <span className="pm-fr"><b>{a.season?.goals ?? '–'}</b></span>
          {h.season && a.season && <Split l={Math.max(0.5, hg.f - hg.a + 20)} r={Math.max(0.5, ag.f - ag.a + 20)} />}
        </div>
        <div className="pm-frow pm-frow-coach">
          <span className="pm-fl pm-coach">{h.coach ?? '–'}</span>
          <span className="pm-fc">Trainer</span>
          <span className="pm-fr pm-coach">{a.coach ?? '–'}</span>
        </div>
      </div>
      {d.firstLeg && (
        <div className="pm-leg"><b>{d.firstLeg.label}</b><span>{d.firstLeg.text}</span></div>
      )}
    </section>
  );
}

/** Ergebnis „x:y“ (erste Zahl = Gastgeber des damaligen Spiels) aus Sicht des heutigen Heimvereins. */
function outcome(score: string | null, homeFirst: boolean): 'w' | 'd' | 'l' | null {
  if (!score) return null;
  const [x, y] = score.split(':').map(Number);
  const mine = homeFirst ? x : y, theirs = homeFirst ? y : x;
  return mine > theirs ? 'w' : mine < theirs ? 'l' : 'd';
}

function tally(rows: H2HRow[]) {
  const t = { w: 0, d: 0, l: 0 };
  for (const r of rows) {
    const o1 = outcome(r.h, true), o2 = outcome(r.a, false);
    if (o1) t[o1]++;
    if (o2) t[o2]++;
  }
  return t;
}

function H2HTable({ rows, hCity, aCity }: { rows: H2HRow[]; hCity: string; aCity: string }) {
  return (
    <table className="pm-h2h">
      <thead><tr><th>Saison</th><th>{hCity}</th><th>{aCity}</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.season}><td>{r.season}</td><td className={r.h ? '' : 'pm-dim'}>{r.h ?? '–'}</td><td className={r.a ? '' : 'pm-dim'}>{r.a ?? '–'}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export function PrematchHistory({ d }: { d: PrematchData }) {
  const t = tally(d.h2h);
  const n = t.w + t.d + t.l;
  const pct = (x: number) => `${n ? (x / n) * 100 : 0}%`;
  const hCity = d.home.city || d.home.short, aCity = d.away.city || d.away.short;
  const sameCity = hCity === aCity;
  const hLab = sameCity ? `bei ${d.home.short}` : `in ${hCity}`, aLab = sameCity ? `bei ${d.away.short}` : `in ${aCity}`;
  return (
    <section className="pm-col">
      <h3 className="pm-h">Direkter Vergleich <span className="pm-h-note">{d.h2hScope} · letzte zehn Saisons</span></h3>
      <div className="pm-card pm-hist">
        <div className="pm-tally">
          <div><b>{t.w}</b><span>Siege {d.home.short}</span></div>
          <div><b>{t.d}</b><span>Remis</span></div>
          <div><b>{t.l}</b><span>Siege {d.away.short}</span></div>
        </div>
        <div className="pm-tally-bar" aria-hidden>
          {n > 0
            ? <>
              <span className={`w ${d.home.mine ? 'mine' : ''}`} style={{ width: pct(t.w) }} />
              <span className="d" style={{ width: pct(t.d) }} />
              <span className={`l ${d.away.mine ? 'mine' : ''}`} style={{ width: pct(t.l) }} />
            </>
            : <span className="d" style={{ width: '100%' }} />}
        </div>
        <div className="pm-h2h-wrap">
          <H2HTable rows={d.h2h.slice(0, 5)} hCity={hLab} aCity={aLab} />
          <H2HTable rows={d.h2h.slice(5, 10)} hCity={hLab} aCity={aLab} />
        </div>
        {n === 0 && <p className="pm-h2h-none">Keine solchen Spiele zwischen beiden Vereinen in diesem Zeitraum (erfasst ab Spielbeginn).</p>}
      </div>
    </section>
  );
}
