// Kennzahlen-Band im Spielerprofil (Wunsch Pascal 12/2026, Mockup 2): zehn Kacheln über die volle Breite
// zwischen Kopf und Fähigkeiten/Reitern – links Kader und Laufbahn (Kaderstatus statt Alter, Wunsch Pascal 6.12.2026; Größe, Gewicht, Erfahrung, Spiele),
// rechts der Zustand (Status, Fitness, Frische, Moral, Form). Steht unabhängig vom gewählten Reiter.
import type { ReactNode } from 'react';
import type { Player } from '../../types';
import { RestTip, type RestTipContent } from '../../ui/RestTip';
import { PROFILE_TIP } from '../../data/profileTips';
import Icon from '../Icon';
import {
  FitnessIcon, FormIcon, FreshnessIcon, MoraleIcon, fitness100, form100, freshness100, playerMorale100,
  statusLevel, statusWord, type StatusKind,
} from '../status';
import { AVAIL_DE, utcDate } from './shared';
import { attrSpan } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import { isRetired } from '../../game/formerProfile';
import { ROLE_DEF, isRolePromise, satWord } from '../../engine/squadRoles';
import { roleDemandFor } from '../../game/squadRolesGame';
import { useClubProfile } from '../club/ClubLink';
import type { Game } from '../../game/state';

/** Kaderstatus-Kachel: eigener Profi = Rolle + Zufriedenheit, fremder Spieler = Lage in deinem Kader. */
function roleTile(g: Game | undefined, p: Player, retired: boolean): { big: string; sub: string } {
  if (retired || !g) return { big: '–', sub: '' };
  if (p.clubId === g.managedClubId) {
    if (p.isYouth) return { big: 'Jugend', sub: 'kein Profivertrag' };
    if (!p.role) return { big: '–', sub: 'noch offen' };
    return { big: ROLE_DEF[p.role.r].short, sub: `${isRolePromise(p.role.src) ? 'Zusage · ' : ''}${satWord(p.role.sat)}` };
  }
  const d = roleDemandFor(g, p, g.clubs[g.managedClubId]);
  return { big: ROLE_DEF[d.base].short, sub: 'in deinem Kader' };
}

function Tile({ label, tip, big, icon, sub, color }: { label: string; tip?: RestTipContent; big: ReactNode; icon?: ReactNode; sub?: ReactNode; color?: string }) {
  return (
    <RestTip className="pp2-tile" tip={tip}>
      <div className="pp2-tile-lbl">{label}</div>
      <div className="pp2-tile-mid">{icon}<b className="pp2-tile-big" style={color ? { color } : undefined}>{big}</b></div>
      <div className="pp2-tile-sub">{sub}</div>
    </RestTip>
  );
}

function StatusTile({ kind, v }: { kind: Exclude<StatusKind, 'kraft'>; v: number }) {
  const Ico = kind === 'frische' ? FreshnessIcon : kind === 'form' ? FormIcon : kind === 'fitness' ? FitnessIcon : MoraleIcon;
  const label = kind === 'frische' ? 'Frische' : kind === 'form' ? 'Form' : kind === 'fitness' ? 'Fitness' : 'Moral';
  return <Tile label={label} tip={PROFILE_TIP[kind]} icon={<Ico value={v} size={24} />} big={v} sub={statusWord(kind, statusLevel(kind, v))} />;
}

function availability(p: Player): { big: string; sub: string; bad: boolean } {
  if (p.availability === 'injured') return { big: `${p.injury?.daysRemaining ?? '?'}`, sub: `Tage verletzt`, bad: true };
  if (p.availability === 'suspended') return { big: `${p.suspensionMatches || '?'}`, sub: `Spiel${p.suspensionMatches === 1 ? '' : 'e'} gesperrt`, bad: true };
  if (p.availability === 'ill') return { big: `${p.injury?.daysRemaining ?? '–'}`, sub: 'krank', bad: true };
  return { big: '', sub: AVAIL_DE[p.availability], bad: false };
}

export default function ProfileBand({ p }: { p: Player }) {
  const expS = attrSpan(p, 'experience'); // fremde Spieler: Spanne (game/knowledge.ts)
  const exp = expS.mid;
  const av = availability(p);
  const retired = isRetired(p);
  const g = useClubProfile()?.game;
  const role = roleTile(g, p, retired);
  return (
    <div className="pp2-band">
      <div className="pp2-tiles">
        <Tile label="Kaderstatus" tip={PROFILE_TIP.kaderstatus} big={role.big} sub={role.sub} />
        <Tile label="Größe" big={p.height} sub="cm" />
        <Tile label="Gewicht" big={p.weight} sub="kg" />
        <Tile label="Erfahrung" tip={PROFILE_TIP.erfahrung} big={<EstValue s={expS} color={false} />} sub={<span className="pp2-mini"><span style={{ width: `${exp}%` }} /></span>} />
        <Tile label="Spiele" tip={PROFILE_TIP.spiele} big={p.careerStats?.appearances ?? 0} sub={`${p.careerStats?.goals ?? 0} Tore`} />
      </div>
      <div className="pp2-tiles">
        {retired ? <Tile label="Status" big={p.leftAbroad ? 'Ausland' : 'Karriereende'} sub={utcDate(p.retiredOn)} />
          : <Tile label="Status" icon={<span className={`pp2-avail${av.bad ? ' bad' : ''}`}><Icon name="medCross" size={24} /></span>}
            big={av.big} sub={av.sub} color={av.bad ? 'var(--neg)' : undefined} />}
        <StatusTile kind="fitness" v={fitness100(p)} />
        <StatusTile kind="frische" v={freshness100(p)} />
        <StatusTile kind="moral" v={playerMorale100(p)} />
        <StatusTile kind="form" v={form100(p)} />
      </div>
    </div>
  );
}
