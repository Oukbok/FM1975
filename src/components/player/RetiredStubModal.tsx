// =============================================================================
// Ehemaliger Spieler, von dem nur noch Eckdaten bekannt sind (Wunsch Pascal 12/2026):
// Spieler, die vor dem Einfrieren der Profile (game/formerPlayers.ts) ihre Karriere beendet
// haben bzw. den Spielstand verlassen haben. Name, Nation, Position, Jahrgang, letzter
// Verein, Stationen und Karrierebilanz aus dem Archiv – ohne Werte. Feste Fenstergröße,
// CSS 28-retired.css (.rsm-*).
// =============================================================================
import { useEffect } from 'react';
import type { Game } from '../../game/state';
import type { RetiredStub } from '../../game/formerProfile';
import { NatLink } from '../competition/CountryFlag';
import PosBadge from '../PosBadge';
import { ClubLink } from '../club/ClubLink';
import Icon from '../Icon';
import { nationName } from './profileData';
import type { Position } from '../../types';

export default function RetiredStubModal({ g, s, zIndex, onClose }: { g: Game; s: RetiredStub; zIndex?: number; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const ini = s.name.split(' ').map((x) => x[0]).slice(0, 2).join('');
  const club = s.clubId && g.clubs[s.clubId] ? g.clubs[s.clubId].name : s.clubName;
  const end = s.retiredYear ? String(s.retiredYear) : s.seenYear ? `nach ${s.seenYear}` : 'unbekannt';
  const rows: [string, React.ReactNode][] = [];
  if (s.nat) rows.push(['Nation', <NatLink nat={s.nat} name={nationName(s.nat)} />]);
  if (s.born) rows.push(['Jahrgang', String(s.born)]);
  if (!s.abroad) rows.push(['Karriereende', end]);
  if (club) rows.push([s.abroad ? 'Verein' : 'Letzter Verein', s.clubId ? <ClubLink id={s.clubId}>{club}</ClubLink> : club]);
  if (s.apps != null) rows.push(['Karriere', `${s.apps} Spiele · ${s.goals ?? 0} Tore`]);
  if (s.clubs?.length) rows.push(['Stationen', s.clubs.join(' · ')]);
  return (
    <div className="modal-overlay" onClick={onClose} style={zIndex ? { zIndex } : undefined}>
      <div className="modal rsm" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={s.name}>
        <button type="button" className="pp2-round rsm-close" onClick={onClose} title="Schließen"><Icon name="close" size={18} /></button>
        <div className="rsm-head">
          <span className="rsm-face">{ini}</span>
          <div className="rsm-who">
            <h2 className="rsm-name">{s.name}</h2>
            <div className="rsm-meta">
              {s.pos && <PosBadge pos={s.pos as Position} />}
              <span className="pp-tag">{s.abroad ? 'Auslandsspieler' : 'Karriereende'}</span>
            </div>
          </div>
        </div>
        <div className="rsm-body sb-out">
          {rows.map(([k, v]) => <div key={k} className="rsm-row"><span>{k}</span><b>{v}</b></div>)}
          <p className="rsm-note">{s.abroad ? 'Von diesem Spieler aus dem Ausland sind nur die Eckdaten bekannt.' : 'Von diesem Spieler sind nur noch die Eckdaten erhalten.'}</p>
        </div>
      </div>
    </div>
  );
}
