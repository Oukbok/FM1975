// =============================================================================
// Taktik-Seite, linke Spalte oben: großer Umschalter „Mit Ball“ / „Gegen den Ball“
// und darunter die Anweisungen der Mannschaft für die gewählte Phase – je Anweisung
// eine Zeile rechteckiger Wahl-Boxen (tactics/OptRow.tsx). Alles aus dem Modell
// tactics/instructions.ts (Texte, Sperren der Epoche). Gegen den Ball folgt der
// Gegenspieler im Fokus (tactics/FocusPicker.tsx).
// =============================================================================
import type { ReactNode } from 'react';
import type { Tactics } from '../../types';
import { tacticLimits } from '../../engine/tacticEra';
import { INSTR_BY_KEY, instructionState, type InstrKey } from './instructions';
import { OptRow } from './OptRow';
import { roomLocks, roomNote, type TacticBase } from './tacticBase';
import type { Phase } from './TacticPitch';

/** Zeilen je Phase; zwei Schlüssel = zwei kurze Anweisungen nebeneinander. */
const ROWS: Record<Phase, InstrKey[][]> = {
  ball: [['style'], ['effort'], ['buildup'], ['tempo'], ['width'], ['cross']],
  gegen: [['dstyle'], ['pressing'], ['line'], ['hard'], ['marking', 'trap'], ['cpress']],
};
export const PHASE_LABEL: Record<Phase, string> = { ball: 'Mit Ball', gegen: 'Gegen den Ball' };

export function PhaseSwitch({ phase, onPhase }: { phase: Phase; onPhase: (p: Phase) => void }) {
  return (
    <div className="tax-phase" role="group" aria-label="Phase">
      {(['ball', 'gegen'] as Phase[]).map((p) => (
        <button key={p} type="button" className={`tax-phase-b ${p}${phase === p ? ' on' : ''}`} data-phase={p} aria-pressed={phase === p} onClick={() => onPhase(p)}>
          {PHASE_LABEL[p]}
        </button>
      ))}
    </div>
  );
}

export function TeamRows({ t, year, phase, set, base = null, notes }: {
  t: Tactics; year: number; phase: Phase; set: (p: Partial<Tactics>) => void;
  /** Grundidee: im Alltag nur eine Stufe Spielraum (tactics/tacticBase.ts); null = alles frei. */
  base?: TacticBase | null;
  /** Eigene Hinweise je Anweisung (Assistent: „aus der Spielidee“ / „geändert“). */
  notes?: Partial<Record<InstrKey, string>>;
}) {
  const st = instructionState(t, year);
  const lim = tacticLimits(t, year);
  const room = roomLocks(base, t, year);
  const row = (k: InstrKey) => {
    const d = INSTR_BY_KEY[k];
    const note = notes?.[k] ?? (base ? roomNote(k) : undefined);
    return <OptRow key={k} id={k} label={d.label} about={d.about} value={st[k].i} onPick={(i) => set(d.set(i))}
      note={note ? <span className="tax-room">{note}</span> : undefined}
      opts={d.opts.map((o, i) => ({ label: o.label, text: o.text, lock: st[k].locks[i] ?? room[k]?.[i] ?? null }))} />;
  };
  return (
    <>
      {ROWS[phase].map((keys) => {
        // Gegenpressing erscheint erst, wenn die Epoche es kennt (Wunsch Pascal)
        const ks = keys.filter((k) => k !== 'cpress' || lim.counterPress);
        if (!ks.length) return null;
        return ks.length === 1 ? row(ks[0]) : <div key={ks.join('+')} className="tax-row-pair">{ks.map(row)}</div>;
      })}
    </>
  );
}

export function TeamPanel({ t, year, phase, onPhase, set, focus, base = null }: {
  t: Tactics; year: number; phase: Phase; onPhase: (p: Phase) => void; set: (p: Partial<Tactics>) => void;
  base?: TacticBase | null;
  /** Gegenspieler im Fokus (nur gegen den Ball). */
  focus: ReactNode;
}) {
  return (
    <section className="card tax-box tax-team" data-phase={phase}>
      <PhaseSwitch phase={phase} onPhase={onPhase} />
      <TeamRows t={t} year={year} phase={phase} set={set} base={base} />
      {phase === 'gegen' && focus}
    </section>
  );
}
