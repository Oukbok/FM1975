// =============================================================================
// „Neue Taktik erstellen“ (Runde 4, Wahl Pascal 12/2026: Mockups runde4/01 und 05):
// drei Schritte – Grundidee, Offensiv (Formation mit Ball), Defensiv (Formation gegen den
// Ball). Links die Schritte und die Werte der Elf, Mitte die Auswahl, rechts die Wahl im Detail.
// Gearbeitet wird an einem Entwurf; erst „Taktik übernehmen“ schreibt ihn in die Taktik des
// Vereins und führt auf die vorbelegte Taktik-Seite (Feinschliff dort). Die alte Taktik wird
// unter „Taktik laden“ gespeichert, die neue ebenfalls, und sie wird zur Grundidee für den
// Spielraum im Alltag (tactics/tacticBase.ts, je Manager in game.humans).
// CSS `.twz-*` in 28-tactic-wizard.css.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import type { Player, Tactics } from '../../../types';
import type { Game } from '../../../game/state';
import { getFormation } from '../../../data/formations';
import { recommendFormations } from '../../../data/formationAdvice';
import { eraRules } from '../../../engine/match/era';
import { defFormationOf } from '../../../engine/defShape';
import { xiOfTactics } from '../../../engine/lineupFacts';
import Icon from '../../Icon';
import { reformTo } from '../../lineup/lineupOps';
import { PRESETS } from '../instructions';
import { saveTactic } from '../savedTactics';
import { setTacticBase } from '../tacticBase';
import { squadProfile } from '../tacticInfo';
import { StepIdea } from './StepIdea';
import { StepShape } from './StepShape';
import { OWN_IDEA, SAME_DEF, WizSide, famOf, type WizCtx } from './wizardShared';

const STEPS = ['Grundidee', 'Offensiv', 'Defensiv'];
const copy = <T,>(x: T): T => (x === undefined ? x : JSON.parse(JSON.stringify(x)) as T);
function seasonTag(year: number): string { return `${String(year % 100).padStart(2, '0')}/${String((year + 1) % 100).padStart(2, '0')}`; }

export function TacticWizard({ g, t, year, onClose, onApplied }: {
  g: Game; t: Tactics; year: number; onClose: () => void;
  /** Nach „Taktik übernehmen“ mit einer kurzen Meldung. */
  onApplied: (note: string) => void;
}) {
  const club = g.clubs[g.managedClubId];
  const orig = useMemo(() => copy(t), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Tactics>(() => copy(t));
  const [ideaId, setIdeaId] = useState<string>(OWN_IDEA);
  const [touchedForm, setTouchedForm] = useState(false);
  const benchSize = eraRules(year).benchSize;
  const squad = (club.playerIds as string[]).map((id) => g.players[id]).filter(Boolean) as Player[];
  const profile = useMemo(() => squadProfile(xiOfTactics(d, g.players)), [JSON.stringify(d.lineupMap)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const ideaName = (id: string) => (id === OWN_IDEA ? 'Eigene Idee' : PRESETS.find((p) => p.id === id)?.name ?? 'Taktik');
  const withFormation = (base: Tactics, fid: string): Tactics => {
    const n = copy(base);
    if (getFormation(fid).id === getFormation(orig.formation).id) {
      Object.assign(n, { formation: orig.formation, slotLayout: copy(orig.slotLayout), lineupMap: copy(orig.lineupMap), startingXI: copy(orig.startingXI),
        assignedPositions: copy(orig.assignedPositions), substitutes: copy(orig.substitutes), roles: copy(orig.roles), playerInstr: copy(orig.playerInstr) });
    } else {
      reformTo(n, fid, squad, g.players, benchSize);
      n.roles = {};
      n.playerInstr = {};
    }
    // Eigene Form gegen den Ball nur, wenn sie zur neuen Formation passt (Libero ↔ Kette)
    const def = defFormationOf(n);
    if (n.defFormation && (!def || def.libero !== getFormation(fid).libero)) n.defFormation = undefined;
    return n;
  };
  const pickIdea = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    const next = { ...d, ...(p ? p.patch : pickInstr(orig)) } as Tactics;
    setIdeaId(id);
    // Formation folgt der ersten Empfehlung, solange man sie nicht selbst gewählt hat
    if (!touchedForm && p) {
      const rec = recommendFormations(id, year, (f) => famOf(g, f))[0];
      setD(rec ? withFormation(next, rec.f.id) : next);
    } else setD(next);
  };
  const pickFormation = (fid: string) => { setTouchedForm(true); setD((x) => withFormation(x, fid)); };
  const pickDef = (fid: string) => setD((x) => ({ ...x, defFormation: fid === SAME_DEF ? undefined : fid }));

  const apply = () => {
    const nm = `${ideaName(ideaId)} ${seasonTag(year)}`;
    saveTactic(g, orig, year, `Vorher ${seasonTag(year)}`);
    const { oppFocus } = t;
    Object.assign(t, copy(d), { oppFocus });
    if (!d.defFormation) delete t.defFormation;
    saveTactic(g, t, year, nm);
    setTacticBase(g, t, year, nm, ideaId === OWN_IDEA ? undefined : ideaId);
    onApplied(`Neue Taktik: ${nm}`);
    onClose();
  };

  const c: WizCtx = { g, year, orig, d, ideaId, profile };
  const last = step === STEPS.length - 1;
  const picks = [ideaName(ideaId), getFormation(d.formation).label, defFormationOf(d)?.label ?? 'wie mit Ball'];
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl twz-modal" role="dialog" aria-label="Neue Taktik erstellen" data-step={step} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head">
          <h2>Neue Taktik erstellen</h2>
          <span className="mx-sub">Schritt {step + 1} von {STEPS.length} · {step === 1 ? 'Formation mit Ball' : step === 2 ? 'Formation gegen den Ball' : 'Grundidee'}</span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Schließen"><Icon name="close" size={20} /></button>
        </div>
        <div className={`mx-body twz-body s${step}`}>
          <WizSide steps={STEPS} step={step} picks={picks} onStep={setStep} profile={profile} before={getFormation(orig.formation).label} />
          {step === 0 && <StepIdea c={c} onIdea={pickIdea} onFormation={pickFormation} />}
          {step === 1 && <StepShape key="off" c={c} mode="off" onPick={pickFormation} />}
          {step === 2 && <StepShape key="def" c={c} mode="def" onPick={pickDef} />}
        </div>
        <div className="mx-foot twz-foot">
          <span className="twz-foot-note">Die Grundidee legt fest, wie weit du später im Alltag verstellen darfst: Mentalität und Einsatz frei, das meiste eine Stufe, Deckung, Abseitsfalle und Ballverlust fest.</span>
          <button type="button" className="b3" onClick={step === 0 ? onClose : () => setStep(step - 1)}>{step === 0 ? 'Abbrechen' : <><Icon name="navPrev" size={16} /> Zurück</>}</button>
          {last
            ? <button type="button" className="b3 b3-primary" data-act="tactic-apply" onClick={apply}>Taktik übernehmen <Icon name="navNext" size={16} /></button>
            : <button type="button" className="b3 b3-primary" data-act="wizard-next" onClick={() => setStep(step + 1)}>Weiter: {STEPS[step + 1]} <Icon name="navNext" size={16} /></button>}
        </div>
      </div>
    </div>
  );
}

/** Anweisungen der alten Taktik (für „Eigene Idee“). */
function pickInstr(t: Tactics): Partial<Tactics> {
  const { style, defStyle, effort, buildup, tempo, widthFocus, crossStyle, marking, pressing, defensiveLine, tackleHardness, offsideTrap, counterPress } = t;
  return { style, defStyle, effort, buildup, tempo, widthFocus, crossStyle, marking, pressing, defensiveLine, tackleHardness, offsideTrap, counterPress };
}
