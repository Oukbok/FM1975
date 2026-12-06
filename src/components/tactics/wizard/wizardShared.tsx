// =============================================================================
// Taktikerstellung (Runde 4): gemeinsame Bausteine – Entwurf, linke Spalte mit Schritten
// und „Dein Kader“, Kennzahlen einer Formation (Druck vorn, Kompakt, Vertraut), Plus/Minus.
// =============================================================================
import type { ReactNode } from 'react';
import type { Tactics } from '../../../types';
import type { Game } from '../../../game/state';
import type { Formation } from '../../../data/formations';
import { formationTraits } from '../../../data/formationAdvice';
import { formationFam, validCohesion } from '../../../engine/cohesion';
import { LevelBoxes } from '../../../ui/StepBoxes';
import Icon from '../../Icon';
import { INSTR_BY_KEY, instructionState, type InstrKey } from '../instructions';
import { PROFILE_ROWS, type SquadProfile } from '../tacticInfo';

export const OWN_IDEA = 'eigene';
export const SAME_DEF = 'wie-mit-ball';

export interface WizCtx {
  g: Game;
  year: number;
  /** Taktik vor dem Assistenten (bleibt unverändert, bis „Taktik übernehmen“). */
  orig: Tactics;
  /** Entwurf. */
  d: Tactics;
  ideaId: string;
  profile: SquadProfile;
}

/** Vertrautheit der Mannschaft mit einer Formation (0–100). */
export function famOf(g: Game, id: string): number {
  const co = g.clubs[g.managedClubId]?.cohesion;
  return validCohesion(co) ? Math.round(formationFam(co, id)) : 0;
}

/** Druck vorn und Kompaktheit einer Formation als Stufen 1–5 (grob aus ihrem Aufbau). */
export function shapeLevels(f: Formation): { press: number; compact: number } {
  const t = formationTraits(f);
  const wideMid = f.slots.filter((s) => s.position === 'LM' || s.position === 'RM').length;
  const c = (v: number) => Math.max(1, Math.min(5, Math.round(v)));
  return { press: c(t.front * 1.2 + t.oms * 0.5), compact: c(t.back + t.dms + t.centre * 0.5 + wideMid * 0.5 - 3.5) };
}

/** Gewählte Wahl als Wort. */
export const optLabel = (t: Tactics, year: number, k: InstrKey): string => INSTR_BY_KEY[k].opts[instructionState(t, year)[k].i]?.label ?? '–';

export const Sec = ({ t, sub, children }: { t: string; sub?: ReactNode; children?: ReactNode }) => (
  <div className="twz-sec"><span>{t}</span>{sub != null && <span className="n">{sub}</span>}{children && <span className="sp" />}{children}</div>
);

/** Plus/Minus-Zeilen des Co-Trainers. */
export function PlusMinus({ pro, con }: { pro: string[]; con: string[] }) {
  return (
    <div className="twz-pm">
      {pro.map((x) => <div key={`p${x}`} className="p"><span className="s"><Icon name="plus" size={14} /></span><span>{x}</span></div>)}
      {con.map((x) => <div key={`m${x}`} className="m"><span className="s"><Icon name="minus" size={14} /></span><span>{x}</span></div>)}
    </div>
  );
}

/** Kennzahl mit Kästchen. */
export const Boxes = ({ label, n }: { label: string; n: number }) => (
  <span className="twz-bx"><span>{label}</span><LevelBoxes level={n} of={5} tone="plain" size="s" /></span>
);

/** Linke Spalte: Schritte mit der jeweiligen Wahl, darunter die Werte der Elf. */
export function WizSide({ steps, step, picks, onStep, profile, before }: {
  steps: string[]; step: number; picks: string[]; onStep: (i: number) => void; profile: SquadProfile; before: string;
}) {
  return (
    <aside className="twz-side sb-keep">
      <div className="twz-steps">
        {steps.map((s, i) => (
          <button key={s} type="button" className={`twz-step${i < step ? ' done' : ''}${i === step ? ' cur' : ''}`} data-step={i} onClick={() => onStep(i)}>
            <span className="no">{i < step ? <Icon name="check" size={18} /> : i + 1}</span>
            <span className="t">{s}</span>
            <span className="v">{i <= step || picks[i] ? picks[i] || '–' : '–'}</span>
          </button>
        ))}
      </div>
      <div className="twz-squad">
        <Sec t="Dein Kader" sub="Stammelf Ø" />
        {profile.n ? PROFILE_ROWS.map(([k, label]) => (
          <div key={k} className="twz-sq">
            <span>{label}</span><b>{profile[k]}</b>
            <span className="twz-bar"><i style={{ width: `${profile[k]}%` }} /></span>
          </div>
        )) : <p className="twz-note">Noch keine Elf aufgestellt.</p>}
        <div className="twz-kv"><span>Bisher gespielt</span><b>{before}</b></div>
      </div>
    </aside>
  );
}
