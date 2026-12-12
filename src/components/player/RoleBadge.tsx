// =============================================================================
// Rolle + Zufriedenheit als kleines Zeichen für Tabellen (Kader › Kader):
// Kurzname der Rolle und ein Kästchen in der Farbe der Zufriedenheit.
// Tooltip: Rolle, Zusage, Spielzeit gegen Erwartung, Zufriedenheit.
// =============================================================================
import { isRolePromise, ROLE_DEF, roleNeed, roleShare, satTone, satWord, shareRange } from '../../engine/squadRoles';
import type { Player } from '../../types';

export function RoleBadge({ p }: { p: Player }) {
  const r = p.role;
  if (!r) return <span className="muted">—</span>;
  const def = ROLE_DEF[r.r];
  const s = roleShare(r.c);
  const tone = satTone(r.sat);
  const tip = `${def.label}${isRolePromise(r.src) ? ' (Zusage)' : r.src === 'set' ? ' (festgelegt)' : ''} · erwartet etwa ${shareRange(roleNeed(r.r, Number(r.season.slice(0, 4)), p.naturalPosition === 'TW'))} der Minuten${s.avail ? `, bisher etwa ${shareRange(s.minShare)}` : ''} · ${satWord(r.sat)}${r.out ? ' · will wechseln' : ''}`;
  return (
    <span className={`rl-badge ${tone}`} title={tip} aria-label={tip} data-tx="role">
      <i aria-hidden="true" />{def.short}{isRolePromise(r.src) && <b aria-hidden="true">Z</b>}
    </span>
  );
}
