// =============================================================================
// Pokal-Bühne (Wahl Pascal 12.12.2026, Mockup foto/04-turnierbaeume-runde2 Variante 2):
// Trophäe auf Navy links oben – Wettbewerb und Saison, wer noch im Rennen ist bzw. der Sieger,
// Finaltermin und Vorjahressieger. Darunter stehen die Bestenlisten, rechts groß der Turnierbaum.
// „Dein Weg“ entfällt (Wunsch Pascal): der eigene Verein ist im Baum Navy hinterlegt.
// =============================================================================
import { CalendarEngine } from '../../../engine/calendar';
import type { CompSnapshot } from '../../../game/competitionView';
import { compClubName } from '../../../game/competitionView';
import type { Game } from '../../../game/state';
import type { TrophyShape } from '../../../game/trophyCabinet';
import { trophyPhoto } from '../../../data/trophyImages';
import { PhotoStage } from '../../../ui/photo/PhotoKit';

const SHAPE: Record<string, TrophyShape> = { ec: 'henkel', cwc: 'cwc', uefa: 'uefa' };

/** Vereine, die noch im Rennen sind (laufende Saison, noch kein Sieger); null = unbekannt. */
function stillIn(snap: CompSnapshot): number | null {
  const rounds = (snap.rounds ?? []).filter((r) => r.kind !== 'groups' && r.kind !== 'league');
  const open = rounds.find((r) => r.drawn && r.ties.some((t) => t.winner == null));
  if (open) return open.ties.reduce((n, t) => n + (t.winner == null ? 2 : 1), 0);
  const done = [...rounds].reverse().find((r) => r.drawn && r.ties.length);
  return done ? done.ties.length : null;
}

export function CupStage({ g, snap, country, prevWinner }: { g: Game; snap: CompSnapshot; country?: string; prevWinner?: string | null }) {
  const name = (id: string) => compClubName(g, id, snap.season);
  const rounds = snap.rounds ?? [];
  const finalRound = rounds[rounds.length - 1];
  const alive = snap.winner ? null : stillIn(snap);
  const title = snap.winner ? name(snap.winner) : alive && alive > 1 ? `Noch ${alive} im Rennen` : snap.source === 'live' ? 'Die Runde läuft' : 'Kein Sieger bekannt';
  const lines = [
    snap.winner && snap.final ? `Pokalsieger · Finale ${snap.final.score} gegen ${name(snap.final.runnerUp)}` : snap.winner ? 'Pokalsieger' : null,
    !snap.winner && finalRound?.date ? `Finale ${CalendarEngine.formatDate(finalRound.date)}` : null,
    prevWinner ? `Vorjahressieger ${name(prevWinner)}` : null,
  ].filter(Boolean) as string[];
  return (
    <PhotoStage src={trophyPhoto(SHAPE[snap.key] ?? 'pokal')} shade="left" align="center" className="cmp-trophy"
      cap={`${snap.label} ${snap.season}${country ? ` · ${country}` : ''}`} title={title}
      sub={lines.length ? <>{lines.map((l, i) => <span key={i} className="cmp-trophy-l">{l}</span>)}</> : undefined} />
  );
}
