import { seasonLabelOf } from '../../data/world/countries';
import { MAX_START_YEAR, MIN_START_YEAR } from '../../game/startYear';
import { InfoTip } from '../../ui/InfoTip';
import { IRONMAN_TEXT } from '../../game/ironman';
import { eraKey, rangePct, type NewGameDraft } from './draft';
import { comingUp, countryName, epochOf, epochText, eraRules } from './eraFacts';

// Schritt 1: Epoche (Wunsch Pascal 8.12.2026: Startjahr zuerst, alles Weitere richtet sich danach) — Startjahr groß mit Bild der Epoche (Platzhalter: gezeichnete Jahreszahl), Regeln der
// Saison im Heimatland als Kacheln, „Was dich erwartet“ aus der Chronik. Das Heimatland wählt man danach;
// bis dahin gelten die Regeln des vorgewählten Landes (Standard Deutschland).
// Feste Plätze (Pascal 30.11.): beim Durchschalten der Jahre verschiebt sich nichts – Regeln immer in
// RULE_SLOTS Kacheln (leere Plätze gedimmt), „Was dich erwartet“ immer COMING_ROWS Zeilen, Texte mit
// fester Zeilenzahl (zu lange Texte gekürzt, voller Text als Tooltip).
const ERA_STOPS = [1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020, 2025];
const RULE_SLOTS = 8;
const COMING_ROWS = 4;

export function StepEpoch({ d, chooseYear, set }: { d: NewGameDraft; chooseYear: (y: number) => void; set: (p: Partial<NewGameDraft>) => void }) {
  const y = d.startYear;
  const ep = epochOf(y);
  const rules = eraRules(y, d.country);
  const next = comingUp(y, COMING_ROWS, d.country);
  return (
    <div className="ng-epoch" data-era={eraKey(y)}>
      <section className="ng-panel ng-epoch-hero">
        <div className="ng-epoch-art" data-img={ep.file} style={ep.image ? { backgroundImage: `url(${ep.image})` } : undefined}>
          {!ep.image && <span className="ng-epoch-ghost" aria-hidden>{String(Math.floor(y / 10) * 10).slice(2)}er</span>}
          <div className="ng-epoch-cap">
            <span className="ng-epoch-label" title={ep.label}>{ep.label}</span>
            <div className="ng-year">
              <button type="button" className="ng-btn ghost square" aria-label="Ein Jahr früher" disabled={y <= MIN_START_YEAR} onClick={() => chooseYear(y - 1)}>−</button>
              <b className="ng-year-num">{y}</b>
              <button type="button" className="ng-btn ghost square" aria-label="Ein Jahr später" disabled={y >= MAX_START_YEAR} onClick={() => chooseYear(y + 1)}>+</button>
            </div>
            <small className="ng-year-sub">Saison {seasonLabelOf(y)} · Start 1. Juli</small>
          </div>
        </div>
        <input className="ng-range ng-year-range" style={rangePct(y, MIN_START_YEAR, MAX_START_YEAR)} type="range" min={MIN_START_YEAR} max={MAX_START_YEAR} step={1} value={y} aria-label="Startjahr" onChange={(e) => chooseYear(+e.target.value)} />
        <div className="ng-stops">
          {ERA_STOPS.filter((s) => s <= MAX_START_YEAR).map((s) => (
            <button key={s} type="button" className={y === s ? 'on' : ''} onClick={() => chooseYear(s)}>{s}</button>
          ))}
        </div>
        <p className="ng-epoch-text" title={epochText(y)}>{epochText(y)}</p>
      </section>

      <section className="ng-panel ng-epoch-side">
        <div className="ng-h-row">
          <h3 className="ng-h">Regeln {seasonLabelOf(y)} <InfoTip k="startjahr" /></h3>
          <span className="ng-h-side">{countryName(d.country)}</span>
        </div>
        <div className="ng-rules">
          {Array.from({ length: RULE_SLOTS }, (_, i) => {
            const r = rules[i];
            if (!r) return <div key={`leer-${i}`} className="ng-rule empty" aria-hidden><span>&nbsp;</span><b>&nbsp;</b><small>&nbsp;</small></div>;
            return (
              <div key={r.k} className="ng-rule" data-rule={r.k} title={`${r.label}: ${r.value} – ${r.note}`}>
                <span>{r.label}</span>
                <b>{r.value}</b>
                <small>{r.note}</small>
              </div>
            );
          })}
        </div>
        <h3 className="ng-h ng-h-gap">Was dich erwartet</h3>
        <ol className="ng-coming">
          {Array.from({ length: COMING_ROWS }, (_, i) => {
            const e = next[i];
            if (e) return <li key={`${e.year}-${e.title}`} title={e.title}><b>{e.year}</b><span>{e.title}</span></li>;
            if (i === 0) return <li key="leer-0" className="note"><span>Ab hier schreibt deine Spielwelt die Geschichte selbst weiter.</span></li>;
            return <li key={`leer-${i}`} className="empty" aria-hidden />;
          })}
        </ol>
        {/* Spielmodus gleich am Anfang (Wunsch Pascal 8.12.2026): Normal oder Ironman (game/ironman.ts). */}
        <div className="ng-push ng-ironman">
          <h3 className="ng-h">Spielmodus <InfoTip k="ironman" /></h3>
          <div className="ng-indoor ng-ironman-opts" role="radiogroup" aria-label="Spielmodus">
            {([[false, 'Normal', IRONMAN_TEXT.off], [true, 'Ironman', IRONMAN_TEXT.on]] as const).map(([on, label, text]) => (
              <button key={label} type="button" role="radio" aria-checked={d.ironman === on} data-ironman={on ? 'on' : 'off'}
                className={`rad ng-indoor-opt ng-ironman-opt ${d.ironman === on ? 'on' : ''}`} onClick={() => set({ ironman: on })}>
                <span className="ng-indoor-txt"><b>{label}</b><small>{text}</small></span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
