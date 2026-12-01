// Kopf links im Spielerprofil (Vorbild EA Fussball Manager): Rückennummer + Name groß, Verein,
// Wappen links oben, freigestellter Kopf schräg rechts unten davor (ohne Kasten), daneben Steckbrief – Stärke, Potenzial (Scout-Spanne), Nation,
// Tabelle der sechs besten Positionen (Eignung), Fuß, Spielertyp, Charakter (Einschätzung).
import { BOOST_DE, BOOST_PCT } from '../../engine/teamBoost';
import { LeaderShield } from './LeaderMark';
import ProfileMarks from './ProfileMarks';
import { NatFlag, NatLink } from '../competition/CountryFlag';
import type { Player, Club, Position } from '../../types';
import PlayerAvatar from '../PlayerAvatar';
import ClubCrest from '../ClubCrest';
import { ClubLink, useClubProfile } from '../club/ClubLink';
import { ScoutStarBar } from '../../views/shared';
import { personaOf, personaTitle } from '../../engine/persona';
import { ovSpan, personaKnown, suitSpan } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { POSITION_NAMES_DE } from '../../engine/positions';
import { RestTip } from '../../ui/RestTip';
import { PROFILE_TIP } from '../../data/profileTips';
import { famSpan } from '../../game/knowledge';
import { famView } from './famView';
import { playerTypeLabel } from './shared';
import { nationName } from './profileData';
import { worldClubInfo } from '../../game/worldPool';

/** Fuß: starker Fuß zuerst, z. B. „Rechts · links schwach“ (Fußstärken gibt es nicht als Zahl). */
export function footText(p: Player): { strong: string; weak: string } {
  if (p.preferredFoot === 'both') return { strong: 'Beidfüßig', weak: '' };
  return p.preferredFoot === 'left'
    ? { strong: 'Links', weak: 'rechts schwach' }
    : { strong: 'Rechts', weak: 'links schwach' };
}

export default function ProfileHead({ p, club, tag, best, sel, onSelect }: {
  p: Player; club?: Club; tag?: string;
  best: { pos: Position; value: number }[];
  sel: Position; onSelect: (pos: Position) => void;
}) {
  const g = useClubProfile()?.game;
  const mine = !!g && p.clubId === g.managedClubId;
  // Wie der Reiter „Charakter“: ist der Spieler dort mindestens grob bekannt, kennt man auch seinen Typ.
  const known = mine || personaKnown(g, p);
  const character = g ? (known ? personaTitle(personaOf(p)) : 'noch unbekannt') : '—';
  const foot = footText(p);
  return (
    <div className="pp2-id">
      <div className="pp2-title">
        <h2 className="pp2-name"><span className="pp2-nametext">{p.shirtNumber ? <span className="pp2-no">{p.shirtNumber}.</span> : null}{p.fullName}</span><ProfileMarks p={p} club={club} g={g} /></h2>
        <div className="pp2-club">
          {club ? <ClubLink id={club.id}>{club.name}</ClubLink>
            : p.clubId && g && worldClubInfo(g, p.clubId) ? <ClubLink id={p.clubId}>{worldClubInfo(g, p.clubId)!.name}</ClubLink> : 'Vereinslos'}
          {tag && <span className="pp-tag">{tag}</span>}
        </div>
      </div>
      <div className="pp2-idbody">
        <div className="pp2-portrait">
          {club && <div className="pp2-crest"><ClubCrest club={club} size={124} /></div>}
          <div className="pp2-face"><PlayerAvatar key={p.id} player={p} club={club} size={160} priority /></div>
        </div>
        <div className="pp2-facts">
          <div className="pp2-keyrow">
            <RestTip className="pp2-kv" tip={PROFILE_TIP.staerke}><span>Stärke</span><b className="pp2-big"><EstValue s={ovSpan(p)} color={false} /></b></RestTip>
            <RestTip className="pp2-kv" tip={PROFILE_TIP.potenzial}><span>Potenzial</span><b><ScoutStarBar p={p} g={g} size={22} /></b></RestTip>
            <div className="pp2-kv"><span>Alter</span><b>{p.age} Jahre</b></div>
            <div className="pp2-kv"><span>Nation</span><b><NatLink nat={p.nationality} name={nationName(p.nationality)} /></b></div>
          </div>
          {/* Position und Eignung im Hintergrund der Vertrautheitsstufe (Wunsch Pascal: natürlich = dunkelgrün), kein Hover-Wechsel.
              Raster: Spalten so breit, dass fünf nebeneinander passen, links beginnend; mehr als fünf rücken zusammen. */}
          <div className="pp2-postable" style={{ ['--pp2-n' as string]: Math.max(5, best.length) }}>
            <span className="pp2-posth">Position</span>
            {best.map((b) => (
              <button key={b.pos} type="button" className={`pp2-poscell psk-${famView(famSpan(p, b.pos)).tier}${b.pos === sel ? ' on' : ''}`} onClick={() => onSelect(b.pos)}
                aria-label={POSITION_NAMES_DE[b.pos]}>{b.pos}</button>
            ))}
            <span className="pp2-posth" style={{ gridRow: 2 }}>Eignung</span>
            {best.map((b) => <span key={b.pos} style={{ gridRow: 2 }} className={`pp2-posval psk-${famView(famSpan(p, b.pos)).tier}${b.pos === sel ? ' on' : ''}`} onClick={() => onSelect(b.pos)}><EstValue s={suitSpan(p, b.pos)} color={false} /></span>)}
          </div>
          <div className="pp2-fl"><span>Fuß</span><b>{foot.strong}{foot.weak && <em> · {foot.weak}</em>}</b></div>
          <div className="pp2-fl"><span>Spielertyp</span><b>{playerTypeLabel(p, g ? Number(g.calendar.currentDate.slice(0, 4)) : undefined, known)}</b></div>
          <RestTip className="pp2-fl" tip={PROFILE_TIP.charakter}><span>Charakter</span><b className={known ? '' : 'dim'}>{character}</b></RestTip>
          {p.teamBoost && (
            <RestTip className="pp2-fl" tip={PROFILE_TIP.teambonus}><span>Teambonus</span>
              <b><span className="tb-medal"><LeaderShield tier={p.teamBoost} /></span>Führungsspieler {BOOST_DE[p.teamBoost]} · +{String(BOOST_PCT[p.teamBoost] * 100).replace('.', ',')} %</b></RestTip>
          )}
        </div>
      </div>
    </div>
  );
}
