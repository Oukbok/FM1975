// Gemeinsame, rein darstellende Helfer für die Seiten (keine Spiellogik).
import { LeaderName } from '../components/player/LeaderMark';
import { PlayerLink } from '../components/playerMenu/PlayerLink';
import { ClubLink, useClubProfile } from '../components/club/ClubLink';
import FaceThumb from '../components/FaceThumb';
import { PlayerInfoButton } from '../components/playerCard/PlayerCardFloat';
import ClubCrest from '../components/ClubCrest';
import { Game } from '../game/state';
import { Match, Player, POSITION_GROUPS } from '../types';
import { fmtDateShort, vColor } from '../ui/format';
import { potentialSpan } from '../game/knowledge';
import { currencyAt } from '../engine/economy';
import PosBadge from '../components/PosBadge';
import { StarRating } from '../components/StarRating';

export const squadOf = (g: Game, clubId = g.managedClubId): Player[] =>
  (g.clubs[clubId]?.playerIds ?? []).map((id) => g.players[id]).filter(Boolean);

export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export const tableRow = (g: Game, clubId = g.managedClubId) => g.table.rows.find((r) => r.clubId === clubId);

/** Eigene Ligaspiele (gespielt bzw. offen), zeitlich sortiert. */
export function ownLeagueMatches(g: Game, status: 'finished' | 'scheduled'): Match[] {
  return g.fixtures.filter((m) => m.involvesPlayerClub && m.status === status).sort((a, b) => a.date.localeCompare(b.date));
}

/** Ergebnis aus Sicht eines Vereins: W / D / L oder null. */
export function resultFor(m: Match, clubId: string): 'W' | 'D' | 'L' | null {
  if (!m.result) return null;
  const home = m.homeClubId === clubId;
  const gf = home ? m.result.homeGoals : m.result.awayGoals;
  const ga = home ? m.result.awayGoals : m.result.homeGoals;
  return gf > ga ? 'W' : gf < ga ? 'L' : 'D';
}

export const FORM_DE = { W: 'S', D: 'U', L: 'N' } as const;

export function FormDots({ form }: { form: ('W' | 'D' | 'L')[] }) {
  return (
    <span className="dform">
      {form.slice(-5).map((f, i) => <i key={i} className={`dform-${f}`} title={f === 'W' ? 'Sieg' : f === 'D' ? 'Unentschieden' : 'Niederlage'}>{FORM_DE[f]}</i>)}
    </span>
  );
}

/** Eine Spielzeile: Datum · Gegner (H/A) · Ergebnis. */
export function MatchRow({ g, m, clubId = g.managedClubId, onClick }: { g: Game; m: Match; clubId?: string; onClick?: () => void }) {
  const home = m.homeClubId === clubId;
  const opp = g.clubs[home ? m.awayClubId : m.homeClubId];
  const r = resultFor(m, clubId);
  const score = m.result ? (home ? `${m.result.homeGoals}:${m.result.awayGoals}` : `${m.result.awayGoals}:${m.result.homeGoals}`) : '–:–';
  return (
    <div className={`dlist-row ${onClick ? 'clickable' : ''}`} onClick={onClick}>
      <span className="meta" style={{ minWidth: 64 }}>{fmtDateShort(m.date).dmy}</span>
      {opp && <ClubLink id={opp.id}><ClubCrest club={opp} size={26} /></ClubLink>}
      <span className="grow">{opp ? <ClubLink id={opp.id}>{opp.name}</ClubLink> : '—'} <span className="muted">({home ? 'H' : 'A'})</span></span>
      <span className={`dres ${r ? 'dres-' + r : ''}`}>{score}</span>
    </div>
  );
}

/** Spielerzeile: Positionskürzel · Name · Wert. */
export function PlayerRow({ p, value, sub, onClick, color, face }: { p: Player; value?: React.ReactNode; sub?: React.ReactNode; onClick?: () => void; color?: string;
  /** Miniatur-Kopf vor dem Namen (Bestenlisten). */ face?: boolean }) {
  return (
    <div className={`dlist-row ${onClick ? 'clickable' : ''}`} onClick={onClick} data-pid={p.id}>
      <PosBadge p={p} compact />
      {face && <FaceThumb p={p} size={22} className="dl-face" />}
      {face && <PlayerInfoButton p={p} />}
      <span className="grow">{onClick ? <LeaderName p={p}>{p.fullName}</LeaderName> : <PlayerLink id={p.id}>{p.fullName}</PlayerLink>}{sub != null && <span className="muted"> · {sub}</span>}</span>
      {value != null && <span className="val" style={{ color: color ?? (typeof value === 'number' ? vColor(value) : undefined) }}>{value}</span>}
    </div>
  );
}

export const GROUP_DE: Record<string, string> = { GK: 'Torwart', DEF: 'Abwehr', MID: 'Mittelfeld', ATT: 'Angriff' };
export const groupOf = (p: Player) => POSITION_GROUPS[p.naturalPosition] as string;

/** Monate bis zu einem ISO-Datum (UTC), mindestens 0. */
export function monthsUntil(from: string, to: string): number {
  const a = new Date(from + 'T00:00:00Z'), b = new Date(to);
  return Math.max(0, (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth()));
}

/** Mitte der Scouting-Spanne (das wahre Potenzial ist verdeckt) – zum Sortieren. */
export const scoutMid = (p: Player, g?: Game | null) => { const [a, b] = potentialSpan(g, p); return (a + b) / 2; };

/** Scout-Einschätzung des Potenzials als Text-Spanne, z. B. „3,5–4,5 ★“. */
export function ScoutStars({ p, g }: { p: Player; g?: Game | null }) {
  // Wunsch Pascal: Potenzial überall als Sterne (gelb = sicher, weiß = möglich), nicht als Text.
  const ctxGame = useClubProfile()?.game;
  const [lo, hi] = potentialSpan(g ?? ctxGame, p);
  return <span className="dscout"><StarRating lo={lo} hi={hi} size={15} label="Potenzial" note="Einschätzung deiner Scouts." /></span>;
}

/**
 * Potenzial als Sterne wie im Transfermarkt (gelb = sicher, weiß = möglich) – für Spielertabellen.
 * Spanne aus dem einen Wissenssystem (game/knowledge.ts `potentialSpan`): ohne `g` nimmt sie den
 * laufenden Spielstand aus dem Vereinsprofil-Kontext, ohne Spielstand die gespeicherte Scout-Spanne.
 */
export function ScoutStarBar({ p, g, size = 20 }: { p: Player; g?: Game | null; size?: number }) {
  const ctxGame = useClubProfile()?.game;
  const [lo, hi] = potentialSpan(g ?? ctxGame, p);
  return <StarRating lo={lo} hi={hi} size={size} label="Potenzial" note="Einschätzung deiner Scouts." />;
}

/** Kleinbeträge mit zwei Nachkommastellen (z. B. Netto pro Besucher), DM bzw. EUR ab 2002. */
export function fmtSmallMoney(dm: number, year: number): string {
  const c = currencyAt(year);
  return `${(dm * c.perDM).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${c.unit}`;
}
