// =============================================================================
// Taktikerstellung, Schritte 3 „Mit Ball“ und 4 „Gegen den Ball“: links die Anweisungen
// (dieselben Zeilen wie auf der Taktik-Seite, Hinweis „aus der Spielidee“ / „geändert“),
// Mitte das Spielfeld mit dem Entwurf (Zeichnung wie auf der Taktik-Seite), rechts
// „Was das heißt“ – je Anweisung der Text der gewählten Stufe.
// =============================================================================
import { useMemo, useState } from 'react';
import { effectiveFormation } from '../../lineup/lineupOps';
import { INSTR_BY_KEY, instructionState, type InstrKey } from '../instructions';
import { TacticPitch, type Phase } from '../TacticPitch';
import { TeamRows } from '../TeamPanel';
import { Panel, Sec, keysOf, type WizCtx } from './wizardShared';

export function StepPlay({ c, phase }: { c: WizCtx; phase: Phase }) {
  const { g, year, d } = c;
  const [sel, setSel] = useState('');
  const formation = useMemo(() => effectiveFormation(d), [d.formation, d.slotLayout]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = keysOf(d, year, phase);
  const st = instructionState(d, year);
  const ideaSt = instructionState(c.ideaT, year);
  const notes = Object.fromEntries(keys.map((k) => [k, st[k].i === ideaSt[k].i ? 'aus der Spielidee' : 'geändert'])) as Partial<Record<InstrKey, string>>;
  return (
    <div className="twz-split twz-split-play">
      <div className="twz-main twz-rows sb-keep" data-phase={phase}>
        <Sec t={phase === 'ball' ? 'Mit Ball' : 'Gegen den Ball'} />
        <TeamRows t={d} year={year} phase={phase} set={c.upd} notes={notes} />
      </div>
      <section className="twz-pitch tax-box" aria-label="Spielfeld">
        <TacticPitch t={d} year={year} formation={formation} players={g.players} phase={phase} sel={sel || null} onSelect={setSel} pairs={[]} focus={null} />
      </section>
      <Panel>
        <Sec t="Was das heißt" />
        <div className="twz-means">
          {keys.map((k) => {
            const def = INSTR_BY_KEY[k];
            const o = def.opts[st[k].i];
            return <div key={k}><b>{def.label}: {o?.label}</b><span>{o?.text}</span></div>;
          })}
        </div>
      </Panel>
    </div>
  );
}
