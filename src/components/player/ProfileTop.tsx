// Kopf rechts im Spielerprofil: kleines Positionsfeld (Klick wählt die Position), Saisonbilanz
// (alle Pflichtspiele) und Vertragsstatus. Positionstraining nur noch im Reiter Details
// (Knopf „Position trainieren“ und die Zeile Vertrautheit/Eignung hier entfernt – die gewählte
// Position steht im Kopf links auf dem fünften Platz, Wunsch Pascal 12/2026).
import type { Player, Position } from '../../types';
import { isEstimated, suitSpan } from '../../game/knowledge';
import { useClubProfile } from '../club/ClubLink';
import { RestTip } from '../../ui/RestTip';
import { PROFILE_TIP } from '../../data/profileTips';
import PositionPitch from './PositionPitch';
import { utcDate } from './shared';
import { valueSpan, wageSpan } from '../../game/knownMoney';
import { EstMoney } from '../EstMoney';

export default function ProfileTop({ p, sel, best, onSelect }: {
  p: Player; sel: Position; best: Position[]; onSelect: (pos: Position) => void;
}) {
  const g = useClubProfile()?.game;
  const s = p.seasonStats;
  const c = p.contract;
  const ps = p.positionSkill;
  const train = ps?.train;
  // Fremde Spieler: geschätzte Eignung (Mitte der Spanne; Text mit Spanne).
  const suit = (pos: Position) => suitSpan(p, pos).mid;
  const est = isEstimated(p);

  return (
    <div className="pp2-topright">
      <div className="pp2-pitchbox">
        <PositionPitch p={p} sel={sel} train={train} best={best} suit={suit} approx={est} onSelect={onSelect} />
      </div>
      <div className="pp2-topinfo">
        <div className="pp2-block">
          <div className="pp2-bt">Saisonbilanz <span className="pp2-bt-sub">{s.appearances} Spiele · alle Wettbewerbe</span></div>
          <table className="pp2-bilanz">
            <thead><tr><th>Eins.</th><th>Tore</th><th>{p.naturalPosition === 'TW' ? 'Zu null' : 'Vorl.'}</th><th>Ø Note</th><th>Karten G/GR/R</th></tr></thead>
            <tbody><tr>
              <td>{s.appearances}</td><td>{s.goals || '–'}</td>
              <td>{p.naturalPosition === 'TW' ? (s.cleanSheets || '–') : (s.assists || '–')}</td>
              <td>{s.averageRating > 0 ? s.averageRating.toFixed(2) : '–'}</td>
              <td>{s.yellowCards}/{s.yellowRedCards}/{s.redCards}</td>
            </tr></tbody>
          </table>
        </div>
        <div className="pp2-block">
          <div className="pp2-bt">Vertragsstatus</div>
          <RestTip className="pp2-kvl" tip={PROFILE_TIP.marktwert}><span>Marktwert</span><b><EstMoney s={valueSpan(g, p)} kind="price" /></b></RestTip>
          <div className="pp2-kvl"><span>Gehalt</span><b><EstMoney s={wageSpan(g, p)} kind="wage" /></b></div>
          <div className="pp2-kvl"><span>Vertragsende</span><b>{utcDate(c.expiryDate)}</b></div>
        </div>
      </div>
    </div>
  );
}
