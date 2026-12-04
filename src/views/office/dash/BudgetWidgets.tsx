// =============================================================================
// ZENTRALE – Transferbudget und Gehaltsbudget (Wunsch Pascal 12/2026, ersetzen die
// frühere Box „Budget“). Links der verfügbare Betrag groß, rechts der verbrauchte;
// der Balken füllt sich, je mehr verbraucht ist (über 100 % rot).
// =============================================================================
import type { InfoKey } from '../../../data/infoTexts';
import type { Game } from '../../../game/state';
import type { Screen } from '../../../shell/navigation';
import { fmtDM, fmtPrice, fmtWageShort } from '../../../ui/format';
import { budgetOf } from './data';
import { Widget } from './LeftWidgets';

type Go = (s: Screen) => void;

function BudgetBox({ title, info, onGoto, left, leftNeg, usedLabel, used, share }: {
  title: string; info: InfoKey; onGoto: Go; left: string; leftNeg?: boolean; usedLabel: string; used: string; share: number;
}) {
  const pct = Math.round(share * 100);
  return (
    <Widget title={title} info={info} to="finances" onGoto={onGoto} right={`${pct} % verbraucht`} className="dz-bud">
      <div className="dz-bud-grid">
        <div className="dz-bud-k">
          <span>Verfügbares Budget</span>
          <b className={`dz-bud-big ${leftNeg ? 'neg' : ''}`}>{left}</b>
        </div>
        <div className="dz-bud-k dz-r">
          <span>{usedLabel}</span>
          <b>{used}</b>
        </div>
      </div>
      <span className="dz-track dz-bud-bar">
        <i style={{ width: `${Math.max(0, Math.min(100, share * 100))}%`, background: share > 1 ? 'var(--red)' : 'var(--bar-fill-hi)' }} />
      </span>
    </Widget>
  );
}

export function TransferBudgetWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const b = budgetOf(g);
  return <BudgetBox title="Transferbudget" info="transferbudget" onGoto={onGoto}
    left={fmtPrice(b.transferLeft)} leftNeg={b.transferLeft < 0}
    usedLabel="Diese Saison ausgegeben" used={fmtDM(b.transferSpent)} share={b.transferUsed} />;
}

export function WageBudgetWidget({ g, onGoto }: { g: Game; onGoto: Go }) {
  const b = budgetOf(g);
  return <BudgetBox title="Gehaltsbudget" info="gehaltsbudget" onGoto={onGoto}
    left={fmtWageShort(b.wageBudget - b.wages)} leftNeg={b.wages > b.wageBudget}
    usedLabel="Gehaltskosten" used={fmtWageShort(b.wages)} share={b.wageUsed} />;
}
