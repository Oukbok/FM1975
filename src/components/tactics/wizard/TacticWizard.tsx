// =============================================================================
// „Neue Taktik erstellen“ (Wahl Pascal 12/2026: Ablauf A, Mockups tactics-mockups/11–15,
// Schritt Formation = runde2/07): ein großes Fenster mit sechs Schritten – Spielidee,
// Formation, Mit Ball, Gegen den Ball, Rollen, Einüben. Gearbeitet wird an einem Entwurf
// (Kopie der Taktik); erst „Taktik übernehmen“ schreibt ihn in die Taktik des Vereins.
// Dabei wird die alte Taktik unter „Taktik laden“ gespeichert, die neue ebenfalls, und
// sie wird zur Grundidee für den kleinen Spielraum im Alltag (tactics/tacticBase.ts,
// je Manager gebündelt in game.humans). CSS `.twz-*` in 28-tactic-wizard.css.
// =============================================================================
import { useEffect, useMemo, useState } from 'react';
import type { Player, Tactics } from '../../../types';
import type { Game } from '../../../game/state';
import { getFormation } from '../../../data/formations';
import { recommendFormations } from '../../../data/formationAdvice';
import { eraRules } from '../../../engine/match/era';
import { formationFam, validCohesion } from '../../../engine/cohesion';
import Icon from '../../Icon';
import { reformTo } from '../../lineup/lineupOps';
import { PRESETS } from '../instructions';
import { saveTactic } from '../savedTactics';
import { setTacticBase } from '../tacticBase';
import { StepFormation } from './StepFormation';
import { StepIdea } from './StepIdea';
import { StepPlay } from './StepPlay';
import { StepPractice } from './StepPractice';
import { StepRoles } from './StepRoles';
import { OWN_IDEA, type WizCtx } from './wizardShared';

const STEPS = ['Spielidee', 'Formation', 'Mit Ball', 'Gegen den Ball', 'Rollen', 'Einüben'];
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
  const [ideaT, setIdeaT] = useState<Tactics>(orig);
  const [name, setName] = useState(() => `Eigene Taktik ${seasonTag(year)}`);
  const [touchedForm, setTouchedForm] = useState(false);
  const benchSize = eraRules(year).benchSize;
  const squad = (club.playerIds as string[]).map((id) => g.players[id]).filter(Boolean) as Player[];

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);

  const upd = (p: Partial<Tactics>) => setD((x) => ({ ...x, ...p }));
  const ideaName = (id: string) => (id === OWN_IDEA ? 'Eigene Taktik' : PRESETS.find((p) => p.id === id)?.name ?? 'Taktik');
  const withFormation = (base: Tactics, fid: string): Tactics => {
    const n = copy(base);
    if (getFormation(fid).id === getFormation(orig.formation).id) {
      Object.assign(n, { formation: orig.formation, slotLayout: copy(orig.slotLayout), lineupMap: copy(orig.lineupMap), startingXI: copy(orig.startingXI),
        assignedPositions: copy(orig.assignedPositions), substitutes: copy(orig.substitutes), roles: copy(orig.roles), playerInstr: copy(orig.playerInstr) });
      return n;
    }
    reformTo(n, fid, squad, g.players, benchSize);
    n.roles = {};
    n.playerInstr = {};
    return n;
  };
  const pickIdea = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    const instr = p ? p.patch : null;
    const next = { ...d, ...(instr ?? pickInstr(orig)) } as Tactics;
    setIdeaId(id);
    setIdeaT({ ...orig, ...(instr ?? {}) } as Tactics);
    // Formation folgt der ersten Empfehlung, solange man sie nicht selbst gewählt hat
    if (!touchedForm && p) {
      const co = club.cohesion;
      const rec = recommendFormations(id, year, (f) => (validCohesion(co) ? formationFam(co, f) : 0))[0];
      setD(rec ? withFormation(next, rec.f.id) : next);
    } else setD(next);
    setName(`${ideaName(id)} ${seasonTag(year)}`);
  };
  const pickFormation = (fid: string) => { setTouchedForm(true); setD((x) => withFormation(x, fid)); };

  const apply = () => {
    const nm = name.trim() || `${ideaName(ideaId)} ${seasonTag(year)}`;
    saveTactic(g, orig, year, `Vorher ${seasonTag(year)}`);
    const { oppFocus } = t;
    Object.assign(t, copy(d), { oppFocus });
    saveTactic(g, t, year, nm);
    setTacticBase(g, t, year, nm, ideaId === OWN_IDEA ? undefined : ideaId);
    onApplied(`Neue Taktik: ${nm}`);
    onClose();
  };

  const c: WizCtx = { g, year, orig, d, upd, ideaId, ideaT };
  const last = step === STEPS.length - 1;
  const footNote = step === 0 ? 'Die alte Taktik bleibt unter „Taktik laden“ erhalten.'
    : step === 1 ? 'Empfehlung = Aufbau der Formation passt zur Spielidee. Ob der Kader dazu passt, entscheidest du.'
      : last ? 'Die alte Taktik wird gespeichert und bleibt ladbar.'
        : `Spielidee: ${ideaName(ideaId)} · Formation: ${getFormation(d.formation).label}`;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl twz-modal" role="dialog" aria-label="Neue Taktik erstellen" data-step={step} onClick={(e) => e.stopPropagation()}>
        <div className="mx-head">
          <h2>Neue Taktik erstellen</h2>
          <span className="mx-sub">Schritt {step + 1} von {STEPS.length} · Saison {year}/{String((year + 1) % 100).padStart(2, '0')}</span>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Schließen"><Icon name="close" size={20} /></button>
        </div>
        <div className="twz-steps">
          {STEPS.map((s, i) => [
            i > 0 && <span key={`l${i}`} className="twz-step-line" />,
            <button key={s} type="button" className={`twz-step${i < step ? ' done' : ''}${i === step ? ' cur' : ''}`} data-step={i} onClick={() => setStep(i)}>
              <span className="n">{i < step ? <Icon name="check" size={15} /> : i + 1}</span><span>{s}</span>
            </button>,
          ])}
        </div>
        <div className="mx-body twz-body">
          {step === 0 && <StepIdea c={c} onIdea={pickIdea} />}
          {step === 1 && <StepFormation c={c} onFormation={pickFormation} />}
          {step === 2 && <StepPlay key="ball" c={c} phase="ball" />}
          {step === 3 && <StepPlay key="gegen" c={c} phase="gegen" />}
          {step === 4 && <StepRoles c={c} />}
          {step === 5 && <StepPractice c={c} name={name} onName={setName} />}
        </div>
        <div className="mx-foot twz-foot">
          <span className="twz-foot-note">{footNote}</span>
          <button type="button" className="b3" onClick={step === 0 ? onClose : () => setStep(step - 1)}>{step === 0 ? 'Abbrechen' : 'Zurück'}</button>
          {last
            ? <button type="button" className="b3 b3-primary" data-act="tactic-apply" onClick={apply}>Taktik übernehmen</button>
            : <button type="button" className="b3 b3-primary" data-act="wizard-next" onClick={() => setStep(step + 1)}>Weiter: {STEPS[step + 1]}</button>}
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
