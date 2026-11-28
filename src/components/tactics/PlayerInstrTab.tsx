// =============================================================================
// Taktik: Rolle und Einzelanweisungen eines Spielers (Reiter „Anweisungen“ der
// Taktik-Seite; die Zeilen auch im Wechsel-Bildschirm des Spiels).
// Rollen als rechteckige Boxen nur mit Namen und einem „i“, das die Rolle erklärt
// (`RoleDef.text`) – ausdrücklich ohne Einschätzung, wie gut sie passt (Wunsch Pascal).
// Einzelanweisungen aus tactics/playerInstructions.ts: nur die für die Position
// zulässigen Zeilen, Vorgabe der Rolle dezent markiert, „Zurücksetzen“ über `piReset`.
// =============================================================================
import type { Position, Tactics } from '../../types';
import { roleFor, rolesFor } from '../../engine/tacticRoles';
import { InfoTip } from '../../ui/InfoTip';
import { OptRow } from './OptRow';
import { PI_SECTION_LABEL, piReset, piSet, playerInstrState, type PiRow, type PiSection } from './playerInstructions';

export function RoleBoxes({ t, slotId, pos, year, set }: { t: Tactics; slotId: string; pos: Position; year: number; set: (p: Partial<Tactics>) => void }) {
  const roles = rolesFor(pos, year);
  const cur = roleFor(t.roles?.[slotId], pos, year);
  const pick = (id: string, base?: boolean) => {
    const next = { ...(t.roles ?? {}) };
    if (base) delete next[slotId]; else next[slotId] = id;
    set({ roles: next });
  };
  return (
    <div className="tax-roles" role="group" aria-label="Rolle" data-n={roles.length}>
      {roles.map((r) => (
        <div key={r.id} className={`tax-opt tax-role${cur.id === r.id ? ' on' : ''}`} data-role={r.id}>
          <button type="button" className="tax-role-b" aria-pressed={cur.id === r.id} onClick={() => { if (cur.id !== r.id) pick(r.id, r.base); }}>{r.label}</button>
          <InfoTip title={r.label} text={r.text} wiki="tactic-roles" />
        </div>
      ))}
    </div>
  );
}

/** Zeilen eines Abschnitts („Mit Ball“ / „Gegen den Ball“). */
export function PlayerInstrRows({ rows, section, onPick }: { rows: PiRow[]; section: PiSection; onPick: (row: PiRow, i: number) => void }) {
  return (
    <>
      {rows.filter((r) => r.def.section === section).map((r) => (
        <OptRow key={r.def.key} id={`pi-${r.def.key}`} label={r.def.label} about={r.about} value={r.i} onPick={(i) => onPick(r, i)}
          opts={r.opts.map((o, i) => ({ label: o.label, text: o.text, lock: r.locks[i], preset: r.roleDefault !== 0 && o.v === r.roleDefault }))} />
      ))}
    </>
  );
}

export function PlayerInstrTab({ t, slotId, pos, year, set }: { t: Tactics; slotId: string; pos: Position; year: number; set: (p: Partial<Tactics>) => void }) {
  const rows = playerInstrState(t, slotId, pos, year);
  const own = !!t.playerInstr?.[slotId] && Object.keys(t.playerInstr[slotId]).length > 0;
  const pick = (r: PiRow, i: number) => set(piSet(t, slotId, pos, year, r.def.key, i));
  const sections = (['ball', 'gegen'] as PiSection[]).filter((s) => rows.some((r) => r.def.section === s));
  return (
    <div className="tax-pi" data-rows={rows.length}>
      <div className="tax-sec">
        <span>Rolle</span>
      </div>
      <RoleBoxes t={t} slotId={slotId} pos={pos} year={year} set={set} />
      {sections.map((s, k) => (
        <div key={s} className="tax-pi-sec" data-sec={s}>
          <div className="tax-sec">
            <span>{PI_SECTION_LABEL[s]}</span>
            {k === 0 && <button type="button" className="b3 b3-s tax-reset" disabled={!own} title="Alle Einzelanweisungen auf die Vorgabe der Rolle zurücksetzen" onClick={() => set(piReset(t, slotId))}>Zurücksetzen</button>}
          </div>
          <PlayerInstrRows rows={rows} section={s} onPick={pick} />
        </div>
      ))}
    </div>
  );
}
