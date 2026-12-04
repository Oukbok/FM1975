// =============================================================================
// Rechte Spalte des Textmodus als Raster 2 × 2 (Wunsch Pascal 12/2026, Mockup 4):
// Aufstellung | Statistik / Tabelle live | Beste Noten. Hier: Live-Tabelle (Liga
// oder Ligaphase/Gruppe eines Pokals, aktueller Spielstand eingerechnet) und die
// besten Noten beider Teams.
// =============================================================================
import ClubCrest from '../../../components/ClubCrest';
import { euroFormat } from '../../../data/euroFormats';
import type { EuroCompId } from '../../../data/europe';
import { groupStandings } from '../../../engine/euroGroups';
import { teamStrength } from '../../../engine/euroLight';
import { grade } from '../../../engine/match/finish';
import type { MatchSim } from '../../../engine/match/sim';
import type { Side } from '../../../engine/match/types';
import { cupStartYear, isV2 } from '../../../game/euroSetup';
import type { OwnMatchInfo } from '../../../game/ownMatch';
import type { Game } from '../../../game/state';
import type { CupState } from '../../../types';
import { posGroupClass } from '../../../ui/positionBadges';
import { fmtGrade, gradeCls, gradeEarly } from './LineupBoard';
import { shortNamer } from '../names';

/** Eine Tabellenzeile: Platz vor dem Spiel (für den Pfeil) und Werte mit dem Live-Stand. */
export interface LiveRow { id: string; before: number; played: number; gf: number; ga: number; pts: number }
export interface LiveTable { title: string; rows: LiveRow[] }

/** Ligaphase oder Gruppe, in der dieses Spiel liegt (Europapokal oder nationaler Pokal mit Gruppen). */
function findGroup(g: Game, info: OwnMatchInfo) {
  const cups: [CupState, EuroCompId | null][] = [];
  if (info.kind === 'euro' && info.euroComp && isV2(g.euroCups?.[info.euroComp])) cups.push([g.euroCups![info.euroComp]!, info.euroComp]);
  if (isV2(g.cup)) cups.push([g.cup, null]);
  for (const [cup, comp] of cups) {
    for (const r of cup.rounds) {
      for (const gr of r.groups ?? []) if (gr.matches.some((m) => m.id === info.matchId)) return { cup, comp, round: r, gr };
    }
  }
  return null;
}

/** Tabelle vor dem Anpfiff bzw. live – Liga, Ligaphase oder Gruppe; sonst null (K.-o.-Spiel). */
export function liveTable(g: Game, sim: MatchSim, info: OwnMatchInfo, live: boolean): LiveTable | null {
  const [hs, as] = sim.score();
  const hId = sim.home.club.id, aId = sim.away.club.id;
  if (info.kind === 'liga') {
    const three = g.table.pointSystem === '3-point';
    const rows: LiveRow[] = g.table.rows.map((r) => ({ id: r.clubId, before: r.position, played: r.played, gf: r.goalsFor, ga: r.goalsAgainst, pts: r.points }));
    if (live) {
      const add = (id: string, f: number, a: number) => {
        const r = rows.find((x) => x.id === id);
        if (!r) return;
        r.played++; r.gf += f; r.ga += a; r.pts += f > a ? (three ? 3 : 2) : f === a ? 1 : 0;
      };
      add(hId, hs, as); add(aId, as, hs);
      rows.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf);
    } else rows.sort((x, y) => x.before - y.before);
    return { title: 'Liga', rows };
  }
  const f = findGroup(g, info);
  if (!f) return null;
  const fmt = f.comp ? euroFormat(f.comp, cupStartYear(f.cup)) : null;
  const winPts = fmt?.winPts ?? 3, tb = fmt?.tiebreak ?? 'h2h';
  const str = (id: string) => teamStrength(g, id);
  const before = groupStandings(f.gr, winPts, tb, str);
  const pos = new Map(before.map((r, i) => [r.id, i + 1]));
  const gr = live ? { ...f.gr, matches: f.gr.matches.map((m) => (m.id === info.matchId ? { ...m, hg: hs, ag: as } : m)) } : f.gr;
  const now = live ? groupStandings(gr, winPts, tb, str) : before;
  const title = f.round.kind === 'league' ? 'Ligaphase' : `Gruppe ${f.gr.name}`;
  return { title, rows: now.map((r) => ({ id: r.id, before: pos.get(r.id) ?? 0, played: r.p, gf: r.gf, ga: r.ga, pts: r.pts })) };
}

/** Tabelle als Zeilen; `window` = nur so viele Zeilen um den eigenen Verein. */
export function LiveTableView({ g, sim, info, live, window }: { g: Game; sim: MatchSim; info: OwnMatchInfo; live: boolean; window?: number }) {
  const t = liveTable(g, sim, info, live);
  if (!t) return <div className="tm-ev-empty">Keine Tabelle – dies ist ein K.-o.-Spiel ({info.competition}).</div>;
  const mine = g.managedClubId, opp = info.side === 'home' ? sim.away.club.id : sim.home.club.id;
  let from = 0, rows = t.rows;
  if (window && rows.length > window) {
    const i = Math.max(0, rows.findIndex((r) => r.id === mine));
    from = Math.max(0, Math.min(rows.length - window, i - Math.floor(window / 2)));
    rows = rows.slice(from, from + window);
  }
  const name = (id: string) => g.clubs[id]?.name ?? g.euroClubs?.[id]?.name ?? id;
  return (
    <div className="tm-table">
      <div className="tm-tb-row head"><span>Pl.</span><span /><span>{window ? t.title : 'Verein'}</span><span>Sp</span><span>Tore</span><span>Diff</span><span>Pkt</span></div>
      {rows.map((r, k) => {
        const c = g.clubs[r.id];
        const place = from + k + 1;
        const moved = live ? r.before - place : 0;
        const diff = r.gf - r.ga;
        return (
          <div key={r.id} className={`tm-tb-row ${r.id === mine ? 'me' : ''} ${r.id === opp ? 'opp' : ''}`}>
            <span className="tm-tb-pl">{place}{moved > 0 ? <em className="up">+{moved}</em> : moved < 0 ? <em className="dn">{moved}</em> : null}</span>
            <span>{c && <ClubCrest club={c} size={24} />}</span>
            <span className="tm-tb-name" data-club={r.id}>{name(r.id)}</span>
            <span>{r.played}</span><span>{r.gf}:{r.ga}</span>
            <span>{diff > 0 ? `+${diff}` : diff}</span><b>{r.pts}</b>
          </div>
        );
      })}
    </div>
  );
}

/** Die besten Noten beider Teams (nur Spieler, die schon gespielt haben). */
export function BestGrades({ sim, mySide, n = 5, onPlayer }: { sim: MatchSim; mySide: Side; n?: number; onPlayer: (id: string) => void }) {
  if (gradeEarly(sim)) return <div className="tm-ev-empty">Noten gibt es ab der 15. Minute.</div>;
  const all = (['home', 'away'] as Side[]).flatMap((s) => {
    const t = sim.team(s);
    const nm = shortNamer(t.players.map((m) => m.p));
    return t.players.filter((m) => m.onPitch || m.started || m.minuteIn > 0).map((m) => ({ m, s, g: grade(sim, m), name: nm(m.p) }));
  });
  all.sort((a, b) => b.g - a.g);
  return (
    <div className="tm-best">
      {all.slice(0, n).map(({ m, s, g, name }) => (
        <div key={m.id} className={`tm-best-row ${s === mySide ? 'me' : 'op'}`}>
          <span className={`tm-pos ${posGroupClass(m.pos)}`}>{m.pos}</span>
          <button type="button" className="tm-plink tm-best-name" onClick={() => onPlayer(m.id)}>{name}</button>
          <span className="tm-best-club">{sim.team(s).club.name}</span>
          <span className={`ms-grade ${gradeCls(g)}`}>{fmtGrade(g)}</span>
        </div>
      ))}
    </div>
  );
}
