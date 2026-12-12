// Hot Seat (game/hotseat.ts): Übergabe-Bildschirm zwischen zwei Menschen. Deckt das Spiel ganz ab,
// damit der nächste Mensch nicht sieht, was der vorige gerade offen hatte.
import ClubCrest from '../components/ClubCrest';
import Icon from '../components/Icon';
import type { HumanDueReason } from '../game/hotseat';
import type { Game } from '../game/state';
import { personOf } from '../game/person';

const REASON: Record<HumanDueReason | 'pass', string> = {
  match: 'Dein Spiel steht an. Die Zeit hält für alle an, bis du es gespielt hast.',
  decision: 'Eine Entscheidung wartet auf dich. Die Zeit hält für alle an, bis du sie getroffen hast.',
  pass: 'Du bist jetzt am Zug.',
};

export function HotSeatHandoff({ g, reason, onGo }: { g: Game; reason: HumanDueReason | 'pass'; onGo: () => void }) {
  const club = g.clubs[g.managedClubId];
  return (
    <div className="hs-handoff" role="dialog" aria-modal="true" aria-label="Übergabe">
      <div className="hs-card">
        <div className="hs-kicker">Am Zug</div>
        {club && <ClubCrest club={club} size={140} />}
        <div className="hs-name" translate="no">{personOf(g).manager?.name}</div>
        <div className="hs-club" translate="no">{club?.name}</div>
        <p className="hs-reason">{REASON[reason]}</p>
        <button type="button" className="hs-go" autoFocus onClick={onGo}>
          Zug übernehmen <Icon name="navNext" size={22} />
        </button>
      </div>
    </div>
  );
}
