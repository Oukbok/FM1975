// =============================================================================
// Finanzen › Budget, Box „Aufteilung“ (Wunsch Pascal: Platz nutzen, nichts bricht um):
// je Posten eine Zeile – Name | waagerechter Balken (hell = Budget, schraffiert =
// gebunden bzw. ausgegeben, Strich = Mindestreserve) | Betrag mit „davon gebunden“.
// Die Zeilen teilen sich die Höhe der Box, darunter eine Achse mit geraden Schritten.
// =============================================================================
import Short from '../../../ui/Short';
import type { BudgetPlan, BudgetSplit } from '../../../game/budgetPlan';
import { sumIncome } from '../../../game/budgetForecast';
import { fmtDM } from '../../../ui/format';
import { fmtAxisMoney, moneyAxis } from '../../../ui/moneyAxis';
import { BUDGET_COLS, colBound, colValues } from './BudgetParts';

export function BudgetSplitRows({ p, s, ist }: { p: BudgetPlan; s: BudgetSplit; ist?: BudgetSplit }) {
  const v = colValues(p, s);
  const bound = colBound(p, ist);
  const axis = moneyAxis(Math.max(1, ...BUDGET_COLS.map((c) => Math.max(v[c.key], bound[c.key])), p.reserveMin), 4);
  const pct = (x: number) => `${Math.max(0, Math.min(100, (x / axis.max) * 100))}%`;
  const avail = p.balanceBase + sumIncome(p.income);
  return (
    <div className="bsr">
      <div className="bsr-rows">
        {BUDGET_COLS.map((c) => {
          const val = v[c.key];
          const b = Math.min(bound[c.key], Math.max(val, bound[c.key]));
          const low = c.key === 'reserve' && val < p.reserveMin;
          const sub = c.key === 'reserve'
            ? `Vorgabe ${fmtDM(p.reserveMin)}`
            : bound[c.key] > 0 ? `${c.key === 'wages' || c.key === 'youth' || c.key === 'other' ? 'gebunden' : 'ausgegeben'} ${fmtDM(bound[c.key])}` : 'noch frei';
          return (
            <div key={c.key} className="bsr-row">
              <span className="bsr-name"><Short s={c.short} title={c.label}>{c.label}</Short></span>
              <span className="bsr-track">
                {axis.ticks.slice(1, -1).map((t) => <i key={t} className="bsr-grid" style={{ left: pct(t) }} />)}
                <span className={`bsr-bar bud-c-${c.key} ${low ? 'low' : ''}`} style={{ width: pct(val) }} />
                {b > 0 && c.key !== 'reserve' && <span className="bsr-bound" style={{ width: pct(b) }} />}
                {c.key === 'reserve' && <span className="bsr-min" style={{ left: pct(p.reserveMin) }} title={`Mindestreserve ${fmtDM(p.reserveMin)}`} />}
              </span>
              <span className="bsr-val">
                <b className={low ? 'neg' : ''}>{fmtDM(val)}</b>
                <small>{sub}</small>
              </span>
            </div>
          );
        })}
      </div>
      <div className="bsr-axis">
        <span />
        <span className="bsr-ticks">
          {axis.ticks.map((t, i) => (
            <i key={t} style={{ left: pct(t) }} className={i === 0 ? 'first' : i === axis.ticks.length - 1 ? 'last' : ''}>{fmtAxisMoney(t)}</i>
          ))}
        </span>
        <span />
      </div>
      <div className="bsr-foot">
        <span className="bsr-key"><i className="bud-c-wages" />Budget<i className="bsr-key-hatch" />gebunden/ausgegeben<i className="bsr-key-min" />Mindestreserve</span>
        <span className="bsr-avail">Verfügbar: <b>{fmtDM(avail)}</b></span>
      </div>
    </div>
  );
}
