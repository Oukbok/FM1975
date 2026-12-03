// =============================================================================
// <RoundsBracket>: Turnierbaum als Spalten je Runde (Wettbewerbe › Liga/Pokal/International)
// -----------------------------------------------------------------------------
// Jede Runde eine Spalte, Begegnungen gleichmäßig verteilt (spätere Runden mittig).
// Keine Verbindungslinien: im K.-o.-System dieser Zeit wurde jede Runde neu
// ausgelost, die Paarungen folgen also keinem festen Baum. Hin- und Rückspiel:
// beide Ergebnisse klein, das Gesamtergebnis fett; Wiederholungsspiele mit Hinweis.
// Rein darstellend – Namen/Wappen kommen über `renderTeam` vom Aufrufer.
// =============================================================================
import type { ReactNode } from 'react';
import type { RoundLite, TieLite } from '../../game/competitionView';

/** Zusatz zur Entscheidung (n. V., i. E., Auswärtstore). */
export function tieNote(t: TieLite): string {
  if (t.awayGoals) return 'Auswärtstore';
  if (t.dec === 2) return `i. E.${t.pen ? ` ${t.pen[0]}:${t.pen[1]}` : ''}`;
  if (t.dec === 1) return 'n. V.';
  return '';
}

export function tieScore(t: TieLite): ReactNode {
  if (t.scoreText) return <span className="rb-score-txt">{t.scoreText}</span>;
  const legs = t.legs ?? [];
  if (t.hg == null || t.ag == null) {
    // Hinspiel gespielt, Rückspiel offen bzw. Wiederholung steht aus.
    if (legs.length) return <span className="rb-open">{legs.map((l) => `${l[0]}:${l[1]}`).join(', ')}{t.agg ? ' · Rückspiel offen' : ' n. V. · Wiederholung offen'}</span>;
    return <span className="rb-open">–</span>;
  }
  const note = tieNote(t);
  return <>
    <b>{t.hg}:{t.ag}</b>
    {legs.length === 2 && <span className="rb-legs-txt">({t.agg ? `${legs[0][0]}:${legs[0][1]}, ${legs[1][0]}:${legs[1][1]}` : `Wdh., zuvor ${legs[0][0]}:${legs[0][1]} n. V.`})</span>}
    {note && <span className="rb-dec">{note}</span>}
  </>;
}

/** Feste Zahl der Begegnungen einer K.-o.-Runde nach ihrem Namen (Turnierbaum mit festen Plätzen). */
const KO_SIZE: Record<string, number> = { Finale: 1, Halbfinale: 2, Viertelfinale: 4, Achtelfinale: 8, Sechzehntelfinale: 16 };

/**
 * Plätze je Spalte (Wunsch Pascal 12/2026: beim Blättern der Saisons stehen die Kästen an festen Stellen).
 * Gezählt wird nur die Größe der Runde – Name (Finale = 1 …), sonst die gezogenen Begegnungen, sonst die
 * Hälfte der Vorrunde. Das Ergebnis, Notizen (n. V., i. E.) oder offene Runden ändern die Lage nicht.
 */
export function bracketSlots(rounds: RoundLite[]): number[] {
  const out: number[] = [];
  rounds.forEach((r, i) => {
    const byName = KO_SIZE[r.name];
    const prev = i > 0 ? Math.max(1, Math.ceil(out[i - 1] / 2)) : 1;
    out.push(Math.max(r.ties.length, byName ?? (r.drawn && r.ties.length ? r.ties.length : prev)));
  });
  return out;
}

export default function RoundsBracket({ rounds, renderTeam, onTie, active }: {
  rounds: RoundLite[];
  renderTeam: (id: string, won: boolean) => ReactNode;
  onTie?: (t: TieLite) => void;
  /** Hervorgehobene Runde (Rundenwahl). */
  active?: number;
}) {
  const slots = bracketSlots(rounds);
  const most = Math.max(1, ...slots);
  return (
    // Alle Spalten gleich hoch (größte Runde × fester Platz je Kasten); jede Begegnung sitzt mittig in
    // ihrem Platz – Runde k hat n Plätze, Begegnung i steht also immer bei (i + ½) / n der Höhe.
    <div className="rb" style={{ ['--rb-rows' as string]: most }}>
      {rounds.map((r, ri) => {
        const n = slots[ri];
        const ties = r.drawn ? r.ties : [];
        return (
        <div key={r.index} className={`rb-col ${active === r.index ? 'on' : ''}`}>
          <div className="rb-head">{r.name}{r.legs === 2 && <span className="rb-head-sub">Hin/Rück</span>}</div>
          <div className="rb-ties" style={{ gridTemplateRows: `repeat(${n}, minmax(0, 1fr))` }}>
            {Array.from({ length: n }, (_, k) => {
              const t = ties[k];
              if (!t) return <div key={`p${k}`} className="rb-slot"><div className="rb-tie rb-pending">offen</div></div>;
              const done = t.winner != null && (t.hg != null || !!t.scoreText);
              const legs = t.agg ? t.legs ?? [] : [];
              const replay = !t.agg && (t.legs?.length ?? 0) === 2 ? `Wdh., zuvor ${t.legs![0][0]}:${t.legs![0][1]} n. V.` : '';
              // Zusatz (n. V., i. E., Wiederholung, überliefertes Ergebnis) steht klein in der zweiten Zeile –
              // jeder Kasten hat so dieselbe Höhe, mit oder ohne Zusatz.
              const note = t.scoreText ? t.scoreText : [done ? tieNote(t) : '', replay].filter(Boolean).join(' · ');
              const goals = (side: 0 | 1) => (
                <span className="rb-gs">
                  {legs.map((l, i) => <span key={i} className="rb-lg">{l[side]}</span>)}
                  <span className="rb-g">{side === 0 ? t.hg ?? '' : t.ag ?? ''}</span>
                </span>
              );
              return (
                <div key={t.id} className="rb-slot">
                <div className={`rb-tie ${t.mine ? 'mine' : ''} ${onTie && t.matchId ? 'clickable' : ''} ${legs.length ? 'legs' : ''}`}
                  onClick={() => onTie && t.matchId && onTie(t)} title={note || undefined}>
                  <div className={`rb-team ${done && t.winner === t.home ? 'won' : ''}`}>{renderTeam(t.home, done && t.winner === t.home)}{goals(0)}</div>
                  <div className={`rb-team ${done && t.winner === t.away ? 'won' : ''}`}>{renderTeam(t.away, done && t.winner === t.away)}{note && <span className="rb-note rb-txt">{note}</span>}{goals(1)}</div>
                </div>
                </div>
              );
            })}
          </div>
        </div>
        );
      })}
    </div>
  );
}
