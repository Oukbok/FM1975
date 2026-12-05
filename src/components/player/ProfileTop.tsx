// Kopf rechts im Spielerprofil: kleines Positionsfeld (Klick wählt die Position), Saisonbilanz
// (alle Pflichtspiele) und Vertragsstatus. Positionstraining nur noch im Reiter Details
// (Knopf „Position trainieren“ und die Zeile Vertrautheit/Eignung hier entfernt – die gewählte
// Position steht im Kopf links auf dem fünften Platz, Wunsch Pascal 12/2026).
import type { Player, Position } from '../../types';
import { isCampGuess, isEstimated, suitSpan } from '../../game/knowledge';
import { useClubProfile } from '../club/ClubLink';
import { RestTip } from '../../ui/RestTip';
import { PROFILE_TIP } from '../../data/profileTips';
import PositionPitch from './PositionPitch';
import { utcDate } from './shared';
import { valueSpan, wageSpan } from '../../game/knownMoney';
import { EstMoney } from '../EstMoney';
import { isRetired } from '../../game/formerProfile';
import AgentLine from './AgentLine';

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
          <div className="pp2-bt">{isRetired(p) ? 'Letzte Saison' : 'Saisonbilanz'} <span className="pp2-bt-sub">{s.appearances} Spiele · alle Wettbewerbe</span></div>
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
        {isCampGuess(p) ? (
          // Talent im eigenen Jugendcamp (views/youth/camps/CampTalentTable.tsx): noch kein Vertrag
          <div className="pp2-block">
            <div className="pp2-bt">Im Jugendcamp</div>
            <div className="pp2-kvl"><span>Vertrag</span><b>erst nach der Übernahme</b></div>
            <div className="pp2-kvl"><span>Ablöse</span><b>keine</b></div>
            <div className="pp2-kvl"><span>Werte</span><b>Einschätzung der Trainer vor Ort</b></div>
          </div>
        ) : isRetired(p) ? (
          // Nach dem Karriereende: kein Vertrag mehr, sondern Abschied und Karrierebilanz (Wunsch Pascal 12/2026)
          <div className="pp2-block">
            <div className="pp2-bt">{p.leftAbroad ? 'Abgang ins Ausland' : 'Karriereende'}</div>
            <div className="pp2-kvl"><span>{p.leftAbroad ? 'Letzter Tag im Land' : 'Letzter Tag als Spieler'}</span><b>{utcDate(p.retiredOn)}</b></div>
            <div className="pp2-kvl"><span>Karriere</span><b>{p.careerStats?.appearances ?? 0} Spiele · {p.careerStats?.goals ?? 0} Tore</b></div>
            <div className="pp2-kvl"><span>Alter beim Abgang</span><b>{p.age} Jahre</b></div>
          </div>
        ) : (
        <div className="pp2-block">
          <div className="pp2-bt">Vertragsstatus</div>
          <RestTip className="pp2-kvl" tip={PROFILE_TIP.marktwert}><span>Marktwert</span><b><EstMoney s={valueSpan(g, p)} kind="price" /></b></RestTip>
          <div className="pp2-kvl"><span>Gehalt</span><b><EstMoney s={wageSpan(g, p)} kind="wage" /></b></div>
          <div className="pp2-kvl"><span>Vertragsende</span><b>{utcDate(c.expiryDate)}</b></div>
          {g && <AgentLine g={g} p={p} />}
        </div>
        )}
      </div>
    </div>
  );
}
