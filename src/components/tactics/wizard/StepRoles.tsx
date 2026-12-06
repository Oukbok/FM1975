// =============================================================================
// Taktikerstellung, Schritt 5 „Rollen“: je Platz der Formation Spieler, Rolle (Auswahl),
// Eignung des Spielers für die Rolle und was die Rolle tut. Ein Knopf übernimmt die
// Vorschläge des Co-Trainers (`autoRole`, wie die KI-Vereine wählen).
// =============================================================================
import { useMemo } from 'react';
import type { Position } from '../../../types';
import { positionSuitability } from '../../../engine/positions';
import { autoRole, roleFor, roleRef, roleStars, rolesFor } from '../../../engine/tacticRoles';
import Select from '../../../ui/Select';
import FaceThumb from '../../FaceThumb';
import { PosTag } from '../../PosBadge';
import { effectiveFormation } from '../../lineup/lineupOps';
import type { WizCtx } from './wizardShared';

const FIT = ['', 'passt kaum', 'passt wenig', 'passt', 'passt gut', 'passt sehr gut'];

export function StepRoles({ c }: { c: WizCtx }) {
  const { g, year, d } = c;
  const formation = useMemo(() => effectiveFormation(d), [d.formation, d.slotLayout]); // eslint-disable-line react-hooks/exhaustive-deps
  const map = d.lineupMap ?? {};
  const three = formation.slots.filter((s) => s.position === 'IV' || s.position === 'LIB').length >= 3;
  const setRole = (slot: string, pos: Position, id: string) => {
    const next = { ...(d.roles ?? {}) };
    if (rolesFor(pos, year).find((r) => r.id === id)?.base) delete next[slot]; else next[slot] = id;
    c.upd({ roles: next });
  };
  const suggest = () => {
    const next: Record<string, string> = {};
    for (const s of formation.slots) {
      const p = g.players[map[s.id] ?? ''];
      if (!p) continue;
      const r = autoRole(p, s.position, year, roleRef(p, positionSuitability(p, s.position)), three);
      if (!r.base) next[s.id] = r.id;
    }
    c.upd({ roles: next });
  };
  const rows = [...formation.slots].sort((a, b) => b.y - a.y || a.x - b.x);
  return (
    <div className="twz-roles">
      <div className="twz-roles-top">
        <p className="twz-lead">Wer macht was? Jede Rolle verschiebt, an welchen Aktionen der Spieler beteiligt ist. Die Grundrolle ist immer eine sichere Wahl.</p>
        <button type="button" className="b3" data-act="roles-suggest" onClick={suggest}>Vorschläge des Co-Trainers</button>
      </div>
      <div className="twz-tbl-wrap sb-keep">
        <table className="twz-tbl">
          <thead><tr><th>Pos.</th><th>Spieler</th><th>Rolle</th><th>Eignung</th><th>Was die Rolle tut</th></tr></thead>
          <tbody>
            {rows.map((s) => {
              const p = g.players[map[s.id] ?? ''];
              const role = roleFor(d.roles?.[s.id], s.position, year);
              const stars = p ? roleStars(p, role, roleRef(p, positionSuitability(p, s.position))) : 0;
              const opts = rolesFor(s.position, year).filter((r) => !r.threeBack || three || r.id === role.id);
              return (
                <tr key={s.id} data-slot={s.id}>
                  <td><PosTag pos={s.position} /></td>
                  <td className="nm">{p ? <span className="twz-pl"><FaceThumb p={p} size={30} />{p.lastName}</span> : <span className="mt">frei</span>}</td>
                  <td>
                    <Select size="s" width={230} value={role.id} onChange={(v) => setRole(s.id, s.position, v)} title={`Rolle ${s.position}`}>
                      {opts.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                    </Select>
                  </td>
                  <td className="mt">{role.base ? 'Grundrolle' : FIT[stars]}</td>
                  <td className="mt tx">{role.text}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
