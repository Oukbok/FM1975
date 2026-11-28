// =============================================================================
// Wechsel-Bildschirm, „Taktik öffnen“: die Taktik nur für dieses Spiel – mit denselben
// Bausteinen wie die Taktik-Seite (components/tactics/): Wahl-Boxen der Mannschaft,
// Gegenspieler im Fokus (Gegner auf dem Platz), Rolle und Einzelanweisungen je Spieler.
// Alles landet im Entwurf (`Draft.tactics`) und gilt erst mit „Bestätigen“ (applyDraft:
// `TeamState.tactics` = Vereinstaktik + Entwurf; die gespeicherte Taktik bleibt unverändert).
// =============================================================================
import { useState } from 'react';
import type { MatchSim } from '../../../engine/match/sim';
import { fieldPlayers, tacticsOf } from '../../../engine/match/state';
import { MENTALITY_LABEL, type Mentality, type Side } from '../../../engine/match/types';
import type { Tactics } from '../../../types';
import Select from '../../../ui/Select';
import { FocusPicker, type FocusCand } from '../../../components/tactics/FocusPicker';
import { INSTR_BY_KEY, instructionState, type InstrKey } from '../../../components/tactics/instructions';
import { OptRow } from '../../../components/tactics/OptRow';
import { PlayerInstrRows, RoleBoxes } from '../../../components/tactics/PlayerInstrTab';
import { PI_SECTION_LABEL, piReset, piSet, playerInstrState, type PiSection } from '../../../components/tactics/playerInstructions';
import type { Draft, TacticPatch } from './draft';

type Pane = 'team' | 'player';
const MENTS: Mentality[] = [-2, -1, 0, 1, 2];
const TEAM_KEYS: InstrKey[] = ['effort', 'buildup', 'tempo', 'width', 'pressing', 'line'];

export function TacticPane({ sim, side, d, onMentality, onTactic }: {
  sim: MatchSim; side: Side; d: Draft; onMentality: (m: Mentality) => void; onTactic: (p: TacticPatch) => void;
}) {
  const T = sim.team(side), O = sim.team(side === 'home' ? 'away' : 'home');
  const cur = { ...(tacticsOf(T) as Tactics), ...d.tactics } as Tactics;
  const year = sim.era.year;
  const st = instructionState(cur, year);
  const [pane, setPane] = useState<Pane>('team');
  // Spieler im Entwurf (Slot-Reihenfolge); Auswahl gemerkt über den Slot
  const field = d.slots.map((s) => ({ s, m: T.players.find((x) => x.id === d.map[s.id]) })).filter((x) => !!x.m);
  const [slot, setSlot] = useState<string>(() => field.find((x) => x.s.position !== 'TW')?.s.id ?? field[0]?.s.id ?? '');
  const sel = field.find((x) => x.s.id === slot) ?? field[0];
  const set = (p: Partial<Tactics>) => onTactic(p as TacticPatch);
  const cands: FocusCand[] = fieldPlayers(O).map((m) => ({ p: m.p, pos: m.pos }));
  const rows = sel ? playerInstrState(cur, sel.s.id, sel.s.position, year) : [];
  const own = !!sel && !!cur.playerInstr?.[sel.s.id] && Object.keys(cur.playerInstr[sel.s.id]).length > 0;
  return (
    <div className="tm-tac tax-match">
      <div className="tax-tabs" role="tablist" aria-label="Taktik im Spiel">
        <button type="button" role="tab" aria-selected={pane === 'team'} className={`tax-tab${pane === 'team' ? ' on' : ''}`} onClick={() => setPane('team')}>Mannschaft</button>
        <button type="button" role="tab" aria-selected={pane === 'player'} className={`tax-tab${pane === 'player' ? ' on' : ''}`} onClick={() => setPane('player')}>Einzelne Spieler</button>
      </div>
      {pane === 'team' ? (
        <div className="tax-match-body">
          <OptRow id="mentality" label="Ausrichtung" value={MENTS.indexOf(d.mentality)} onPick={(i) => onMentality(MENTS[i])}
            opts={MENTS.map((m) => ({ label: MENTALITY_LABEL[m] }))} />
          {TEAM_KEYS.map((k) => {
            const def = INSTR_BY_KEY[k];
            return <OptRow key={k} id={k} label={def.label} about={def.about} value={st[k].i} onPick={(i) => set(def.set(i))}
              opts={def.opts.map((o, i) => ({ label: o.label, text: o.text, lock: st[k].locks[i] }))} />;
          })}
          <FocusPicker focus={cur.oppFocus} cands={cands} onChange={(f) => set({ oppFocus: f })} />
        </div>
      ) : sel ? (
        <div className="tax-match-body">
          <Select className="tax-focus-sel" value={sel.s.id} onChange={setSlot} aria-label="Spieler" popWidth={360}
            options={field.map((x) => ({ value: x.s.id, label: `${x.s.position} · ${x.m!.p.lastName}`, text: x.m!.p.lastName }))} />
          <RoleBoxes t={cur} slotId={sel.s.id} pos={sel.s.position} year={year} set={set} />
          {(['ball', 'gegen'] as PiSection[]).filter((s) => rows.some((r) => r.def.section === s)).map((s, k) => (
            <div key={s} className="tax-pi-sec">
              <div className="tax-sec">
                <span>{PI_SECTION_LABEL[s]}</span>
                {k === 0 && <button type="button" className="b3 b3-s tax-reset" disabled={!own} onClick={() => set(piReset(cur, sel.s.id))}>Zurücksetzen</button>}
              </div>
              <PlayerInstrRows rows={rows} section={s} onPick={(r, i) => set(piSet(cur, sel.s.id, sel.s.position, year, r.def.key, i))} />
            </div>
          ))}
        </div>
      ) : <p className="tm-dim">Kein Spieler auf dem Platz.</p>}
      <p className="tm-dim">Gilt nur in diesem Spiel. Zurufe gibst du im Spiel rechts unter „Taktik“.</p>
    </div>
  );
}
