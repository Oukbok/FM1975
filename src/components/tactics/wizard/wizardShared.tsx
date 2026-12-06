// =============================================================================
// Taktikerstellung: gemeinsame Bausteine der Schritte (Entwurf, Liste „Daraus wird“).
// =============================================================================
import type { ReactNode } from 'react';
import type { Tactics } from '../../../types';
import type { Game } from '../../../game/state';
import { tacticLimits } from '../../../engine/tacticEra';
import { INSTRUCTIONS, INSTR_BY_KEY, instructionState, type InstrKey, type Section } from '../instructions';

export const OWN_IDEA = 'eigene';

export interface WizCtx {
  g: Game;
  year: number;
  /** Taktik vor dem Assistenten (bleibt unverändert, bis „Taktik übernehmen“). */
  orig: Tactics;
  /** Entwurf. */
  d: Tactics;
  upd: (p: Partial<Tactics>) => void;
  ideaId: string;
  /** Anweisungen, wie die Spielidee sie vorgibt (für „geändert“). */
  ideaT: Tactics;
}

/** Anweisungen einer Phase, die die Epoche kennt. */
export function keysOf(t: Tactics, year: number, section?: Section): InstrKey[] {
  const lim = tacticLimits(t, year);
  return INSTRUCTIONS.filter((d) => (!section || d.section === section) && (d.key !== 'cpress' || lim.counterPress)).map((d) => d.key);
}

/** Gewählte Wahl als Wort. */
export const optLabel = (t: Tactics, year: number, k: InstrKey): string => INSTR_BY_KEY[k].opts[instructionState(t, year)[k].i]?.label ?? '–';

/** Liste Beschriftung → Wert; `base` markiert Abweichungen als „neu“. */
export function InstrList({ t, year, keys, base }: { t: Tactics; year: number; keys: InstrKey[]; base?: Tactics }) {
  return (
    <div className="twz-list">
      {keys.map((k) => {
        const v = optLabel(t, year, k);
        const chg = base && optLabel(base, year, k) !== v;
        return [<span key={`${k}l`}>{INSTR_BY_KEY[k].label}</span>, <b key={`${k}v`} className={chg ? 'chg' : ''}>{v}</b>];
      })}
    </div>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <aside className={`twz-panel sb-keep ${className}`}>{children}</aside>;
}
export const Sec = ({ t, sub }: { t: string; sub?: ReactNode }) => <div className="twz-sec">{t}{sub != null && <span>{sub}</span>}</div>;
