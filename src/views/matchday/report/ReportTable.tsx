// =============================================================================
// Tabelle im Spielbericht (Wunsch Pascal 12/2026, Mockup 6): rechts neben dem
// Ticker die aktuelle Tabelle der eigenen Liga. Die beiden Teams des Spiels sind
// hervorgehoben, der eigene Verein in der Vereinsfarbe; Pfeile zeigen die
// Veränderung zum vorherigen Spieltag (`previousPosition`).
// =============================================================================
import ClubCrest from '../../../components/ClubCrest';
import { ClubLink } from '../../../components/club/ClubLink';
import type { Game } from '../../../game/state';

export function hasReportTable(g: Game): boolean {
  return (g.table?.rows?.length ?? 0) > 1 && g.table.rows.some((r) => r.played > 0);
}

export function ReportTable({ g, teams }: { g: Game; teams: [string, string] }) {
  const rows = [...g.table.rows].sort((a, b) => a.position - b.position);
  return (
    <div className="mrs-table">
      <div className="mrs-table-h">Tabelle<span>{rows[0]?.played ? `nach dem ${Math.max(...rows.map((r) => r.played))}. Spieltag` : ''}</span></div>
      <div className="mrs-table-b">
        <div className="mrs-tr hd"><span className="r">Pl.</span><span /><span /><span>Verein</span><span className="r">Sp</span><span className="r">Diff</span><span className="r">Pkt</span></div>
        {rows.map((r) => {
          const c = g.clubs[r.clubId];
          const mv = r.previousPosition ? r.previousPosition - r.position : 0;
          const d = r.goalDifference;
          return (
            <div key={r.clubId} className={`mrs-tr ${teams.includes(r.clubId) ? 'play' : ''} ${r.clubId === g.managedClubId ? 'me' : ''}`}>
              <span className="r">{r.position}</span>
              <span className={`mv ${mv > 0 ? 'up' : mv < 0 ? 'dn' : ''}`} aria-label={mv ? `${mv > 0 ? 'auf' : 'ab'} ${Math.abs(mv)}` : undefined}>
                {mv > 0 ? <svg viewBox="0 0 10 8" width="9" height="7"><path d="M5 0l5 8H0z" fill="currentColor" /></svg>
                  : mv < 0 ? <svg viewBox="0 0 10 8" width="9" height="7"><path d="M5 8L0 0h10z" fill="currentColor" /></svg> : null}
              </span>
              <span className="c">{c && <ClubCrest club={c} size={20} />}</span>
              <span className="n"><ClubLink id={r.clubId}>{c?.name ?? r.clubId}</ClubLink></span>
              <span className="r">{r.played}</span>
              <span className="r">{d > 0 ? `+${d}` : d}</span>
              <b className="r">{r.points}</b>
            </div>
          );
        })}
      </div>
    </div>
  );
}
