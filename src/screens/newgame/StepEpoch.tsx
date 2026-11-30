import { seasonLabelOf } from '../../data/world/countries';
import { MAX_START_YEAR, MIN_START_YEAR } from '../../game/startYear';
import { InfoTip } from '../../ui/InfoTip';
import { eraKey, rangePct, type NewGameDraft } from './draft';
import { comingUp, countryName, epochOf, epochText, eraRules } from './eraFacts';

// Schritt 3: Epoche — Startjahr groß mit Bild der Epoche (Platzhalter: gezeichnete Jahreszahl), Regeln der
// Saison im Heimatland als Kacheln, „Was dich erwartet“ aus der Chronik. Das Heimatland wählt man danach;
// bis dahin gelten die Regeln des vorgewählten Landes (Standard Deutschland).
const ERA_STOPS = [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025];

export function StepEpoch({ d, chooseYear }: { d: NewGameDraft; chooseYear: (y: number) => void }) {
  const y = d.startYear;
  const ep = epochOf(y);
  const rules = eraRules(y, d.country);
  const next = comingUp(y);
  return (
    <div className="ng-epoch" data-era={eraKey(y)}>
      <section className="ng-panel ng-epoch-hero">
        <div className="ng-epoch-art" data-img={ep.file} style={ep.image ? { backgroundImage: `url(${ep.image})` } : undefined}>
          {!ep.image && <span className="ng-epoch-ghost" aria-hidden>{String(Math.floor(y / 10) * 10).slice(2)}er</span>}
          <div className="ng-epoch-cap">
            <span className="ng-epoch-label">{ep.label}</span>
            <div className="ng-year">
              <button type="button" className="ng-btn ghost square" aria-label="Ein Jahr früher" disabled={y <= MIN_START_YEAR} onClick={() => chooseYear(y - 1)}>−</button>
              <div className="ng-year-val"><b>{y}</b><small>Saison {seasonLabelOf(y)} · Start 1. Juli</small></div>
              <button type="button" className="ng-btn ghost square" aria-label="Ein Jahr später" disabled={y >= MAX_START_YEAR} onClick={() => chooseYear(y + 1)}>+</button>
            </div>
          </div>
        </div>
        <input className="ng-range ng-year-range" style={rangePct(y, MIN_START_YEAR, MAX_START_YEAR)} type="range" min={MIN_START_YEAR} max={MAX_START_YEAR} step={1} value={y} aria-label="Startjahr" onChange={(e) => chooseYear(+e.target.value)} />
        <div className="ng-stops">
          {ERA_STOPS.filter((s) => s <= MAX_START_YEAR).map((s) => (
            <button key={s} type="button" className={y === s ? 'on' : ''} onClick={() => chooseYear(s)}>{s}</button>
          ))}
        </div>
        <p className="ng-epoch-text">{epochText(y)}</p>
      </section>

      <section className="ng-panel ng-epoch-side">
        <div className="ng-h-row">
          <h3 className="ng-h">Regeln {seasonLabelOf(y)} <InfoTip k="startjahr" /></h3>
          <span className="ng-h-side">{countryName(d.country)}</span>
        </div>
        <div className="ng-rules">
          {rules.map((r) => (
            <div key={r.k} className="ng-rule" data-rule={r.k}>
              <span>{r.label}</span>
              <b>{r.value}</b>
              <small>{r.note}</small>
            </div>
          ))}
        </div>
        <h3 className="ng-h ng-h-gap">Was dich erwartet</h3>
        {next.length ? (
          <ol className="ng-coming">
            {next.map((e) => <li key={`${e.year}-${e.title}`}><b>{e.year}</b><span>{e.title}</span></li>)}
          </ol>
        ) : <p className="ng-note">Ab hier schreibt deine Spielwelt die Geschichte selbst weiter.</p>}
      </section>
    </div>
  );
}
