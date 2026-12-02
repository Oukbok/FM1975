// =============================================================================
// Spielerpool/Scouting: gemeinsame Anzeige-Bausteine (Schätzspannen, Verein, Gesicht)
// =============================================================================
import { leagueName } from '../../../data/leagueNames';
import { COUNTRY_BY_KEY } from '../../../data/world/countries';
import ClubCrest from '../../../components/ClubCrest';
import FaceThumb from '../../../components/FaceThumb';
import { ClubLink } from '../../../components/club/ClubLink';
import type { Estimate, PoolRow } from '../../../game/playerPool';
import type { Game } from '../../../game/state';
import { countryName, type WorldClubInfo } from '../../../game/worldPool';
import type { Club } from '../../../types';
import { fmtPrice, vColor } from '../../../ui/format';
import { moneyOfRow } from '../../../game/knownMoney';
import { priceSpanText } from '../../../components/EstMoney';
import { LevelBoxes } from '../../../ui/StepBoxes';
import { StarRating } from '../../../components/StarRating';
import { starSpan } from '../../../game/knowledge';


export function OvEst({ e }: { e: Estimate }) {
  if (e.exact) return <b style={{ color: vColor(e.ov) }}>{e.ov}</b>;
  return <span className="pool-range"><b style={{ color: vColor(e.ov) }}>{e.ovLo}–{e.ovHi}</b></span>;
}

export function StarEst({ e }: { e: Estimate }) {
  const [lo, hi] = starSpan(e);
  return <span className="dscout"><StarRating lo={lo} hi={hi} size={15} label="Potenzial" note="Einschätzung deiner Scouts." /></span>;
}

/** Geschätzter Marktwert (Spanne um den wahren Wert, game/knownMoney.ts – wie Profil und Transfermarkt). */
export function ValueEst({ g, r, e }: { g: Game; r: PoolRow; e: Estimate }) {
  return <>{priceSpanText(moneyOfRow(g, r, e.k).value)}</>;
}

/** Fünf Striche für die Bekanntheit. */
export function KnowBar({ k }: { k: number }) {
  const n = Math.max(1, Math.round(k * 5));
  return (
    <LevelBoxes className="pool-know" level={n} size="s" title={`Bekanntheit ${Math.round(k * 100)} %`} />
  );
}

/** Verein mit Wappen – voller Kader über `g.clubs`, sonst Weltverein. */
export function clubObj(g: Game, id: string, world: Map<string, WorldClubInfo>): Club | undefined {
  if (g.clubs[id]) return g.clubs[id];
  const w = world.get(id);
  return w ? ({ id: w.id, name: w.name, shortName: w.shortName, city: w.city, colors: w.colors } as unknown as Club) : undefined;
}

export function ClubCell({ g, id, world }: { g: Game; id: string; world: Map<string, WorldClubInfo> }) {
  const c = clubObj(g, id, world);
  if (!c) return <span className="muted">–</span>;
  return <ClubLink id={id}><span className="pool-club">{<ClubCrest club={c} size={22} />}<span>{c.shortName || c.name}</span></span></ClubLink>;
}

export function Face({ r, size = 26 }: { r: PoolRow; size?: number }) {
  const who = r.player ?? { id: r.id, face: r.face, dateOfBirth: `${r.born}-07-01`, age: r.age, fullName: r.name };
  return <FaceThumb p={who} size={size} />;
}

export function leagueLabel(r: PoolRow): string {
  const land = countryName(r.country);
  const cc = COUNTRY_BY_KEY[r.country]?.cc;
  return `${land} · ${r.level <= 1 ? leagueName(cc, 1) : r.level === 2 ? leagueName(cc, 2) : 'unterklassig'}`;
}
