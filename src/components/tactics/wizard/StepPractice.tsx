// =============================================================================
// Taktikerstellung, Schritt 6 „Einüben“: Name, Zusammenfassung (Abweichungen von der
// alten Taktik als „neu“), Eingespieltheit heute / nach dem Wechsel / nach 1, 3, 6 Wochen
// (Schätzung: zwei Taktikeinheiten und ein Spiel je Woche, engine/cohesion.ts `practice`)
// und was danach im Alltag noch frei ist (tactics/tacticBase.ts).
// =============================================================================
import { useMemo } from 'react';
import { getFormation } from '../../../data/formations';
import { cohesionOf, practice, validCohesion, type Cohesion } from '../../../engine/cohesion';
import Icon from '../../Icon';
import { PRESETS, instructionState } from '../instructions';
import { InstrList, OWN_IDEA, Panel, Sec, keysOf, type WizCtx } from './wizardShared';

const WEEKS = [1, 3, 6];

export function StepPractice({ c, name, onName }: { c: WizCtx; name: string; onName: (v: string) => void }) {
  const { g, year, d, orig } = c;
  const co = g.clubs[g.managedClubId]?.cohesion;
  const xi = Object.values(d.lineupMap ?? {});
  const curve = useMemo(() => {
    if (!validCohesion(co)) return null;
    const now = cohesionOf(co, orig, year).total;
    const sim: Cohesion = JSON.parse(JSON.stringify(co));
    const out = [{ t: 'Heute', v: now }, { t: 'Nach dem Wechsel', v: cohesionOf(sim, d, year, d.formation, xi).total }];
    let w = 0;
    for (const target of WEEKS) {
      for (; w < target; w++) { practice(sim, d, year, 0.035, 0.02); practice(sim, d, year, 0.035, 0.02); practice(sim, d, year, 0.14, 0.08); }
      out.push({ t: `Nach ${target} ${target === 1 ? 'Woche' : 'Wochen'}`, v: cohesionOf(sim, d, year, d.formation, xi).total });
    }
    return out;
  }, [JSON.stringify(d)]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = keysOf(d, year);
  const a = instructionState(d, year), b = instructionState(orig, year);
  const changed = keys.filter((k) => a[k].i !== b[k].i).length;
  const sameForm = getFormation(d.formation).id === getFormation(orig.formation).id;
  const idea = c.ideaId === OWN_IDEA ? 'Eigene Idee' : PRESETS.find((p) => p.id === c.ideaId)?.name ?? '';
  return (
    <div className="twz-split twz-split-practice">
      <Panel className="twz-sum">
        <Sec t="Deine neue Taktik" />
        <input className="twz-input" value={name} maxLength={28} aria-label="Name der Taktik" onChange={(e) => onName(e.target.value)} />
        <div className="twz-list"><span>Spielidee</span><b>{idea}</b><span>Formation</span><b className={sameForm ? '' : 'chg'}>{getFormation(d.formation).label}</b></div>
        <Sec t="Mit Ball" />
        <InstrList t={d} year={year} keys={keysOf(d, year, 'ball')} base={orig} />
        <Sec t="Gegen den Ball" />
        <InstrList t={d} year={year} keys={keysOf(d, year, 'gegen')} base={orig} />
      </Panel>
      <div className="twz-main">
        <Panel>
          <Sec t="Eingespielt" />
          <p className="twz-txt">{changed} von {keys.length} Anweisungen ändern sich, {sameForm ? 'die Formation bleibt' : 'dazu eine neue Formation'}. Die Mannschaft lernt die neue Spielweise durch Spiele und Taktiktraining.</p>
          {curve ? (
            <div className="twz-curve">
              {curve.map((x) => (
                <div key={x.t}>
                  <span className="t">{x.t}</span>
                  <span className="twz-col"><i style={{ height: `${Math.max(4, Math.min(100, x.v))}%` }} /></span>
                  <span className="v">{Math.round(x.v)} %</span>
                </div>
              ))}
            </div>
          ) : <p className="twz-txt">Noch keine Werte zur Eingespieltheit.</p>}
          <p className="twz-note">Gestrichelt: 80 % = normale Leistung. Darunter mehr Fehler im Spiel. Schätzung mit zwei Taktikeinheiten und einem Spiel pro Woche.</p>
        </Panel>
        <Panel>
          <Sec t="Danach im Alltag" />
          <div className="twz-rule">
            <Icon name="check" size={18} /><span>Mentalität und Einsatz frei – das ist die Ansage für das einzelne Spiel.</span>
            <Icon name="check" size={18} /><span>Jede andere Anweisung eine Stufe hin oder her: kleine Korrekturen kosten kaum Eingespieltheit.</span>
            <Icon name="check" size={18} /><span>Formation, Rollen und Einzelanweisungen der Spieler bleiben frei.</span>
            <Icon name="lockClosed" size={18} /><span>Größere Sprünge (Manndeckung auf Raumdeckung, Pressing tief auf hoch) gehen nur über eine neue Taktikerstellung.</span>
          </div>
        </Panel>
      </div>
    </div>
  );
}
