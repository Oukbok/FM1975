// Zeile „Arbeitserlaubnis“ am Verhandlungstisch (engine/workPermit.ts): nur, wenn der Spieler für den
// Wechsel zu dir eine neue Erlaubnis braucht (nicht bei Spielern, die schon im Land spielen).
// Kurzgrund in der Zeile, Aufschlüsselung im Tooltip.
import type { Game } from '../../game/state';
import type { Player } from '../../types';
import { needsWorkPermit, workPermitOf } from '../../engine/registration';

export function PermitRow({ g, p }: { g: Game; p: Player }) {
  if (p.clubId === g.managedClubId) return null;
  const year = parseInt(g.season.slice(0, 4), 10);
  if (!needsWorkPermit(p, year)) return null;
  const wp = workPermitOf(p, year);
  if (wp.route === 'held') return null;
  return (
    <div className={`vt-kv vt-permit ${wp.ok ? 'ok' : 'bad'}`} title={[wp.short, ...wp.lines].join('\n')}>
      <span>Arbeitserlaubnis</span><b>{wp.ok ? 'ja' : 'nein'}{wp.brief ? ` · ${wp.brief}` : ''}</b>
    </div>
  );
}
